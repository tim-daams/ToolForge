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

// Add your Formspree form endpoint here (format: https://formspree.io/f/xxxxxx).
// Until configured, submissions are copied locally and are not sent to ToolForge.
const FORMSPREE_ENDPOINT = '';

const form = document.getElementById('contactForm');
form?.addEventListener('submit', async event => {
  event.preventDefault();
  const data = new FormData(form);
  const note = document.getElementById('formNote');
  const submit = form.querySelector('[type="submit"]');
  if (String(data.get('_gotcha') || '').trim()) return;

  if (FORMSPREE_ENDPOINT.startsWith('https://formspree.io/f/')) {
    submit.disabled = true;
    submit.textContent = 'Sending…';
    try {
      const response = await fetch(FORMSPREE_ENDPOINT, {
        method: 'POST',
        body: data,
        headers: { Accept: 'application/json' }
      });
      if (!response.ok) throw new Error('Form submission failed');
      form.reset();
      note.textContent = 'Thanks — your enquiry has been sent. I will get back to you soon.';
      submit.textContent = 'Enquiry sent';
    } catch (error) {
      note.textContent = 'Your enquiry could not be sent. Please try again or copy your details and contact ToolForge directly.';
      submit.disabled = false;
      submit.textContent = 'Try again';
    }
    return;
  }

  const name = String(data.get('name') || '').trim();
  const email = String(data.get('email') || '').trim();
  const project = String(data.get('project') || '').trim();
  const message = String(data.get('message') || '').trim();
  const enquiry = `Hi ToolForge,\n\nMy name is ${name}.\nEmail: ${email}\nProject: ${project}\n\n${message || 'I would like to discuss a project.'}`;
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(enquiry).then(() => {
      note.textContent = 'Formspree is not connected yet. Your enquiry was copied so you can send it yourself.';
    }).catch(() => {
      note.textContent = 'Formspree is not connected yet. Clipboard access was blocked; please copy your enquiry manually.';
    });
  } else {
    note.textContent = 'Formspree is not connected yet and clipboard access is unavailable. Please copy your enquiry manually.';
  }
});

document.getElementById('year').textContent = new Date().getFullYear();
const observer = new IntersectionObserver(entries => entries.forEach(entry => {
  if (entry.isIntersecting) { entry.target.classList.add('visible'); observer.unobserve(entry.target); }
}), {threshold:.12});
document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
