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

const form = document.getElementById('contactForm');
form?.addEventListener('submit', event => {
  event.preventDefault();
  const data = new FormData(form);
  const name = String(data.get('name') || '').trim();
  const email = String(data.get('email') || '').trim();
  const project = String(data.get('project') || '').trim();
  const message = String(data.get('message') || '').trim();
  const text = `Hi ToolForge,\n\nMy name is ${name}.\nEmail: ${email}\nProject: ${project}\n\n${message || 'I would like to discuss a project.'}`;
  const note = document.getElementById('formNote');
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(text).then(() => {
      note.textContent = 'Enquiry copied. Paste it into your preferred message or email app to send it to ToolForge.';
    }).catch(() => {
      note.textContent = 'Clipboard access was blocked. Please select and copy your enquiry manually.';
    });
  } else {
    note.textContent = 'Clipboard access is unavailable. Please select and copy your enquiry manually.';
  }
});

document.getElementById('year').textContent = new Date().getFullYear();
const observer = new IntersectionObserver(entries => entries.forEach(entry => {
  if (entry.isIntersecting) { entry.target.classList.add('visible'); observer.unobserve(entry.target); }
}), {threshold:.12});
document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
