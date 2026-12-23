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

/* Interactive 3D globe: spherical projection with rotating geographic point fields. */
(() => {
 const canvas=document.getElementById('toolforgeGlobe');if(!canvas)return;
 const ctx=canvas.getContext('2d',{alpha:true});if(!ctx)return;
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 const land=[
 [[-168,70],[-140,72],[-124,58],[-130,48],[-117,32],[-105,22],[-98,16],[-82,9],[-78,25],[-60,48],[-78,58],[-96,72],[-125,74]],
 [[-81,12],[-70,8],[-50,-2],[-44,-20],[-54,-55],[-70,-48],[-78,-20]],
 [[-18,36],[2,38],[30,31],[43,12],[50,-12],[35,-35],[18,-35],[4,-25],[-10,2]],
 [[-10,36],[-8,58],[15,72],[42,68],[60,55],[42,38],[25,35]],
 [[35,68],[75,75],[110,70],[150,58],[165,48],[145,35],[125,20],[105,5],[80,8],[60,25],[45,40]],
 [[112,-11],[154,-10],[153,-40],[132,-45],[114,-30]],[[-52,60],[-30,80],[-42,84],[-60,76]]
 ];
 const inside=(x,y,p)=>{let hit=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if(((a[1]>y)!==(b[1]>y))&&(x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0]))hit=!hit;}return hit;};
 const dots=[];for(let lat=-78;lat<=82;lat+=4)for(let lon=-180;lon<180;lon+=4)if(land.some(poly=>inside(lon,lat,poly)))dots.push({lat,lon,land:true});
 for(let lat=-80;lat<=80;lat+=9)for(let lon=-180;lon<180;lon+=9)if(!dots.some(p=>p.lat===lat&&p.lon===lon))dots.push({lat,lon,land:false});
 let w=0,h=0,dpr=1,rotation=0,tiltX=0,tiltY=0,targetX=0,targetY=0,frame=0;
 const resize=()=>{const r=canvas.getBoundingClientRect();dpr=Math.min(window.devicePixelRatio||1,1.7);w=r.width;h=r.height;canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);};
 resize();new ResizeObserver(resize).observe(canvas);
 canvas.addEventListener('pointermove',e=>{const r=canvas.getBoundingClientRect();targetY=((e.clientX-r.left)/r.width-.5)*.24;targetX=((e.clientY-r.top)/r.height-.5)*-.16;},{passive:true});
 canvas.addEventListener('pointerleave',()=>{targetX=0;targetY=0;},{passive:true});
 function draw(){if(!w||!h)return;ctx.clearRect(0,0,w,h);const cx=w/2,cy=h/2,R=Math.min(w,h)*.355;
  const glow=ctx.createRadialGradient(cx-R*.3,cy-R*.4,R*.04,cx,cy,R*1.25);glow.addColorStop(0,'rgba(24,130,255,.13)');glow.addColorStop(.72,'rgba(8,38,78,.10)');glow.addColorStop(1,'rgba(4,12,25,0)');ctx.fillStyle=glow;ctx.beginPath();ctx.arc(cx,cy,R*1.25,0,Math.PI*2);ctx.fill();
  ctx.save();ctx.translate(cx,cy);ctx.rotate(tiltY*.25);ctx.beginPath();ctx.arc(0,0,R,0,Math.PI*2);ctx.strokeStyle='rgba(65,178,255,.5)';ctx.lineWidth=1.2;ctx.shadowColor='#148dff';ctx.shadowBlur=22;ctx.stroke();ctx.shadowBlur=0;
  for(const p of dots){const lat=p.lat*Math.PI/180,lon=(p.lon+rotation)*Math.PI/180,x=Math.cos(lat)*Math.sin(lon),y=Math.sin(lat),z=Math.cos(lat)*Math.cos(lon),xx=x*Math.cos(tiltY)-z*Math.sin(tiltY),zz=x*Math.sin(tiltY)+z*Math.cos(tiltY),yy=y*Math.cos(tiltX)-zz*Math.sin(tiltX),depth=y*Math.sin(tiltX)+zz*Math.cos(tiltX);if(depth<-.12)continue;const k=.78+depth*.22,px=xx*R*k,py=yy*R*k,alpha=Math.max(.12,Math.min(1,(depth+.18)/1.18));ctx.beginPath();ctx.arc(px,py,(p.land?1.15:.62)*(.55+alpha*.55),0,Math.PI*2);ctx.fillStyle=p.land?'rgba(57,202,255,'+(alpha*.9)+')':'rgba(75,144,195,'+(alpha*.38)+')';ctx.shadowColor=p.land?'#1dbdff':'transparent';ctx.shadowBlur=p.land&&depth>.4?5:0;ctx.fill();}
  ctx.shadowBlur=0;ctx.beginPath();ctx.ellipse(0,0,R*.98,R*.28,-.12,0,Math.PI*2);ctx.strokeStyle='rgba(48,177,255,.18)';ctx.lineWidth=.7;ctx.stroke();ctx.restore();
  if(!reduced){rotation+=.13;tiltX+=(targetX-tiltX)*.035;tiltY+=(targetY-tiltY)*.035;}if(!reduced)frame=requestAnimationFrame(draw);
 }
 draw();document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelAnimationFrame(frame);else if(!reduced)frame=requestAnimationFrame(draw);});
})();
if(window.matchMedia('(hover:hover) and (pointer:fine)').matches){
 document.querySelectorAll('.solution-card,.price-card,.proof-card,.calculator-panel,.demo-lab-promo,.about-panel,.app-window,.demo-block').forEach(card=>{
  card.addEventListener('pointermove',e=>{const r=card.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;card.style.transform='perspective(900px) rotateX('+(-y*3.2)+'deg) rotateY('+(x*3.2)+'deg) translateY(-3px)';});
  card.addEventListener('pointerleave',()=>{card.style.transform='';});
 });
}
