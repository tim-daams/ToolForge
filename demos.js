// ToolForge Demo Lab interactions. All data is local, fictional and illustrative.
const menuToggle = document.querySelector('.menu-toggle');
const nav = document.querySelector('.nav-links');
menuToggle?.addEventListener('click', () => { const open = nav.classList.toggle('open'); menuToggle.setAttribute('aria-expanded', String(open)); });
nav?.querySelectorAll('a').forEach(a => a.addEventListener('click', () => { nav.classList.remove('open'); menuToggle?.setAttribute('aria-expanded','false'); }));

// Quote calculator
const size = document.getElementById('propertySize');
const sizeValue = document.getElementById('sizeValue');
const cleanType = document.getElementById('cleanType');
const frequency = document.getElementById('frequency');
const quoteTotal = document.getElementById('quoteTotal');
const quoteBreakdown = document.getElementById('quoteBreakdown');
const locale = document.documentElement.lang === 'nl' ? 'nl-NL' : 'en-IE';
const money = n => new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:2}).format(n);
function updateQuote(){
  if(!size) return;
  const sqm=Number(size.value); sizeValue.textContent=`${sqm} m²`;
  const base=Math.max(45,sqm*.9)*Number(cleanType.value)*Number(frequency.value);
  const extras=[...document.querySelectorAll('.quote-extra:checked')].reduce((sum,el)=>sum+Number(el.value),0);
  const total=base+extras;
  quoteTotal.textContent=money(total);
  quoteBreakdown.textContent=`${cleanType.options[cleanType.selectedIndex].text} · ${sqm} m² · extras ${money(extras)}`;
}
[size,cleanType,frequency].forEach(el=>el?.addEventListener('input',updateQuote));
document.querySelectorAll('.quote-extra').forEach(el=>el.addEventListener('change',updateQuote));
updateQuote();
document.getElementById('quoteEnquire')?.addEventListener('click',()=>{location.href='index.html#contact';});

// Booking demo — intentionally previews only; it does not reserve a real slot.
const dateInput=document.getElementById('bookingDate');
const serviceInput=document.getElementById('bookingService');
const feedback=document.getElementById('bookingFeedback');
let selectedTime='09:00';
if(dateInput){
  const today=new Date(); today.setMinutes(today.getMinutes()-today.getTimezoneOffset());
  dateInput.min=today.toISOString().slice(0,10);
  dateInput.value=today.toISOString().slice(0,10);
}
function updateBooking(){
  if(!serviceInput) return;
  const option=serviceInput.options[serviceInput.selectedIndex];
  const name=option.text.split(' — [0];
  document.getElementById('bookingSummaryService').textContent=name;
  document.getElementById('bookingSummaryPrice').textContent=money(Number(serviceInput.value));
  const date=dateInput?.value;
  const dateText=date?new Intl.DateTimeFormat(locale,{day:'2-digit',month:'short',year:'numeric'}).format(new Date(date+'T12:00:00')):'Choose a date';
  document.getElementById('bookingSummaryWhen').textContent=`${dateText} · ${selectedTime}`;
}
serviceInput?.addEventListener('change',updateBooking); dateInput?.addEventListener('change',updateBooking);
document.querySelectorAll('.time-slot').forEach(btn=>btn.addEventListener('click',()=>{document.querySelectorAll('.time-slot').forEach(b=>b.classList.remove('selected'));btn.classList.add('selected');selectedTime=btn.dataset.time;updateBooking();}));
document.getElementById('bookingForm')?.addEventListener('submit',e=>{e.preventDefault();if(!dateInput.value){feedback.textContent='Please choose a date first.';return;}feedback.textContent=`Preview ready: ${document.getElementById('bookingSummaryService').textContent} on ${document.getElementById('bookingSummaryWhen').textContent}. This is a demo — nothing has been booked.`;});
updateBooking();

// Fictional dashboard status interactions.
document.querySelectorAll('.status-select').forEach(select=>select.addEventListener('change',()=>{
  const row=select.closest('.job-row'); const job=row.querySelector('.job-info strong').textContent;
  const status=select.value; select.style.borderColor=status==='Completed'?'#238d70':status==='In progress'?'#2688c7':'#29415b';
  document.getElementById('dashboardFeedback').textContent=`Demo update: “${job}” is now marked ${status.toLowerCase()}. No customer data is stored.`;
}));
)[0];
  document.getElementById('bookingSummaryService').textContent=name;
  document.getElementById('bookingSummaryPrice').textContent=money(Number(serviceInput.value));
  const date=dateInput?.value;
  const dateText=date?new Intl.DateTimeFormat(locale,{day:'2-digit',month:'short',year:'numeric'}).format(new Date(date+'T12:00:00')):'Choose a date';
  document.getElementById('bookingSummaryWhen').textContent=`${dateText} · ${selectedTime}`;
}
serviceInput?.addEventListener('change',updateBooking); dateInput?.addEventListener('change',updateBooking);
document.querySelectorAll('.time-slot').forEach(btn=>btn.addEventListener('click',()=>{document.querySelectorAll('.time-slot').forEach(b=>b.classList.remove('selected'));btn.classList.add('selected');selectedTime=btn.dataset.time;updateBooking();}));
document.getElementById('bookingForm')?.addEventListener('submit',e=>{e.preventDefault();if(!dateInput.value){feedback.textContent='Please choose a date first.';return;}feedback.textContent=`Preview ready: ${document.getElementById('bookingSummaryService').textContent} on ${document.getElementById('bookingSummaryWhen').textContent}. This is a demo — nothing has been booked.`;});
updateBooking();

// Fictional dashboard status interactions.
document.querySelectorAll('.status-select').forEach(select=>select.addEventListener('change',()=>{
  const row=select.closest('.job-row'); const job=row.querySelector('.job-info strong').textContent;
  const status=select.value; select.style.borderColor=status==='Completed'?'#238d70':status==='In progress'?'#2688c7':'#29415b';
  document.getElementById('dashboardFeedback').textContent=`Demo update: “${job}” is now marked ${status.toLowerCase()}. No customer data is stored.`;
}));
