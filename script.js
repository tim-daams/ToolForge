const menuToggle = document.querySelector('.menu-toggle');
const nav = document.querySelector('.nav-links');
menuToggle?.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  menuToggle.setAttribute('aria-expanded', String(open));
});
nav?.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
  nav.classList.remove('open'); menuToggle?.setAttribute('aria-expanded', 'false');
}));

let quantity = 1;
const quantityOutput = document.getElementById('quantity');
const serviceType = document.getElementById('serviceType');
const rush = document.getElementById('rush');
const total = document.getElementById('total');
function updateEstimate() {
  if (!serviceType || !rush || !quantityOutput || !total) return;
  const subtotal = Number(serviceType.value) * quantity;
  const amount = subtotal + (rush.checked ? subtotal * .15 : 0);
  quantityOutput.value = quantity;
  quantityOutput.textContent = quantity;
  total.textContent = new Intl.NumberFormat(document.documentElement.lang === 'nl' ? 'nl-NL' : 'en-IE', {style:'currency',currency:'EUR'}).format(amount);
}
document.getElementById('minus')?.addEventListener('click', () => { quantity = Math.max(1, quantity - 1); updateEstimate(); });
document.getElementById('plus')?.addEventListener('click', () => { quantity = Math.min(20, quantity + 1); updateEstimate(); });
serviceType?.addEventListener('change', updateEstimate);
rush?.addEventListener('change', updateEstimate);
updateEstimate();

document.querySelectorAll('[data-package]').forEach(link => link.addEventListener('click', () => {
  const packageName = link.dataset.package;
  const message = document.getElementById('message');
  if (message) message.value = `I'm interested in the ${packageName} package. `;
}));

// Supabase public client configuration. The publishable key is designed for browser use;
// access is restricted by the Row Level Security policies in supabase/setup.sql.
const SUPABASE_URL = 'https://hhlgruvqbxzdtktlhhrt.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_zmtnVnsvaL4yfITv9xGytw_eiFupSeb';
const supabaseClient = window.supabase?.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

const form = document.getElementById('contactForm');
form?.addEventListener('submit', async event => {
  event.preventDefault();
  const data = new FormData(form);
  const note = document.getElementById('formNote');
  const submit = form.querySelector('[type="submit"]');
  if (String(data.get('_gotcha') || '').trim()) return;

  const name = String(data.get('name') || '').trim();
  const email = String(data.get('email') || '').trim();
  const project = String(data.get('project') || '').trim();
  const message = String(data.get('message') || '').trim();

  if (!supabaseClient) {
    note.textContent = 'The enquiry service is temporarily unavailable. Please try again later.';
    return;
  }

  submit.disabled = true;
  submit.textContent = document.documentElement.lang === 'nl' ? 'Versturen…' : 'Sending…';
  try {
    const { data: { user } } = await supabaseClient.auth.getUser();
    const { error } = await supabaseClient.from('leads').insert({
      name, email, project, message, status: 'new', user_id: user?.id || null
    });
    if (error) throw error;
    form.reset();
    note.textContent = document.documentElement.lang === 'nl'
      ? 'Bedankt! Je aanvraag is veilig ontvangen. Ik neem contact met je op.'
      : 'Thanks! Your enquiry has been received securely. I will be in touch.';
    submit.textContent = document.documentElement.lang === 'nl' ? 'Verzonden ✓' : 'Sent ✓';
  } catch (error) {
    console.error('ToolForge enquiry save failed:', error);
    const enquiry = `ToolForge enquiry\\nName: ${name}\\nEmail: ${email}\\nProject: ${project}\\n\\n${message}`;
    const detail = error?.message ? ` Technische fout: ${error.message}` : '';
    try {
      await navigator.clipboard.writeText(enquiry);
      note.textContent = document.documentElement.lang === 'nl'
        ? `Opslaan is niet gelukt. Je aanvraag is naar je klembord gekopieerd; verstuur deze handmatig.${detail}`
        : `Saving failed. Your enquiry was copied to your clipboard; please send it manually.${detail}`;
    } catch {
      note.textContent = document.documentElement.lang === 'nl'
        ? `Opslaan is niet gelukt. Probeer het later opnieuw of neem rechtstreeks contact op.${detail}`
        : `Saving failed. Please try again later or contact ToolForge directly.${detail}`;
    }
    submit.disabled = false;
    submit.textContent = document.documentElement.lang === 'nl' ? 'Opnieuw proberen' : 'Try again';
  }
});

document.getElementById('year').textContent = new Date().getFullYear();
const observer = new IntersectionObserver(entries => entries.forEach(entry => {
  if (entry.isIntersecting) { entry.target.classList.add('visible'); observer.unobserve(entry.target); }
}), {threshold:.12});
document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
