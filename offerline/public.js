function offerToken() {
  const hash = location.hash.startsWith('#') ? location.hash.slice(1) : location.hash;
  return new URLSearchParams(hash).get('t') || '';
}
const token = offerToken();
const $ = id => document.getElementById(id);
const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const safeWeb = value => /^https?:\/\//i.test(String(value || '')) ? String(value) : '';
function detail(label, value, href) {
  if (!value) return '';
  const content = href ? '<a href="' + esc(href) + '" rel="noopener noreferrer">' + esc(value) + '</a>' : esc(value);
  return '<p class="detail"><span>' + esc(label) + '</span>' + content + '</p>';
}
function paint(offer) {
  const nl = offer.language === 'nl';
  const business = offer.business || {};
  const customer = offer.customer || {};
  document.documentElement.lang = nl ? 'nl' : 'en';
  $('offerLabel').textContent = nl ? 'PRIJSVOORSTEL' : 'PRICE PROPOSAL';
  $('title').textContent = nl ? 'Offerte' : 'Your offer';
  $('subtitle').textContent = nl ? 'Een helder overzicht van de voorgestelde werkzaamheden.' : 'A clear breakdown of the requested work.';
  $('totalLabel').textContent = nl ? 'Totaal' : 'Total';
  $('businessBlock').querySelector('h2').textContent = nl ? 'Van' : 'From';
  $('customerBlock').querySelector('h2').textContent = nl ? 'Voor' : 'Prepared for';
  $('businessDetails').innerHTML =
    '<strong>' + esc(business.legal_name || business.name || offer.business_name || 'Offerline') + '</strong>' +
    detail(nl ? 'Handelsnaam' : 'Trading name', business.legal_name && business.name !== business.legal_name ? business.name : '') +
    detail('', business.address_line1) +
    detail('', [business.postal_code, business.city].filter(Boolean).join(' ')) +
    detail('', business.country) +
    detail(nl ? 'E-mail' : 'Email', business.email, business.email ? 'mailto:' + business.email : '') +
    detail(nl ? 'Telefoon' : 'Phone', business.phone, business.phone ? 'tel:' + business.phone : '') +
    detail('Web', business.website, safeWeb(business.website)) +
    detail(nl ? 'BTW-nummer' : 'VAT number', business.vat_number);
  $('customerDetails').innerHTML =
    '<strong>' + esc(customer.name || '') + '</strong>' +
    detail('', customer.address) +
    detail(nl ? 'E-mail' : 'Email', customer.email, customer.email ? 'mailto:' + customer.email : '') +
    detail(nl ? 'Telefoon' : 'Phone', customer.phone, customer.phone ? 'tel:' + customer.phone : '');
  $('customerBlock').hidden = ![customer.name, customer.address, customer.email, customer.phone].some(Boolean);
  $('lines').innerHTML = (offer.lines || []).map(line =>
    '<div class="line ' + (line.kind === 'unpriced' ? 'open' : '') + '"><span>' +
    esc(line.label) + (line.quantity ? ' × ' + esc(line.quantity) : '') +
    '</span><strong>' + esc(line.amount || (nl ? 'nog niet geprijsd' : 'not priced')) + '</strong></div>'
  ).join('');
  $('total').textContent = offer.total || (nl ? 'Nog niet vastgesteld' : 'Not yet priced');
  $('text').textContent = offer.text || '';
  $('reserve').textContent = nl
    ? 'Er is geen tijd gereserveerd en deze pagina verstuurt geen e-mail.'
    : 'No time is reserved and this page does not send email.';
  $('accept').hidden = offer.status !== 'approved' || !offer.total;
  $('accept').textContent = nl ? 'Akkoord met de geprijsde regels' : 'Accept the priced lines';
  $('offer').hidden = false;
  if (offer.status === 'accepted') $('notice').textContent = nl ? 'Akkoord ontvangen. Er is nog niets ingepland.' : 'Accepted. Nothing has been booked.';
  if (offer.status === 'expired') $('notice').textContent = nl ? 'Deze offerte is verlopen.' : 'This offer has expired.';
}
async function load() {
  if (!token) { $('notice').textContent = 'Missing offer link.'; return; }
  const response = await fetch('/api/offerline/public/view', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token })
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) { $('notice').textContent = body.error || 'Offer not found.'; $('notice').classList.add('error'); return; }
  paint(body);
}
$('accept').addEventListener('click', async () => {
  $('accept').disabled = true;
  const response = await fetch('/api/offerline/public/accept', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token })
  });
  const body = await response.json().catch(() => ({}));
  $('accept').disabled = false;
  if (!response.ok) { $('notice').textContent = body.error || 'Could not accept.'; $('notice').classList.add('error'); return; }
  paint(body);
});
load();
