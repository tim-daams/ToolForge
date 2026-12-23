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

/* Interactive 3D Mars globe: rusty surface, polar ice and impact craters. */
(() => {
 const canvas=document.getElementById('toolforgeGlobe');if(!canvas)return;
 const ctx=canvas.getContext('2d',{alpha:true});if(!ctx)return;
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 const dots=[];
 for(let lat=-86;lat<=86;lat+=3.8)for(let lon=-180;lon<180;lon+=3.8){
  const n=Math.sin(lat*12.9898+lon*78.233)*43758.5453;
  dots.push({lat,lon,noise:n-Math.floor(n)});
 }
 const craters=[
  [-12,42, .11],[-36,112,.075],[24,-38,.07],[48,80,.055],[-52,-62,.09],
  [5,145,.045],[62,-125,.04],[-20,-145,.06],[32,12,.035],[-65,30,.045],
  [12,95,.028],[-5,-10,.03],[42,-75,.025],[-42,165,.035]
 ];
 let w=0,h=0,dpr=1,rotation=0,tiltX=0,tiltY=0,targetX=0,targetY=0,frame=0;
 const resize=()=>{const r=canvas.getBoundingClientRect();dpr=Math.min(window.devicePixelRatio||1,1.7);w=r.width;h=r.height;canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);};
 resize();new ResizeObserver(resize).observe(canvas);
 canvas.addEventListener('pointermove',e=>{const r=canvas.getBoundingClientRect();targetY=((e.clientX-r.left)/r.width-.5)*.24;targetX=((e.clientY-r.top)/r.height-.5)*-.16;},{passive:true});
 canvas.addEventListener('pointerleave',()=>{targetX=0;targetY=0;},{passive:true});
 const project=(lat,lon,R)=>{
  const a=lat*Math.PI/180,b=(lon+rotation)*Math.PI/180;
  const x=Math.cos(a)*Math.sin(b),y=Math.sin(a),z=Math.cos(a)*Math.cos(b);
  const xx=x*Math.cos(tiltY)-z*Math.sin(tiltY),zz=x*Math.sin(tiltY)+z*Math.cos(tiltY);
  const yy=y*Math.cos(tiltX)-zz*Math.sin(tiltX),depth=y*Math.sin(tiltX)+zz*Math.cos(tiltX);
  return {x:xx*R,y:yy*R,z:depth};
 };
 function draw(){
  if(!w||!h)return;ctx.clearRect(0,0,w,h);
  const cx=w/2,cy=h/2,R=Math.min(w,h)*.355;
  const halo=ctx.createRadialGradient(cx,cy,R*.82,cx,cy,R*1.35);
  halo.addColorStop(0,'rgba(239,91,43,.23)');halo.addColorStop(.42,'rgba(202,67,35,.11)');halo.addColorStop(1,'rgba(4,12,25,0)');
  ctx.fillStyle=halo;ctx.beginPath();ctx.arc(cx,cy,R*1.35,0,Math.PI*2);ctx.fill();
  ctx.save();ctx.translate(cx,cy);
  const base=ctx.createRadialGradient(-R*.32,-R*.4,R*.04,R*.08,R*.1,R*1.12);
  base.addColorStop(0,'#eaa06b');base.addColorStop(.34,'#bd593b');base.addColorStop(.72,'#78382e');base.addColorStop(1,'#211b25');
  ctx.beginPath();ctx.arc(0,0,R,0,Math.PI*2);ctx.fillStyle=base;ctx.fill();
  ctx.save();ctx.beginPath();ctx.arc(0,0,R,0,Math.PI*2);ctx.clip();
  // Subtle rust-coloured surface regions, drifting with the rotating sphere.
  for(let i=0;i<craters.length;i++){
   const p=project(craters[i][0],craters[i][1],R);if(p.z<-.05)continue;
   const rr=craters[i][2]*R*(.72+p.z*.28);
   const g=ctx.createRadialGradient(p.x-rr*.25,p.y-rr*.3,rr*.08,p.x,p.y,rr*1.5);
   g.addColorStop(0,'rgba(241,157,99,.13)');g.addColorStop(.58,'rgba(75,35,34,.12)');g.addColorStop(1,'rgba(28,20,27,0)');
   ctx.fillStyle=g;ctx.beginPath();ctx.arc(p.x,p.y,rr*1.5,0,Math.PI*2);ctx.fill();
  }
  // Spherical point field, tinted by elevation-like noise and illumination.
  for(const p of dots){
   const q=project(p.lat,p.lon,R);if(q.z<-.12)continue;
   const light=Math.max(.16,Math.min(1,(q.z+.22)/1.22));
   const polar=Math.abs(p.lat)>76;
   const size=(.58+p.noise*.62)*(q.z>.55?1.12:.9);
   ctx.beginPath();ctx.arc(q.x,q.y,size,0,Math.PI*2);
   if(polar)ctx.fillStyle='rgba(239,208,174,'+(light*.75)+')';
   else if(p.noise>.72)ctx.fillStyle='rgba(243,155,100,'+(light*.85)+')';
   else if(p.noise<.22)ctx.fillStyle='rgba(67,37,39,'+(light*.75)+')';
   else ctx.fillStyle='rgba(202,112,75,'+(light*.9)+')';
   ctx.fill();
  }
  // Distinct impact craters with shadowed bowls and illuminated rims.
  for(let i=0;i<craters.length;i++){
   const p=project(craters[i][0],craters[i][1],R);if(p.z<.06)continue;
   const rr=craters[i][2]*R*(.68+p.z*.32);
   ctx.beginPath();ctx.arc(p.x,p.y,rr,0,Math.PI*2);
   ctx.fillStyle='rgba(55,29,31,.38)';ctx.fill();
   ctx.beginPath();ctx.arc(p.x-rr*.08,p.y-rr*.08,rr*.88,Math.PI*1.02,Math.PI*1.9);
   ctx.strokeStyle='rgba(255,184,130,.42)';ctx.lineWidth=Math.max(.8,rr*.09);ctx.stroke();
   ctx.beginPath();ctx.arc(p.x+rr*.08,p.y+rr*.12,rr*.7,0,Math.PI*2);
   ctx.strokeStyle='rgba(42,25,31,.28)';ctx.lineWidth=Math.max(.7,rr*.08);ctx.stroke();
  }
  // Polar ice hints and terminator shading.
  const north=project(83,0,R);if(north.z>0){ctx.beginPath();ctx.ellipse(north.x,north.y,R*.19,R*.055,-.1,0,Math.PI*2);ctx.fillStyle='rgba(242,222,197,.45)';ctx.fill();}
  const south=project(-83,0,R);if(south.z>0){ctx.beginPath();ctx.ellipse(south.x,south.y,R*.17,R*.045,.1,0,Math.PI*2);ctx.fillStyle='rgba(242,222,197,.32)';ctx.fill();}
  ctx.restore();
  // Atmospheric limb and highlight.
  ctx.beginPath();ctx.arc(0,0,R,0,Math.PI*2);ctx.strokeStyle='rgba(255,139,92,.72)';ctx.lineWidth=1.2;ctx.shadowColor='#f05b32';ctx.shadowBlur=22;ctx.stroke();ctx.shadowBlur=0;
  ctx.beginPath();ctx.arc(-R*.015,-R*.015,R*.985,Math.PI*1.18,Math.PI*1.78);ctx.strokeStyle='rgba(255,205,166,.38)';ctx.lineWidth=2;ctx.stroke();
  ctx.restore();
  if(!reduced){rotation+=.13;tiltX+=(targetX-tiltX)*.035;tiltY+=(targetY-tiltY)*.035;frame=requestAnimationFrame(draw);}
 }
 draw();
 document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelAnimationFrame(frame);else if(!reduced)frame=requestAnimationFrame(draw);});
})();
if(window.matchMedia('(hover:hover) and (pointer:fine)').matches){
 document.querySelectorAll('.solution-card,.price-card,.proof-card,.calculator-panel,.demo-lab-promo,.about-panel,.app-window,.demo-block').forEach(card=>{
  card.addEventListener('pointermove',e=>{const r=card.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;card.style.transform='perspective(900px) rotateX('+(-y*3.2)+'deg) rotateY('+(x*3.2)+'deg) translateY(-3px)';});
  card.addEventListener('pointerleave',()=>{card.style.transform='';});
 });
}
