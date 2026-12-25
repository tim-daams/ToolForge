// Deterministic Offerline rules. No network, no model, no prices invented here.

export const SERVICE_CODE = /^[a-z0-9_]{1,40}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const MONEY_KEY = /(price|amount|total|cents|cost|tarief)/i;
const DATEY = /\b\d{1,2}[/-]\d{1,2}\b|\b(?:maandag|dinsdag|woensdag|donderdag|vrijdag|zaterdag|zondag|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i;

export function isUuid(value) {
  return UUID.test(String(value || ''));
}

export function parseEurosToCents(value) {
  const match = String(value ?? '').trim().match(/^(\d{1,7})(?:[.,](\d{1,2}))?$/);
  if (!match) return null;
  const fraction = (match[2] || '').padEnd(2, '0');
  return Number(match[1]) * 100 + Number(fraction || 0);
}

export function formatCents(cents) {
  const negative = cents < 0;
  const abs = Math.abs(cents);
  return (negative ? '-' : '') + '€' + Math.floor(abs / 100) + '.' + String(abs % 100).padStart(2, '0');
}

export function normalizeCard(input) {
  const source = input && typeof input === 'object' ? input : {};
  const minimum = source.minimum_cents;
  if (!Number.isInteger(minimum) || minimum < 0 || minimum > 100000000) {
    return { error: 'minimum_cents must be a whole number of cents.' };
  }
  const services = [];
  const seen = new Set();
  for (const row of Array.isArray(source.services) ? source.services : []) {
    const code = String(row.code || '').trim();
    const name = String(row.name || '').trim();
    const unit = row.unit;
    if (!SERVICE_CODE.test(code) || !name || name.length > 160) return { error: 'A service code or name is invalid.' };
    if (code === 'unknown') return { error: 'The service code unknown is reserved.' };
    if (!['job', 'hour', 'item'].includes(unit)) return { error: 'A service unit is invalid.' };
    if (!Number.isInteger(row.price_cents) || row.price_cents < 0 || row.price_cents > 100000000) return { error: 'A service price must be whole cents.' };
    const max = row.max_qty == null ? (unit === 'job' ? 1 : 99) : row.max_qty;
    if (!Number.isInteger(max) || max < 1 || max > 1000) return { error: 'A service quantity limit is invalid.' };
    if (seen.has(code)) return { error: 'Service codes must be unique.' };
    seen.add(code);
    services.push({ code, name, unit, price_cents: row.price_cents, max_qty: max, active: row.active !== false });
  }
  const modifiers = [];
  const seenMods = new Set();
  for (const row of Array.isArray(source.modifiers) ? source.modifiers : []) {
    const code = String(row.code || '').trim();
    const name = String(row.name || '').trim();
    if (!SERVICE_CODE.test(code) || !name || name.length > 160) return { error: 'A modifier code or name is invalid.' };
    if (!['fixed', 'percent'].includes(row.kind)) return { error: 'A modifier kind is invalid.' };
    if (!Number.isInteger(row.amount) || row.amount < 0) return { error: 'A modifier amount is invalid.' };
    if (row.kind === 'percent' && row.amount > 100) return { error: 'A percent modifier cannot exceed 100.' };
    if (row.kind === 'fixed' && row.amount > 100000000) return { error: 'A fixed modifier is too large.' };
    const applies = String(row.applies_to || '*');
    if (applies !== '*' && !SERVICE_CODE.test(applies)) return { error: 'A modifier target is invalid.' };
    if (seenMods.has(code)) return { error: 'Modifier codes must be unique.' };
    seenMods.add(code);
    modifiers.push({ code, name, kind: row.kind, amount: row.amount, applies_to: applies, active: row.active !== false });
  }
  return { card: { currency: 'EUR', minimum_cents: minimum, services, modifiers } };
}

function moneyKeys(value, path = '') {
  if (!value || typeof value !== 'object') return [];
  const found = [];
  for (const [key, child] of Object.entries(value)) {
    const here = path ? path + '.' + key : key;
    if (MONEY_KEY.test(key)) found.push(here);
    if (child && typeof child === 'object') found.push(...moneyKeys(child, here));
  }
  return found;
}

export function validateExtraction(payload, card) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return { error: 'Extraction was not an object.' };
  const leaked = moneyKeys(payload);
  if (leaked.length) return { error: 'Extraction included a price field.', fields: leaked };
  if (!['nl', 'en'].includes(payload.language)) return { error: 'Extraction language is invalid.' };
  if (!Array.isArray(payload.requested_services) || payload.requested_services.length > 12) return { error: 'Extraction services are invalid.' };
  const requested = [];
  for (const item of payload.requested_services) {
    if (!item || typeof item !== 'object') return { error: 'A requested service is invalid.' };
    const label = String(item.label || '').trim().slice(0, 160);
    const code = String(item.code || '').trim();
    if (!label || !SERVICE_CODE.test(code)) return { error: 'A requested service code or label is invalid.' };
    if (!Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 1000) return { error: 'A requested quantity is invalid.' };
    const known = card.services.some(service => service.active && service.code === code);
    requested.push({ code: known ? code : 'unknown', label, quantity: item.quantity });
  }
  const questions = Array.isArray(payload.open_questions) ? payload.open_questions.slice(0, 6).map(item => String(item).trim().slice(0, 240)).filter(Boolean) : [];
  return {
    value: {
      language: payload.language,
      requested_services: requested,
      timing_note: String(payload.timing_note || '').trim().slice(0, 240),
      location_text: String(payload.location_text || '').trim().slice(0, 240),
      open_questions: questions
    }
  };
}

export function priceEnquiry(card, extraction) {
  const lines = [];
  const blockers = [];
  const wanted = Array.isArray(extraction?.requested_services) ? extraction.requested_services : [];
  if (!wanted.length) blockers.push('nothing_requested');

  for (const item of wanted) {
    const service = item.code === 'unknown' ? null : card.services.find(row => row.active && row.code === item.code);
    if (!service) {
      lines.push({ kind: 'unpriced', label: item.label, reason: 'no_rate' });
      blockers.push('no_rate:' + item.label);
      continue;
    }
    const qty = service.unit === 'job' ? 1 : item.quantity;
    if (!Number.isInteger(qty) || qty < 1 || qty > service.max_qty) {
      lines.push({ kind: 'unpriced', label: service.name, reason: 'bad_quantity' });
      blockers.push('bad_quantity:' + service.code);
      continue;
    }
    lines.push({
      kind: 'priced', code: service.code, label: service.name, quantity: qty,
      unit_cents: service.price_cents, amount_cents: qty * service.price_cents, rule_id: service.id || service.code
    });
  }

  const matches = (mod, line) => line.kind === 'priced'
    && card.services.some(service => service.code === line.code)
    && (mod.applies_to === '*' || mod.applies_to === line.code);
  for (const mod of card.modifiers.filter(row => row.active && row.kind === 'fixed')) {
    if (!lines.some(line => matches(mod, line))) continue;
    lines.push({ kind: 'priced', code: mod.code, label: mod.name, quantity: 1, unit_cents: mod.amount, amount_cents: mod.amount, rule_id: mod.id || mod.code });
  }
  for (const mod of card.modifiers.filter(row => row.active && row.kind === 'percent')) {
    const base = lines.filter(line => matches(mod, line)).reduce((sum, line) => sum + line.amount_cents, 0);
    const add = Math.round(base * mod.amount / 100);
    if (!add) continue;
    lines.push({ kind: 'priced', code: mod.code, label: mod.name, quantity: 1, unit_cents: add, amount_cents: add, rule_id: mod.id || mod.code });
  }

  let subtotal = lines.reduce((sum, line) => sum + (line.amount_cents || 0), 0);
  if (!blockers.length && subtotal > 0 && subtotal < card.minimum_cents) {
    const gap = card.minimum_cents - subtotal;
    lines.push({ kind: 'priced', code: 'minimum', label: 'Minimum', quantity: 1, unit_cents: gap, amount_cents: gap, rule_id: 'minimum' });
    subtotal += gap;
  }
  return { currency: 'EUR', lines, blockers, total_cents: blockers.length ? null : subtotal };
}

export function templateDraft(businessName, language, priced) {
  const pricedLines = priced.lines.filter(line => line.kind === 'priced').map(line => line.label + ' × ' + line.quantity + ': ' + formatCents(line.amount_cents));
  const open = priced.lines.filter(line => line.kind === 'unpriced').map(line => line.label);
  if (language === 'nl') {
    return [
      businessName + ' — offerte',
      ...pricedLines,
      priced.total_cents == null ? 'Totaal: nog niet vastgesteld.' : 'Totaal: ' + formatCents(priced.total_cents),
      open.length ? 'Nog niet geprijsd: ' + open.join(', ') + '.' : '',
      'Er is nog geen tijd gereserveerd. Dit bericht is nog niet per e-mail verstuurd.'
    ].filter(Boolean).join('\n');
  }
  return [
    businessName + ' — offer',
    ...pricedLines,
    priced.total_cents == null ? 'Total: not yet priced.' : 'Total: ' + formatCents(priced.total_cents),
    open.length ? 'Not yet priced: ' + open.join(', ') + '.' : '',
    'No time is reserved. This message has not been emailed.'
  ].filter(Boolean).join('\n');
}

export function draftIsSafe(draft, priced) {
  if (DATEY.test(draft)) return false;
  const allowed = new Set();
  for (const line of priced.lines) {
    if (line.kind !== 'priced') continue;
    allowed.add(formatCents(line.amount_cents));
    allowed.add(formatCents(line.unit_cents));
  }
  if (priced.total_cents != null) allowed.add(formatCents(priced.total_cents));
  const found = String(draft).match(/€\s?-?\d+(?:[.,]\d{2})/g) || [];
  return found.every(raw => {
    const cents = parseEurosToCents(raw.replace('€', '').replace(/\s/g, ''));
    return cents != null && allowed.has(formatCents(cents));
  });
}

export function chooseDraft(modelDraft, businessName, language, priced) {
  if (typeof modelDraft === 'string' && modelDraft.trim() && draftIsSafe(modelDraft, priced)) {
    return { text: modelDraft.trim().slice(0, 2000), source: 'model' };
  }
  return { text: templateDraft(businessName, language, priced), source: 'template' };
}

export function resolveExisting(enquiry, offer) {
  if (!enquiry) return { action: 'create' };
  if (offer) return { action: 'reuse', offer };
  if (enquiry.status === 'extraction_failed') return { action: 'reuse_failure', enquiry };
  if (enquiry.status === 'extracting') return { action: 'in_progress', enquiry };
  return { action: 'resume', enquiry };
}

export function withinRateLimit(timestamps, now, limit = 30, windowMs = 60 * 60 * 1000) {
  const recent = timestamps.filter(time => now - time < windowMs);
  return recent.length < limit;
}

export function planDecision(offer, action, version, now) {
  if (!offer || offer.version !== version) return { conflict: true };
  if (action === 'reopen') {
    if (offer.status !== 'held') return { error: 'Only a held offer can be reopened.' };
    return { offer: { ...offer, status: 'pending_approval', version: version + 1 } };
  }
  if (offer.status !== 'pending_approval') return { conflict: true };
  if (action === 'hold') return { offer: { ...offer, status: 'held', version: version + 1, decided_at: new Date(now).toISOString() } };
  const blocked = Array.isArray(offer.snapshot?.blockers) && offer.snapshot.blockers.length > 0;
  if (action === 'approve' && blocked) return { error: 'This offer has unpriced lines. Approve it as partial or hold it.' };
  if (action === 'approve_partial' && !blocked) return { error: 'Partial approval is only for an offer with unpriced lines.' };
  if (action !== 'approve' && action !== 'approve_partial') return { error: 'Unknown decision.' };
  return {
    offer: {
      ...offer,
      status: 'approved',
      version: version + 1,
      decided_at: new Date(now).toISOString(),
      expires_at: new Date(now + 14 * 24 * 60 * 60 * 1000).toISOString(),
      partial: action === 'approve_partial'
    }
  };
}

export function effectiveStatus(offer, now) {
  if (offer?.status === 'approved' && offer.expires_at && new Date(offer.expires_at).getTime() <= now) return 'expired';
  return offer?.status;
}

export function planAccept(offer, now) {
  if (!offer) return { error: 'not_found' };
  if (offer.status === 'accepted') return { offer, repeated: true };
  if (effectiveStatus(offer, now) === 'expired') return { error: 'expired' };
  if (offer.status !== 'approved') return { error: 'not_open' };
  return { offer: { ...offer, status: 'accepted', accepted_at: new Date(now).toISOString() } };
}

export function decisionFilter(id, businessId, version, status) {
  if (!isUuid(id) || !isUuid(businessId) || !Number.isInteger(version)) throw new Error('Invalid decision filter.');
  return 'id=eq.' + id + '&business_id=eq.' + businessId + '&version=eq.' + version + '&status=eq.' + status;
}

export function requireSameBusiness(row, businessId) {
  if (!row || row.business_id !== businessId) return null;
  return row;
}

export function publicView(offer, business, now) {
  const status = effectiveStatus(offer, now);
  const snapshot = offer.snapshot || {};
  const profile = business && typeof business === 'object' ? business : { name: String(business || 'Offer') };
  const customer = snapshot.customer || {};
  return {
    business_name: profile.legal_name || profile.name || 'Offer',
    business: {
      name: profile.name || '',
      legal_name: profile.legal_name || '',
      address_line1: profile.address_line1 || '',
      postal_code: profile.postal_code || '',
      city: profile.city || '',
      country: profile.country || '',
      email: profile.email || '',
      phone: profile.phone || '',
      website: profile.website || '',
      vat_number: profile.vat_number || ''
    },
    customer,
    status,
    language: snapshot.language || 'en',
    lines: (snapshot.lines || []).map(line => ({
      label: line.label,
      quantity: line.quantity || null,
      kind: line.kind,
      amount: line.kind === 'priced' ? formatCents(line.amount_cents) : null
    })),
    total: snapshot.total_cents == null ? null : formatCents(snapshot.total_cents),
    text: snapshot.draft || '',
    expires_at: offer.expires_at || null,
    time_reserved: false,
    emailed: false
  };
}
