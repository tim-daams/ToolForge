function offerToken() {
  const hash = location.hash.startsWith('#') ? location.hash.slice(1) : location.hash;
  return new URLSearchParams(hash).get('t') || '';
}
const token = offerToken();
const $ = id => document.getElementById(id);
const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
function paint(offer) {
  const nl = offer.language === 'nl';
  document.documentElement.lang = nl ? 'nl' : 'en';
  $('title').textContent = offer.business_name || (nl ? 'Offerte' : 'Offer');
  $('lines').innerHTML = (offer.lines || []).map(line => '<div class="line"><span>' + esc(line.label) + (line.quantity ? ' × ' + esc(line.quantity) : '') + '</span><span>' + esc(line.amount || (nl ? 'nog niet geprijsd' : 'not priced')) + '</span></div>').join('');
  $('total').textContent = offer.total ? (nl ? 'Totaal ' : 'Total ') + offer.total : (nl ? 'Er is nog geen totaal. Open regels zijn niet geprijsd.' : 'There is no total yet. Open lines are not priced.');
  $('text').textContent = offer.text || '';
  $('reserve').textContent = nl ? 'Er is geen tijd gereserveerd en deze pagina verstuurt geen e-mail.' : 'No time is reserved and this page does not send email.';
  $('accept').hidden = offer.status !== 'approved';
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
