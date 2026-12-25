import test from 'node:test';
import assert from 'node:assert/strict';
import {
  priceEnquiry, normalizeCard, validateExtraction, draftIsSafe, chooseDraft,
  resolveExisting, withinRateLimit, planDecision, planAccept, decisionFilter,
  requireSameBusiness, parseEurosToCents, formatCents, effectiveStatus
} from '../offerline/engine.js';

const card = normalizeCard({
  minimum_cents: 5000,
  services: [
    { code: 'valet', name: 'Mobile valet', unit: 'job', price_cents: 7900, max_qty: 1 },
    { code: 'pet_hair', name: 'Pet hair', unit: 'job', price_cents: 1500, max_qty: 1 },
    { code: 'hour', name: 'Extra hour', unit: 'hour', price_cents: 4000, max_qty: 3 }
  ],
  modifiers: [
    { code: 'weekend', name: 'Weekend', kind: 'fixed', amount: 2000, applies_to: '*' },
    { code: 'rush', name: 'Rush', kind: 'percent', amount: 10, applies_to: 'valet' }
  ]
}).card;

test('prices known services and ignores a smuggled price', () => {
  const extraction = validateExtraction({
    language: 'nl',
    requested_services: [{ code: 'valet', label: 'Golf', quantity: 1, price: 100 }],
    timing_note: 'zaterdag',
    location_text: 'Strijp',
    open_questions: [],
    price: 100
  }, card);
  assert.equal(extraction.error, 'Extraction included a price field.');
  const clean = validateExtraction({
    language: 'nl',
    requested_services: [{ code: 'valet', label: 'Golf', quantity: 1 }, { code: 'pet_hair', label: 'hond', quantity: 4 }],
    timing_note: '', location_text: '', open_questions: []
  }, card);
  const priced = priceEnquiry(card, { ...clean.value, price: 1, total_cents: 1 });
  assert.equal(priced.total_cents, 7900 + 1500 + 2000 + 790);
  assert.deepEqual(priced.blockers, []);
  assert.equal(priced.lines.find(line => line.code === 'rush').amount_cents, 790);
});

test('an unknown request is unpriced and clears the total', () => {
  const extraction = validateExtraction({
    language: 'en',
    requested_services: [
      { code: 'valet', label: 'Valet', quantity: 1 },
      { code: 'ceramic', label: 'Ceramic coating', quantity: 1 }
    ],
    timing_note: '', location_text: '', open_questions: []
  }, card);
  assert.equal(extraction.value.requested_services[1].code, 'unknown');
  const priced = priceEnquiry(card, extraction.value);
  assert.equal(priced.total_cents, null);
  assert.ok(priced.blockers.some(item => item.startsWith('no_rate:')));
});

test('rejects a bad quantity and does not apply the minimum to a blocked offer', () => {
  const priced = priceEnquiry(card, { requested_services: [{ code: 'hour', label: 'Extra hour', quantity: 9 }] });
  assert.equal(priced.total_cents, null);
  assert.equal(priced.lines[0].reason, 'bad_quantity');
  assert.equal(priced.lines.some(line => line.code === 'minimum'), false);
});

test('minimum fills a fully priced gap and empty requests do not invent a price', () => {
  const small = normalizeCard({ minimum_cents: 5000, services: [{ code: 'call', name: 'Call-out', unit: 'job', price_cents: 2000 }], modifiers: [] }).card;
  const priced = priceEnquiry(small, { requested_services: [{ code: 'call', label: 'Call-out', quantity: 1 }] });
  assert.equal(priced.total_cents, 5000);
  const empty = priceEnquiry(card, { requested_services: [] });
  assert.equal(empty.total_cents, null);
  assert.ok(empty.blockers.includes('nothing_requested'));
});

test('draft safety rejects dates and amounts that were not priced', () => {
  const priced = priceEnquiry(card, { requested_services: [{ code: 'pet_hair', label: 'Pet hair', quantity: 1 }] });
  assert.equal(draftIsSafe('Pet hair × 1: ' + formatCents(1500) + '\nTotal: ' + formatCents(priced.total_cents), priced), true);
  assert.equal(draftIsSafe('Saturday for €15.00', priced), false);
  assert.equal(draftIsSafe('Total: €1.00', priced), false);
  const chosen = chooseDraft('Saturday €10.00', 'Studio', 'en', priced);
  assert.equal(chosen.source, 'template');
  assert.equal(/saturday/i.test(chosen.text), false);
});

test('idempotency reuses an offer and does not redo a failed extraction', () => {
  assert.deepEqual(resolveExisting(null, null), { action: 'create' });
  assert.equal(resolveExisting({ id: 'e', status: 'extracted' }, { id: 'o' }).action, 'reuse');
  assert.equal(resolveExisting({ id: 'e', status: 'extraction_failed' }, null).action, 'reuse_failure');
  assert.equal(resolveExisting({ id: 'e', status: 'extracting' }, null).action, 'in_progress');
});

test('rate limit, tenant match and compare-and-set approval', () => {
  const now = Date.parse('2026-12-25T00:00:00Z');
  const stamps = Array.from({ length: 30 }, (_, index) => now - index * 1000);
  assert.equal(withinRateLimit(stamps, now), false);
  assert.equal(withinRateLimit(stamps.slice(0, 29), now), true);
  assert.equal(requireSameBusiness({ business_id: 'a' }, 'b'), null);
  assert.equal(requireSameBusiness({ business_id: 'a' }, 'a').business_id, 'a');

  const offer = { id: '8d8b6f3e-1c2a-4b7e-9a11-6e5d4c3b2a10', business_id: '1f2e3d4c-5b6a-4789-8abc-def012345678', status: 'pending_approval', version: 1, snapshot: { blockers: ['no_rate:Ceramic'] } };
  assert.equal(planDecision(offer, 'approve', 1, now).error.includes('unpriced'), true);
  assert.equal(planDecision(offer, 'approve', 2, now).conflict, true);
  const partial = planDecision(offer, 'approve_partial', 1, now);
  assert.equal(partial.offer.status, 'approved');
  assert.equal(partial.offer.version, 2);
  assert.equal(planDecision(partial.offer, 'approve_partial', 2, now).conflict, true);
  const held = planDecision({ ...offer, snapshot: { blockers: [] } }, 'hold', 1, now);
  assert.equal(held.offer.status, 'held');
  assert.equal(planDecision(held.offer, 'reopen', held.offer.version, now).offer.status, 'pending_approval');
  assert.equal(decisionFilter(offer.id, offer.business_id, 1, 'pending_approval').includes('version=eq.1'), true);
  assert.throws(() => decisionFilter('nope', offer.business_id, 1, 'pending_approval'));
});

test('accept is idempotent, refuses an open approval, and expires', () => {
  const now = Date.parse('2026-12-25T00:00:00Z');
  const offer = { status: 'approved', expires_at: new Date(now + 1000).toISOString() };
  const accepted = planAccept(offer, now);
  assert.equal(accepted.offer.status, 'accepted');
  assert.equal(planAccept(accepted.offer, now).repeated, true);
  assert.equal(planAccept({ status: 'pending_approval' }, now).error, 'not_open');
  assert.equal(planAccept({ status: 'approved', expires_at: new Date(now - 1).toISOString() }, now).error, 'expired');
  assert.equal(effectiveStatus({ status: 'approved', expires_at: new Date(now - 1).toISOString() }, now), 'expired');
});

test('percent rounding, a fixed modifier once, and unknown services stay unpriced', () => {
  const awkward = normalizeCard({
    minimum_cents: 0,
    services: [{ code: 'odd', name: 'Odd', unit: 'item', price_cents: 333, max_qty: 2 }],
    modifiers: [
      { code: 'cut', name: 'Cut', kind: 'percent', amount: 10, applies_to: 'odd' },
      { code: 'call', name: 'Call-out', kind: 'fixed', amount: 500, applies_to: '*' }
    ]
  }).card;
  const priced = priceEnquiry(awkward, { requested_services: [{ code: 'odd', label: 'Odd', quantity: 2 }, { code: 'mystery', label: 'Mystery', quantity: 1 }] });
  assert.equal(priced.total_cents, null);
  assert.equal(priced.lines.some(line => line.kind === 'priced' && line.label === 'Mystery'), false);
  assert.equal(priced.lines.filter(line => line.code === 'call').length, 1);
  const known = priceEnquiry(awkward, { requested_services: [{ code: 'odd', label: 'Odd', quantity: 1 }] });
  assert.equal(known.lines.find(line => line.code === 'cut').amount_cents, 33);
  assert.equal(known.total_cents, 333 + 33 + 500);
  const half = normalizeCard({
    minimum_cents: 0,
    services: [{ code: 'odd', name: 'Odd', unit: 'job', price_cents: 335, max_qty: 1 }],
    modifiers: [{ code: 'cut', name: 'Cut', kind: 'percent', amount: 10, applies_to: 'odd' }]
  }).card;
  assert.equal(priceEnquiry(half, { requested_services: [{ code: 'odd', label: 'Odd', quantity: 9 }] }).lines.find(line => line.code === 'cut').amount_cents, 34);
});

test('euro parsing does not use binary floats', () => {
  assert.equal(parseEurosToCents('10.10'), 1010);
  assert.equal(parseEurosToCents('10,1'), 1010);
  assert.equal(parseEurosToCents('10.999'), null);
  assert.equal(formatCents(1010), '€10.10');
});

test('a percent surcharge uses service lines only and does not compound', () => {
  const stacked = normalizeCard({
    minimum_cents: 0,
    services: [{ code: 'odd', name: 'Odd', unit: 'job', price_cents: 1000 }],
    modifiers: [
      { code: 'call', name: 'Call-out', kind: 'fixed', amount: 200, applies_to: '*' },
      { code: 'a', name: 'A', kind: 'percent', amount: 10, applies_to: '*' },
      { code: 'b', name: 'B', kind: 'percent', amount: 10, applies_to: '*' }
    ]
  }).card;
  const priced = priceEnquiry(stacked, { requested_services: [{ code: 'odd', label: 'Odd', quantity: 1 }] });
  assert.equal(priced.lines.find(line => line.code === 'a').amount_cents, 100);
  assert.equal(priced.lines.find(line => line.code === 'b').amount_cents, 100);
  assert.equal(priced.lines.filter(line => line.code === 'call').length, 1);
  assert.equal(priced.total_cents, 1400);
});

test('the code unknown is reserved and never receives a rate', () => {
  const rejected = normalizeCard({
    minimum_cents: 0,
    services: [{ code: 'unknown', name: 'Mystery', unit: 'job', price_cents: 5000 }],
    modifiers: []
  });
  assert.match(rejected.error, /unknown/);
  const forced = {
    currency: 'EUR',
    minimum_cents: 0,
    services: [{ code: 'unknown', name: 'Mystery', unit: 'job', price_cents: 5000, max_qty: 1, active: true }],
    modifiers: []
  };
  const priced = priceEnquiry(forced, { requested_services: [{ code: 'unknown', label: 'Mystery wash', quantity: 1 }] });
  assert.equal(priced.total_cents, null);
  assert.equal(priced.lines.some(line => line.kind === 'priced'), false);
  assert.ok(priced.blockers.some(item => item.startsWith('no_rate:')));
});
