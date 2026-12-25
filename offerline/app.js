let client = null;
const $ = id => document.getElementById(id);
const notice = (message, error) => { const el = $('notice'); el.textContent = message || ''; el.classList.toggle('error', !!error); };
const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const euros = cents => (Number(cents || 0) / 100).toFixed(2);
const cents = value => { const match = String(value ?? '').trim().match(/^(\d{1,7})(?:[.,](\d{1,2}))?$/); return match ? Number(match[1]) * 100 + Number((match[2] || '').padEnd(2, '0')) : null; };

async function token() {
  const { data, error } = await client.auth.getSession();
  if (error || !data.session) return null;
  return data.session.access_token;
}
async function api(path, options = {}) {
  const access = await token();
  const response = await fetch(path, {
    ...options,
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + access, ...(options.headers || {}) }
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error || 'Request failed.');
  return body;
}

function serviceRow(service = {}) {
  const row = document.createElement('div');
  row.className = 'row';
  row.innerHTML = '<label>Code <span class="hint" tabindex="0" data-tip="An internal short code to recognise this service, for example CONSULT.">i</span><input data-code placeholder="consult" value="' + esc(service.code || '') + '"></label><label>Name <span class="hint" tabindex="0" data-tip="The service name shown in your rate card and used to match customer requests.">i</span><input data-name placeholder="Consultation" value="' + esc(service.name || '') + '"></label><label>Unit <span class="hint" tabindex="0" data-tip="Choose whether this price applies per job, per hour or per item.">i</span><select data-unit><option value="job">per job</option><option value="hour">per hour</option><option value="item">per item</option></select></label><label>Euros <span class="hint" tabindex="0" data-tip="Your price for the selected unit. Enter euros, for example 79.00.">i</span><input data-price inputmode="decimal" placeholder="79.00" value="' + esc(service.price_cents == null ? '' : euros(service.price_cents)) + '"></label>';
  row.querySelector('[data-unit]').value = service.unit || 'job';
  return row;
}
function modifierRow(mod = {}) {
  const row = document.createElement('div');
  row.className = 'row';
  row.innerHTML = '<label>Code <span class="hint" tabindex="0" data-tip="An internal short code, for example WEEKEND or URGENT.">i</span><input data-code placeholder="weekend" value="' + esc(mod.code || '') + '"></label><label>Name <span class="hint" tabindex="0" data-tip="The surcharge or discount name used when matching an enquiry.">i</span><input data-name placeholder="Weekend surcharge" value="' + esc(mod.name || '') + '"></label><label>Kind <span class="hint" tabindex="0" data-tip="Fixed adds or subtracts a euro amount. Percent applies a percentage to the matching price.">i</span><select data-kind><option value="fixed">fixed euros</option><option value="percent">percent</option></select></label><label>Amount <span class="hint" tabindex="0" data-tip="Enter a euro amount such as 20.00, or a whole percentage such as 10.">i</span><input data-amount inputmode="decimal" placeholder="20.00 or 10" value="' + esc(mod.amount == null ? '' : (mod.kind === 'percent' ? String(mod.amount) : euros(mod.amount))) + '"></label>';
  row.querySelector('[data-kind]').value = mod.kind || 'fixed';
  return row;
}
function readServices() {
  const services = [];
  for (const row of document.querySelectorAll('#services .row')) {
    const code = row.querySelector('[data-code]').value.trim();
    const name = row.querySelector('[data-name]').value.trim();
    if (!code && !name) continue;
    const price = cents(row.querySelector('[data-price]').value);
    if (price == null) throw new Error('Enter service prices as euros, for example 79.00.');
    const unit = row.querySelector('[data-unit]').value;
    services.push({ code, name, unit, price_cents: price, max_qty: unit === 'job' ? 1 : 20, active: true });
  }
  return services;
}
function readModifiers() {
  const modifiers = [];
  for (const row of document.querySelectorAll('#modifiers .row')) {
    const code = row.querySelector('[data-code]').value.trim();
    const name = row.querySelector('[data-name]').value.trim();
    if (!code && !name) continue;
    const kind = row.querySelector('[data-kind]').value;
    const raw = row.querySelector('[data-amount]').value.trim();
    const amount = kind === 'percent' ? Number(raw) : cents(raw);
    if (!Number.isInteger(amount)) throw new Error('Enter modifier amounts as whole percents or euros.');
    modifiers.push({ code, name, kind, amount, applies_to: '*', active: true });
  }
  return modifiers;
}

let current = null;
function showApp(data) {
  $('authPanel').hidden = true;
  $('app').hidden = false;
  $('signOut').hidden = false;
  if (!data?.business) {
    $('createPanel').hidden = false;
    $('cardPanel').hidden = true;
    $('pastePanel').hidden = true;
    $('history').hidden = true;
    return;
  }
  current = data;
  $('createPanel').hidden = true;
  $('cardPanel').hidden = false;
  $('pastePanel').hidden = false;
  $('businessLabel').textContent = data.business.name + ' · prices in cents on the server, shown here in euros';
  $('profileName').value = data.business.name || '';
  $('legalName').value = data.business.legal_name || '';
  $('businessEmail').value = data.business.email || '';
  $('businessPhone').value = data.business.phone || '';
  $('businessAddress').value = data.business.address_line1 || '';
  $('businessPostal').value = data.business.postal_code || '';
  $('businessCity').value = data.business.city || '';
  $('businessCountry').value = data.business.country || 'Netherlands';
  $('businessWebsite').value = data.business.website || '';
  $('vatNumber').value = data.business.vat_number || '';
  $('minimum').value = euros(data.business.minimum_cents);
  $('services').replaceChildren(...(data.services.filter(service => service.active).map(serviceRow)));
  if (!$('services').children.length) $('services').append(serviceRow());
  $('modifiers').replaceChildren(...(data.modifiers.filter(mod => mod.active).map(modifierRow)));
  renderHistory(data.offers || []);
}
function renderHistory(offers) {
  $('history').hidden = !offers.length;
  $('historyList').innerHTML = offers.map(offer => '<div class="line"><span>' + esc(offer.status) + ' · v' + esc(offer.version) + '</span><span>' + esc(offer.total_cents == null ? 'no total' : euros(offer.total_cents)) + '</span></div>').join('');
}
function renderResult(offer) {
  const snap = offer.snapshot || { lines: [], blockers: [] };
  const lines = (snap.lines || []).map(line => '<div class="line ' + (line.kind === 'unpriced' ? 'open' : '') + '"><span>' + esc(line.label) + (line.quantity ? ' × ' + esc(line.quantity) : '') + '</span><span>' + esc(line.kind === 'priced' ? euros(line.amount_cents) : 'not priced') + '</span></div>').join('');
  const blockers = (snap.blockers || []).length ? '<p class="notice error">Unpriced: ' + esc(snap.blockers.join(', ')) + '</p>' : '';
  const link = offer.link ? '<p class="linkbox">Link, not emailed: <a href="' + esc(offer.link) + '">' + esc(offer.link) + '</a></p>' : '';
  $('result').innerHTML = lines + blockers + '<pre>' + esc(snap.draft || '') + '</pre>' + link + '<p class="muted">Draft source: ' + esc(snap.draft_source || 'unknown') + '. No email was sent. No time was booked.</p><div class="actions"><button type="button" data-act="approve">Approve</button><button type="button" class="quiet" data-act="approve_partial">Approve without a total</button><button type="button" class="quiet" data-act="hold">Hold</button><button type="button" class="quiet" data-act="delete">Delete enquiry</button></div>';
  $('result').dataset.id = offer.id;
  $('result').dataset.enquiry = offer.enquiry_id || '';
  $('result').dataset.version = String(offer.version);
}

async function refresh() {
  const data = await api('/api/offerline/business');
  showApp(data);
}
$('authForm').addEventListener('submit', async event => {
  event.preventDefault();
  if (!client) return notice('Account library failed to load.', true);
  notice('Signing in…');
  const { error } = await client.auth.signInWithPassword({ email: $('email').value.trim(), password: $('password').value });
  if (error) return notice(error.message, true);
  try { await refresh(); notice(''); } catch (err) { if (/No Offerline business/.test(err.message)) showApp(null); else notice(err.message, true); }
});
$('signUp').addEventListener('click', async () => {
  if (!client) return notice('Account library failed to load.', true);
  const { data, error } = await client.auth.signUp({ email: $('email').value.trim(), password: $('password').value });
  if (error) return notice(error.message, true);
  notice(data.session ? 'Account created.' : 'Account created. Confirm the email if Supabase requires it, then sign in.');
  if (data.session) { try { await refresh(); } catch (err) { if (/No Offerline business/.test(err.message)) showApp(null); else notice(err.message, true); } }
});
$('forgotPassword').addEventListener('click', async () => {
  if (!client) return notice('Account library failed to load.', true);
  const email = $('email').value.trim();
  if (!email) return notice('Enter your email address first.', true);
  notice('Sending password reset email…');
  const redirectTo = location.origin + '/offerline?recovery=1';
  const { error } = await client.auth.resetPasswordForEmail(email, { redirectTo });
  if (error) return notice(error.message, true);
  notice('If an account exists for this address, Supabase will send a password reset link. Check your inbox and spam folder.');
});
$('resetForm').addEventListener('submit', async event => {
  event.preventDefault();
  const password = $('newPassword').value;
  if (password.length < 8) return notice('Use at least 8 characters.', true);
  if (password !== $('confirmPassword').value) return notice('The passwords do not match.', true);
  const { error } = await client.auth.updateUser({ password });
  if (error) return notice(error.message, true);
  $('resetPanel').hidden = true;
  $('authPanel').hidden = false;
  $('password').value = '';
  notice('Password updated. You can now sign in with your new password.');
});
$('signOut').addEventListener('click', async () => { await client.auth.signOut(); location.reload(); });
$('createBusiness').addEventListener('click', async () => {
  try {
    await api('/api/offerline/business', { method: 'POST', body: JSON.stringify({ name: $('businessName').value.trim(), locale: $('locale').value }) });
    await refresh();
    notice('Business created. Add the rate card before pasting an enquiry.');
  } catch (error) { notice(error.message, true); }
});
$('saveProfile').addEventListener('click', async () => {
  try {
    const saved = await api('/api/offerline/business', { method: 'PUT', body: JSON.stringify({
      name: $('profileName').value,
      legal_name: $('legalName').value,
      address_line1: $('businessAddress').value,
      postal_code: $('businessPostal').value,
      city: $('businessCity').value,
      country: $('businessCountry').value,
      email: $('businessEmail').value,
      phone: $('businessPhone').value,
      website: $('businessWebsite').value,
      vat_number: $('vatNumber').value
    }) });
    current = { ...current, ...saved, offers: current.offers || [] };
    notice('Business profile saved.');
  } catch (error) { notice(error.message, true); }
});
$('addService').addEventListener('click', () => $('services').append(serviceRow()));
$('addModifier').addEventListener('click', () => $('modifiers').append(modifierRow()));
$('saveCard').addEventListener('click', async () => {
  try {
    const minimum = cents($('minimum').value);
    if (minimum == null) return notice('Enter the minimum as euros, for example 50.00.', true);
    const saved = await api('/api/offerline/card', { method: 'PUT', body: JSON.stringify({ minimum_cents: minimum, services: readServices(), modifiers: readModifiers() }) });
    showApp({ ...current, ...saved, offers: current.offers || [] });
    notice('Rate card saved.');
  } catch (error) { notice(error.message, true); }
});
$('price').addEventListener('click', async () => {
  try {
    notice('Pricing…');
    const offer = await api('/api/offerline/enquiries', { method: 'POST', headers: { 'Idempotency-Key': crypto.randomUUID().replace(/-/g, '') }, body: JSON.stringify({
      text: $('enquiry').value,
      customer: {
        name: $('customerName').value,
        email: $('customerEmail').value,
        phone: $('customerPhone').value,
        address: $('customerAddress').value
      }
    }) });
    renderResult(offer);
    notice(offer.reused ? 'This idempotency key was already used.' : 'Draft ready for approval.');
  } catch (error) { notice(error.message, true); }
});
$('result').addEventListener('click', async event => {
  const action = event.target?.dataset?.act;
  if (!action) return;
  if (action === 'delete') {
    if (!window.confirm('Delete this enquiry and its offer from Offerline? Nothing is emailed.')) return;
    try {
      await api('/api/offerline/enquiries/' + $('result').dataset.enquiry, { method: 'DELETE' });
      $('result').replaceChildren();
      notice('Enquiry deleted.');
      await refresh();
    } catch (error) { notice(error.message, true); }
    return;
  }
  try {
    const decided = await api('/api/offerline/offers/' + $('result').dataset.id + '/decide', { method: 'POST', body: JSON.stringify({ action, version: Number($('result').dataset.version) }) });
    if (!decided.snapshot) {
      const full = await api('/api/offerline/offers/' + decided.id);
      full.link = decided.link;
      renderResult(full);
    } else renderResult(decided);
    notice(decided.link ? 'Approved. Copy the link. It was not emailed.' : 'Offer updated. Nothing was sent.');
  } catch (error) { notice(error.message, true); }
});

// The browser uses the same environment-specific Supabase project as the server API.
// On the Offerline preview this is the isolated test project; production keeps the site's existing defaults.
$('authForm').querySelectorAll('input, button').forEach(control => { control.disabled = true; });
async function initializeSupabase() {
  try {
    const response = await fetch('/api/offerline/config', { cache: 'no-store' });
    const config = await response.json().catch(() => ({}));
    if (!response.ok || !config.url || !config.publishableKey) {
      throw new Error(config.error || 'Offerline authentication configuration is unavailable.');
    }
    if (!window.supabase?.createClient) throw new Error('Account library failed to load.');
    client = window.supabase.createClient(config.url, config.publishableKey);
    $('authForm').querySelectorAll('input, button').forEach(control => { control.disabled = false; });
    client.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        $('authPanel').hidden = true;
        $('resetPanel').hidden = false;
        notice('Choose a new password for your account.');
      }
    });
    if (new URLSearchParams(location.search).get('recovery') === '1' && location.hash.includes('access_token')) {
      $('authPanel').hidden = true;
      $('resetPanel').hidden = false;
      notice('Choose a new password for your account.');
    }
    const { data, error } = await client.auth.getSession();
    if (error) throw error;
    if (!data.session) return;
    try { await refresh(); }
    catch (error) {
      if (/No Offerline business/.test(error.message)) showApp(null);
      else notice(error.message, true);
    }
  } catch (error) {
    notice('Could not connect to Offerline authentication: ' + error.message, true);
  }
}
initializeSupabase();
