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
  $('cardPanel').hidden = true;
  $('pastePanel').hidden = false;
  $('businessLabel').textContent = data.business.name + ' · ready to create quotes';
  renderHistory(data.offers || []);
}
function renderHistory(offers) {
  $('history').hidden = !offers.length;
  $('historyList').innerHTML = offers.map(offer => '<div class="line"><span>' + esc(offer.status) + ' · v' + esc(offer.version) + '</span><span>' + esc(offer.total_cents == null ? 'no total' : euros(offer.total_cents)) + '</span></div>').join('');
}
function renderResult(offer) {
  const snap = offer.snapshot || { lines: [], blockers: [] };
  const editable = offer.status === 'pending_approval';
  const lines = (snap.lines || []).map((line,index) => '<div class="line quote-line"><span>' + esc(line.label) + (line.quantity ? ' × ' + esc(line.quantity) : '') + '</span>' + (editable ? '<label class="price-edit">€ <input inputmode="decimal" data-price-index="' + index + '" value="' + esc(euros(line.unit_cents ?? line.amount_cents)) + '" aria-label="Unit price for ' + esc(line.label) + '"></label>' : '') + '<strong>' + esc(euros(line.amount_cents)) + '</strong></div>').join('');
  const blockers = (snap.blockers || []).length ? '<p class="notice error">Unpriced: ' + esc(snap.blockers.join(', ')) + '</p>' : '';
  const link = offer.link ? '<p class="linkbox">Link, not emailed: <a href="' + esc(offer.link) + '">' + esc(offer.link) + '</a></p>' : '';
  const assumptions = (snap.assumptions || []).length ? '<h3>Assumptions to check</h3><ul>' + snap.assumptions.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '';
  const questions = (snap.open_questions || []).length ? '<h3>Still to confirm</h3><ul>' + snap.open_questions.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '';
  const controls = editable ? '<div class="actions"><button type="button" class="quiet" data-act="save_prices">Save adjusted prices</button><button type="button" data-act="approve">Approve & create customer link</button><button type="button" class="quiet" data-act="hold">Save for later</button><button type="button" class="quiet" data-act="delete">Delete draft</button></div>' : '';
  $('result').innerHTML = '<div class="quote-review"><strong>AI quote draft — check the suggested prices</strong><p>These are indicative AI estimates, not verified supplier or market prices. Adjust them before sending the offer to your customer.</p></div>' + lines + blockers + assumptions + questions + '<pre>' + esc(snap.draft || '') + '</pre>' + link + '<p class="muted">Nothing is emailed and no appointment is booked. Approval creates a shareable customer link.</p>' + controls);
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
  const submit = $('authForm').querySelector('button[type="submit"]');
  if (!client) {
    notice('Offerline is still connecting to authentication. Please wait a moment and try again. If this message stays, reload the page.', true);
    return;
  }
  if (submit) { submit.disabled = true; submit.dataset.originalText ||= submit.textContent; submit.textContent = 'Signing in…'; }
  notice('Signing in…');
  try {
    const { error } = await client.auth.signInWithPassword({
      email: $('email').value.trim(),
      password: $('password').value
    });
    if (error) {
      notice(error.message || 'Sign-in failed. Check your email and password.', true);
      return;
    }
    notice('Signed in. Loading your Offerline account…');
    try {
      await refresh();
      notice('');
    } catch (err) {
      if (/No Offerline business/.test(err.message)) showApp(null);
      else notice('You are signed in, but Offerline could not load your business: ' + err.message, true);
    }
  } catch (err) {
    notice('Sign-in could not be completed: ' + (err?.message || 'Unknown connection error. Please try again.'), true);
  } finally {
    if (submit) { submit.disabled = false; submit.textContent = submit.dataset.originalText || 'Sign in'; }
  }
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
    notice('Business created. Describe your first customer job below.');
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
    const offer = await api('/api/offerline/quick-quote', { method: 'POST', headers: { 'Idempotency-Key': crypto.randomUUID().replace(/-/g, '') }, body: JSON.stringify({
      text: $('enquiry').value
    }) });
    renderResult(offer);
    notice(offer.reused ? 'Existing draft loaded.' : 'Your quote draft is ready. Check the prices and assumptions.');
  } catch (error) { notice(error.message, true); }
});
$('result').addEventListener('click', async event => {
  const action = event.target?.dataset?.act;
  if (!action) return;
  if (action === 'save_prices') {
    try {
      const prices = [...$('result').querySelectorAll('[data-price-index]')].map(input => cents(input.value));
      if (prices.some(value => value == null)) return notice('Enter valid prices, for example 1250.00.', true);
      const updated = await api('/api/offerline/offers/draft?id=' + encodeURIComponent($('result').dataset.id), { method:'PATCH', body:JSON.stringify({ version:Number($('result').dataset.version), unit_prices_cents:prices }) });
      renderResult(updated);
      notice('Prices updated. Review the quotation before approving.');
    } catch (error) { notice(error.message,true); }
    return;
  }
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
    $('authForm').querySelectorAll('input, button').forEach(control => { control.disabled = false; });
    notice('Offerline could not connect to authentication: ' + (error?.message || 'Unknown configuration error. Reload the page and try again.'), true);
  }
}
initializeSupabase();
