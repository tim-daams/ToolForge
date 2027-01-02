const menuToggle = document.querySelector('.menu-toggle');
const nav = document.querySelector('.nav-links');
menuToggle?.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  menuToggle.setAttribute('aria-expanded', String(open));
});
nav?.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
  nav.classList.remove('open'); menuToggle?.setAttribute('aria-expanded', 'false');
}));

// Close navigation dropdowns and the mobile menu when scrolling starts.
const closeNavDropdowns = () => {
  nav?.querySelectorAll('.nav-dropdown[open]').forEach(dropdown => dropdown.removeAttribute('open'));
  if (nav?.classList.contains('open')) {
    nav.classList.remove('open');
    menuToggle?.setAttribute('aria-expanded', 'false');
  }
};
window.addEventListener('scroll', closeNavDropdowns, { passive: true });
nav?.addEventListener('scroll', closeNavDropdowns, { passive: true });
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') closeNavDropdowns();
});
document.addEventListener('click', event => {
  // Clicking the menu button must not immediately undo its own open action.
  if (!event.target.closest('.nav-dropdown')) {
    nav?.querySelectorAll('.nav-dropdown[open]').forEach(dropdown => dropdown.removeAttribute('open'));
  }
  // Close the mobile panel only when the click is outside both the panel and its toggle.
  if (!event.target.closest('.nav-links') && !event.target.closest('.menu-toggle') && nav?.classList.contains('open')) {
    nav.classList.remove('open');
    menuToggle?.setAttribute('aria-expanded', 'false');
  }
});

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
  trackVercelEvent('Pricing Click', { package: packageName.split(' — ')[0] || 'unknown' });
  const message = document.getElementById('message');
  if (message) message.value = document.documentElement.lang === 'nl'
    ? `Ik ben geïnteresseerd in het pakket ${packageName}. `
    : `I'm interested in the ${packageName} package. `;
}));

// Supabase public client configuration. The publishable key is designed for browser use;
// access is restricted by the Row Level Security policies in supabase/setup.sql.
const SUPABASE_URL = 'https://hhlgruvqbxzdtktlhhrt.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_zmtnVnsvaL4yfITv9xGytw_eiFupSeb';
const supabaseClient = window.supabase?.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
const analyticsContext = { language: document.documentElement.lang === 'nl' ? 'nl' : 'en', device: /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) ? 'mobile' : 'desktop' };
function trackVercelEvent(name, data = {}) {
  const experimentContext = window.toolforgeExperiment
    ? { homepage_hero_copy: window.toolforgeExperiment.variant }
    : {};
  if (typeof window.va === 'function') window.va('event', { name, data: { ...analyticsContext, ...experimentContext, ...data } });
}
/* Privacy-friendly first-party analytics: no cookies, persistent IDs, or IP storage. */
if (supabaseClient && !location.pathname.startsWith('/admin')) {
  const rawPagePath = location.pathname || '/';
  // Keep equivalent static-file and clean URLs grouped under one readable route.
  const pagePath = rawPagePath.replace(/\/index\.html$/i,'/').replace(/\.html$/i,'').replace(/\/+$/,'') || '/';
  const params = new URLSearchParams(location.search);
  const referrerHost = (() => { try { return document.referrer ? new URL(document.referrer).hostname : ''; } catch { return ''; } })();
  const source = (params.get('utm_source') || referrerHost || 'Direct / none').slice(0,120);
  const deviceType = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) ? 'Mobile' : 'Desktop';
  const trackEvent = (eventName) => {
    supabaseClient.from('website_events').insert({
      event_name: eventName,
      page_path: pagePath.slice(0,240),
      source,
      device_type: deviceType
    }).then(({error}) => { if (error) console.warn('ToolForge analytics event was not saved:', error.message); });
  };
  trackEvent('page_view');
  document.addEventListener('click', event => {
    if (event.target.closest('[data-experiment-cta]')) {
      trackVercelEvent('Homepage Hero CTA Click', { placement: 'hero_primary' });
    }
    const banner = event.target.closest('a.shopper-promo, a.giveaway-banner');
    if (banner) {
      trackEvent('banner_click');
      trackVercelEvent('Mystery Shopper Banner Click', { placement: 'homepage_mystery_shopper_banner' });
      return;
    }
    const link = event.target.closest('a');
    if (!link) return;
    if (link.matches('a[href^="mailto:"],a[href^="tel:"],[data-analytics="contact"]') || /#contact(?:$|[?])/.test(link.getAttribute('href') || '')) {
      trackEvent('contact_click');
      trackVercelEvent('Contact Click', { placement: link.getAttribute('href')?.startsWith('mailto:') ? 'email' : link.getAttribute('href')?.startsWith('tel:') ? 'phone' : 'contact_link' });
    }
  });
  document.getElementById('contactForm')?.addEventListener('submit', () => {
    // Record only after the enquiry insert succeeds; no form fields are sent to analytics.
    const note = document.getElementById('formNote');
    const observer = new MutationObserver(() => {
      if (/received securely|veilig ontvangen/i.test(note?.textContent || '')) {
        trackEvent('enquiry_submit');
        trackVercelEvent('Enquiry Submitted', { form: 'project_enquiry' });
        observer.disconnect();
      }
    });
    if (note) observer.observe(note, {childList:true,subtree:true,characterData:true});
    setTimeout(() => observer.disconnect(), 15000);
  });
}


const form = document.getElementById('contactForm');
if (form) {
  try {
    const savedConversation = sessionStorage.getItem('toolforge_nora_conversation');
    if (savedConversation) {
      const history = JSON.parse(savedConversation);
      if (Array.isArray(history) && history.length) {
        const nl = document.documentElement.lang === 'nl';
        const transcript = history.slice(-12).map(item => {
          const speaker = item.role === 'assistant' ? (nl ? 'Nora' : 'Nora') : (nl ? 'Bezoeker' : 'Visitor');
          const line = String(item.text || '').trim();
          return line ? speaker + ': ' + line : '';
        }).filter(Boolean).join('\n\n').slice(-10000);
        const messageField = form.querySelector('[name="message"]');
        if (messageField && !messageField.value.trim()) {
          messageField.value = (nl
            ? 'Gesprek met Nora — deze context is alvast toegevoegd zodat je niets opnieuw hoeft uit te leggen:\n\n'
            : 'Conversation with Nora — included so you do not need to explain everything again:\n\n') + transcript;
        }
        const shopIntent = /webshop|web shop|webwinkel|dropship|e-commerce|ecommerce/i.test(transcript);
        if (shopIntent) {
          const projectField = form.querySelector('[name="project"]');
          const option = Array.from(projectField?.options || []).find(o =>
            /website op maat|custom website/i.test(o.textContent || '')
          );
          if (option) projectField.value = option.value;
        }
      }
    }
  } catch (error) {
    console.warn('Could not restore Nora conversation context:', error);
  }
}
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

    // Notify the ToolForge team only after Supabase has safely stored the enquiry.
    let notificationSent = false;
    try {
      const notification = await fetch('/api/notify-lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email,
          project,
          message,
          language: document.documentElement.lang === 'nl' ? 'nl' : 'en',
          page: location.pathname,
          honeypot: String(data.get('_gotcha') || '')
        })
      });
      notificationSent = notification.ok;
      if (!notification.ok) console.warn('ToolForge enquiry notification was not sent:', notification.status);
    } catch (notificationError) {
      console.warn('ToolForge enquiry notification failed:', notificationError);
    }

    form.reset();
    note.textContent = document.documentElement.lang === 'nl'
      ? (notificationSent
          ? 'Bedankt! Je aanvraag is veilig ontvangen. Ik neem contact met je op.'
          : 'Bedankt! Je aanvraag is opgeslagen. De e-mailmelding kon nog niet worden verstuurd; we verwerken je aanvraag.')
      : (notificationSent
          ? 'Thanks! Your enquiry has been received securely. I will be in touch.'
          : 'Thanks! Your enquiry has been saved. The email notification could not be sent yet; your enquiry is recorded.');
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

/* Lightweight projected 3D Mars renderer. Pauses off-screen and caps mobile rendering. */
(() => {
 const canvas=document.getElementById('toolforgeGlobe');if(!canvas)return;
 const ctx=canvas.getContext('2d',{alpha:true});if(!ctx)return;
 const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
 const mobile=window.matchMedia('(max-width: 700px)');
 const dots=[];
 const step=mobile.matches?5.8:4.8;
 for(let lat=-86;lat<=86;lat+=step)for(let lon=-180;lon<180;lon+=step){
  const n=Math.sin(lat*12.9898+lon*78.233)*43758.5453;
  dots.push({lat,lon,noise:n-Math.floor(n)});
 }
 const craters=[[-12,42,.11],[-36,112,.075],[24,-38,.07],[48,80,.055],[-52,-62,.09],[5,145,.045],[62,-125,.04],[-20,-145,.06],[32,12,.035],[-65,30,.045],[12,95,.028],[-5,-10,.03],[42,-75,.025],[-42,165,.035]];
 let w=0,h=0,dpr=1,rotation=0,tiltX=0,tiltY=0,targetX=0,targetY=0,frame=0,lastFrame=0,visible=false;
 const resize=()=>{const r=canvas.getBoundingClientRect();dpr=Math.min(window.devicePixelRatio||1,mobile.matches?1.05:1.35);w=r.width;h=r.height;canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);};
 resize();const resizeObserver=new ResizeObserver(resize);resizeObserver.observe(canvas);
 canvas.addEventListener('pointermove',e=>{const r=canvas.getBoundingClientRect();targetY=((e.clientX-r.left)/r.width-.5)*.24;targetX=((e.clientY-r.top)/r.height-.5)*-.16;},{passive:true});
 canvas.addEventListener('pointerleave',()=>{targetX=0;targetY=0;},{passive:true});
 const project=(lat,lon,R)=>{
  const a=lat*Math.PI/180,b=(lon+rotation)*Math.PI/180;
  const x=Math.cos(a)*Math.sin(b),y=Math.sin(a),z=Math.cos(a)*Math.cos(b);
  const xx=x*Math.cos(tiltY)-z*Math.sin(tiltY),zz=x*Math.sin(tiltY)+z*Math.cos(tiltY);
  const yy=y*Math.cos(tiltX)-zz*Math.sin(tiltX),depth=y*Math.sin(tiltX)+zz*Math.cos(tiltX);
  return{x:xx*R,y:yy*R,z:depth};
 };
 function draw(now=0){
  if(!visible||document.hidden)return;
  if(now-lastFrame<33){frame=requestAnimationFrame(draw);return;}
  lastFrame=now;
  if(!w||!h)return;
  ctx.clearRect(0,0,w,h);
  const cx=w/2,cy=h/2,R=Math.min(w,h)*.325;
  const halo=ctx.createRadialGradient(cx,cy,R*.82,cx,cy,R*1.35);
  halo.addColorStop(0,'rgba(239,91,43,.2)');halo.addColorStop(.42,'rgba(202,67,35,.09)');halo.addColorStop(1,'rgba(4,12,25,0)');
  ctx.fillStyle=halo;ctx.beginPath();ctx.arc(cx,cy,R*1.35,0,Math.PI*2);ctx.fill();
  ctx.save();ctx.translate(cx,cy);
  const base=ctx.createRadialGradient(-R*.32,-R*.4,R*.04,R*.08,R*.1,R*1.12);
  base.addColorStop(0,'#eaa06b');base.addColorStop(.34,'#bd593b');base.addColorStop(.72,'#78382e');base.addColorStop(1,'#211b25');
  ctx.beginPath();ctx.arc(0,0,R,0,Math.PI*2);ctx.fillStyle=base;ctx.fill();
  ctx.save();ctx.beginPath();ctx.arc(0,0,R,0,Math.PI*2);ctx.clip();
  for(const crater of craters){
   const p=project(crater[0],crater[1],R);if(p.z<-.05)continue;
   const rr=crater[2]*R*(.72+p.z*.28);
   const g=ctx.createRadialGradient(p.x-rr*.25,p.y-rr*.3,rr*.08,p.x,p.y,rr*1.5);
   g.addColorStop(0,'rgba(241,157,99,.13)');g.addColorStop(.58,'rgba(75,35,34,.12)');g.addColorStop(1,'rgba(28,20,27,0)');
   ctx.fillStyle=g;ctx.beginPath();ctx.arc(p.x,p.y,rr*1.5,0,Math.PI*2);ctx.fill();
  }
  for(const p of dots){
   const q=project(p.lat,p.lon,R);if(q.z<-.12)continue;
   const light=Math.max(.16,Math.min(1,(q.z+.22)/1.22));
   const polar=Math.abs(p.lat)>76,size=(.58+p.noise*.62)*(q.z>.55?1.12:.9);
   ctx.beginPath();ctx.arc(q.x,q.y,size,0,Math.PI*2);
   ctx.fillStyle=polar?'rgba(239,208,174,'+(light*.75)+')':p.noise>.72?'rgba(243,155,100,'+(light*.85)+')':p.noise<.22?'rgba(67,37,39,'+(light*.75)+')':'rgba(202,112,75,'+(light*.9)+')';
   ctx.fill();
  }
  for(const crater of craters){
   const p=project(crater[0],crater[1],R);if(p.z<.06)continue;
   const rr=crater[2]*R*(.68+p.z*.32);
   ctx.beginPath();ctx.arc(p.x,p.y,rr,0,Math.PI*2);ctx.fillStyle='rgba(55,29,31,.38)';ctx.fill();
   ctx.beginPath();ctx.arc(p.x-rr*.08,p.y-rr*.08,rr*.88,Math.PI*1.02,Math.PI*1.9);ctx.strokeStyle='rgba(255,184,130,.42)';ctx.lineWidth=Math.max(.8,rr*.09);ctx.stroke();
   ctx.beginPath();ctx.arc(p.x+rr*.08,p.y+rr*.12,rr*.7,0,Math.PI*2);ctx.strokeStyle='rgba(42,25,31,.28)';ctx.lineWidth=Math.max(.7,rr*.08);ctx.stroke();
  }
  for(const [lat,rx,ry,alpha] of [[83,.19,.055,.45],[-83,.17,.045,.32]]){
   const p=project(lat,0,R);if(p.z>0){ctx.beginPath();ctx.ellipse(p.x,p.y,R*rx,R*ry,0,0,Math.PI*2);ctx.fillStyle='rgba(242,222,197,'+alpha+')';ctx.fill();}
  }
  ctx.restore();
  ctx.beginPath();ctx.arc(0,0,R,0,Math.PI*2);ctx.strokeStyle='rgba(255,139,92,.68)';ctx.lineWidth=1.2;ctx.shadowColor='#f05b32';ctx.shadowBlur=mobile.matches?9:15;ctx.stroke();ctx.shadowBlur=0;
  ctx.beginPath();ctx.arc(-R*.015,-R*.015,R*.985,Math.PI*1.18,Math.PI*1.78);ctx.strokeStyle='rgba(255,205,166,.32)';ctx.lineWidth=2;ctx.stroke();
  ctx.restore();
  if(!motion.matches){rotation+=mobile.matches?.075:.1;tiltX+=(targetX-tiltX)*.035;tiltY+=(targetY-tiltY)*.035;frame=requestAnimationFrame(draw);}
 }
 const start=()=>{if(visible&&!document.hidden&&!motion.matches&&!frame){lastFrame=0;frame=requestAnimationFrame(draw);}else if(visible&&!document.hidden&&!frame){draw(performance.now());}};
 const stop=()=>{if(frame)cancelAnimationFrame(frame);frame=0;};
 const visibility=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible)start();else stop();},{threshold:.05});
 visibility.observe(canvas);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else start();});
 motion.addEventListener?.('change',()=>{stop();if(!motion.matches)start();else if(visible)draw(performance.now());});
 if(motion.matches){visible=true;draw(performance.now());}
})(); 
if(window.matchMedia('(hover:hover) and (pointer:fine)').matches){
 document.querySelectorAll('.solution-card,.price-card,.proof-card,.calculator-panel,.demo-lab-promo,.about-panel,.app-window,.demo-block').forEach(card=>{
  card.addEventListener('pointermove',e=>{const r=card.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;card.style.transform='perspective(900px) rotateX('+(-y*3.2)+'deg) rotateY('+(x*3.2)+'deg) translateY(-3px)';});
  card.addEventListener('pointerleave',()=>{card.style.transform='';});
 });
}


/* Interactive tech stack: hover on desktop, tap/click on touch devices. */
document.querySelectorAll('[data-tech-explorer]').forEach(explorer => {
  const tiles = [...explorer.querySelectorAll('[data-tech]')];
  const title = explorer.querySelector('[data-tech-title]');
  const description = explorer.querySelector('[data-tech-description]');
  const category = explorer.querySelector('[data-tech-category]');
  const index = explorer.querySelector('.tech-detail-index');
  const isDutch = document.documentElement.lang === 'nl';
  const copy = isDutch ? {
    html: ['HTML5','Vormt de semantische basis van websites en webapps: toegankelijke pagina’s, formulieren, inhoud en indelingen die op elk apparaat werken.','WEBONTWIKKELING'],
    css: ['CSS3','Bepaalt de visuele vormgeving en responsiviteit: indeling, ruimte, typografie, kleuren, overgangen en mobiele weergave.','WEBONTWIKKELING'],
    javascript: ['JavaScript','Voegt de logica en interactiviteit toe achter calculators, formulieren, dashboards en browsertools.','WEBONTWIKKELING'],
    n8n: ['n8n','Verbindt apps en diensten in geautomatiseerde werkprocessen, verplaatst informatie tussen systemen en vermindert terugkerend handwerk.','WERKPROCESAUTOMATISERING'],
    supabase: ['Supabase','Levert backenddiensten zoals databases, authenticatie en veilige gegevenstoegang voor webapplicaties.','BACKEND & DATA'],
    vercel: ['Vercel','Host en publiceert websites en webapplicaties. Wijzigingen in de code kunnen zo snel online worden gezet.','CLOUD & PUBLICATIE'],
    github: ['GitHub','Beheert projectcode en versies, houdt wijzigingen bij en ondersteunt samenwerking en gecontroleerde releases.','CODE & VERSIEBEHEER'],
    apis: ['API’s & integraties','Laten verschillende platforms informatie uitwisselen en acties starten, zodat maatwerktools samenwerken met diensten die een bedrijf al gebruikt.','GEKOPPELDE SYSTEMEN'],
    ai: ['AI-tools','Kunnen assistenten, contentverwerking en slimme stappen in werkprocessen ondersteunen wanneer dat echt iets toevoegt. De aanbieder wordt per project gekozen.','AI & INTELLIGENTIE']
  } : {
    html: ['HTML5','Provides the semantic structure of websites and web apps: accessible pages, forms, content and layouts that work across devices.','WEB DEVELOPMENT'],
    css: ['CSS3','Controls the visual design and responsive behaviour: layouts, spacing, typography, colours, transitions and mobile-friendly presentation.','WEB DEVELOPMENT'],
    javascript: ['JavaScript','Adds the logic and interactivity behind calculators, forms, dashboards and browser-based tools.','WEB DEVELOPMENT'],
    n8n: ['n8n','Connects apps and services into automated workflows, moving information between systems and reducing repetitive manual work.','WORKFLOW AUTOMATION'],
    supabase: ['Supabase','Provides backend services such as a database, authentication and secure data access for web applications.','BACKEND & DATA'],
    vercel: ['Vercel','Hosts and deploys websites and web applications, with a streamlined path from code changes to a live release.','CLOUD & DEPLOYMENT'],
    github: ['GitHub','Stores and versions project code, tracks changes and supports collaboration and controlled releases.','CODE & VERSION CONTROL'],
    apis: ['APIs & Integrations','Allow separate platforms to exchange information and trigger actions, so a custom tool can work with services a business already uses.','CONNECTED SYSTEMS'],
    ai: ['AI tools','Can support assistants, content processing and intelligent workflow steps when they solve a real business problem. The exact model or provider is selected per project.','AI & INTELLIGENCE']
  };
  const select = (tile) => {
    const key = tile.dataset.tech;
    const item = copy[key];
    if (!item) return;
    tiles.forEach((button, i) => {
      const active = button === tile;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
      if (active && index) index.textContent = String(i + 1).padStart(2, '0') + ' / ' + String(tiles.length).padStart(2, '0');
    });
    title.textContent = item[0];
    description.textContent = item[1];
    category.textContent = item[2];
  };
  tiles.forEach(tile => {
    tile.addEventListener('click', () => select(tile));
    tile.addEventListener('pointerenter', event => {
      if (event.pointerType === 'mouse') select(tile);
    });
    tile.addEventListener('focus', () => select(tile));
  });
});

/* Prefill the enquiry form when a visitor comes from a demo or workflow scan. */
(() => {
  const params = new URLSearchParams(location.search);
  const message = document.getElementById('message');
  const project = document.getElementById('project');
  if (!message || message.value.trim()) return;
  const nl = document.documentElement.lang === 'nl';
  const demo = params.get('demo');
  const scan = params.get('scan');
  const hours = params.get('hours');
  const saving = params.get('saving');
  const demoLabels = nl ? {
    quote:'offertecalculator', booking:'boekings- en planningssysteem',
    dashboard:'bedrijfsdashboard', crm:'CRM- en leadbeheersysteem',
    inventory:'voorraadbeheersysteem', workflow:'workflowautomatisering'
  } : {
    quote:'quote calculator', booking:'booking and scheduling system',
    dashboard:'business dashboard', crm:'CRM and lead management system',
    inventory:'inventory management system', workflow:'workflow automation'
  };
  const scanLabels = nl ? {
    quotes:['offerteproces en opvolging','Custom web application'],
    booking:['afspraken en planning','Custom web application'],
    admin:['administratie en gegevensoverdracht','AI & business automation'],
    customers:['klantcommunicatie','AI & business automation'],
    inventory:['voorraad en rapportages','Custom web application']
  } : {
    quotes:['quoting and follow-up','Custom web application'],
    booking:['bookings and scheduling','Custom web application'],
    admin:['admin and data handover','AI & business automation'],
    customers:['customer communication','AI & business automation'],
    inventory:['inventory and reporting','Custom web application']
  };
  if (demo && Object.prototype.hasOwnProperty.call(demoLabels,demo)) {
    message.value = nl
      ? 'Ik ben geïnteresseerd in een oplossing zoals de '+demoLabels[demo]+' uit de ToolForge Demo Lab. '
      : "I'm interested in a solution like the ToolForge Demo Lab "+demoLabels[demo]+'. ';
    if(project) project.value = nl ? 'Webapplicatie op maat' : 'Custom web application';
    return;
  }
  if (scan && Object.prototype.hasOwnProperty.call(scanLabels,scan)) {
    const [label,projectName] = scanLabels[scan];
    message.value = nl
      ? 'Ik heb de ToolForge-werkprocesscan gedaan. Ik wil graag onderzoeken hoe '+label+' slimmer kan. Mijn huidige tijdsbesteding is circa '+(hours||'?')+' uur per week; de scan schat '+(saving||'een nader te bepalen hoeveelheid')+' uur potentiële tijdwinst per week. '
      : 'I completed the ToolForge Workflow Scanner. I would like to explore how '+label+' could work smarter. My current workload is about '+(hours||'?')+' hours per week; the scan estimates '+(saving||'a range to be assessed')+' hours of potential weekly time savings. ';
    if(project) project.value = nl
      ? (projectName === 'Custom web application' ? 'Webapplicatie op maat' : 'AI & bedrijfsautomatisering')
      : projectName;
  }
})();
 
/* Interactive workflow scanner — answers stay in the browser unless the visitor chooses to contact ToolForge. */
(() => {
  const form = document.getElementById('workflowScanner');
  const result = document.getElementById('scannerResult');
  const toggle = document.querySelector('.scanner-toggle');
  if (!form || !result) return;
  const nl = document.documentElement.lang === 'nl';
  if (toggle) {
    toggle.addEventListener('click', () => {
      const opening = form.hidden;
      form.hidden = !opening;
      toggle.setAttribute('aria-expanded', String(opening));
      toggle.innerHTML = opening
        ? (nl ? 'Verberg de werkprocesscan <span aria-hidden="true">−</span>' : 'Hide the workflow scan <span aria-hidden="true">−</span>')
        : (nl ? 'Start de gratis werkprocesscan <span aria-hidden="true">＋</span>' : 'Start the free workflow scan <span aria-hidden="true">＋</span>');
      if (opening) form.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    });
  }
  const content = {
    quotes: {
      en: {title:'Quote flow & follow-up',description:'Your quoting process is a strong candidate for automation: capture the right details once, calculate consistently and keep every lead moving.',demo:'quote',tasks:['Guided quote intake with required job details and photos','Automatic pricing rules and ready-to-send estimates','Follow-up reminders when a quote has not received a reply'],first:'Map every step from the first customer message to an accepted quote.'},
      nl: {title:'Offerteproces & opvolging',description:'Je offerteproces is een sterke kandidaat voor automatisering: gegevens één keer vastleggen, consequent calculeren en iedere aanvraag actief opvolgen.',demo:'quote',tasks:['Slimme offerte-intake met verplichte gegevens en foto’s','Automatische prijsregels en direct verstuurbare prijsindicaties','Herinneringen wanneer een offerte nog geen reactie heeft gekregen'],first:'Breng iedere stap in kaart: van het eerste klantbericht tot een akkoord op de offerte.'}
    },
    booking: {
      en: {title:'Bookings & scheduling',description:'Scheduling can often be streamlined end to end, especially when availability, confirmations and reminders are handled in separate conversations.',demo:'booking',tasks:['Online availability and self-service booking requests','Automatic confirmations, reminders and calendar updates','Simple rescheduling and cancellation flows'],first:'List the services, availability rules and exceptions that currently need manual handling.'},
      nl: {title:'Afspraken & planning',description:'Planning kan vaak van begin tot eind slimmer, zeker wanneer beschikbaarheid, bevestigingen en herinneringen nu via losse gesprekken lopen.',demo:'booking',tasks:['Online beschikbaarheid en zelf afspraken laten aanvragen','Automatische bevestigingen, herinneringen en agenda-updates','Eenvoudig verzetten en annuleren zonder heen-en-weer berichten'],first:'Leg diensten, beschikbaarheidsregels en uitzonderingen vast die nu handmatig worden verwerkt.'}
    },
    admin: {
      en: {title:'Admin & data handover',description:'Repeated copying and checking between systems is exactly the kind of work that connected forms and workflows can reduce.',demo:'workflow',tasks:['One structured intake form instead of repeated data entry','Automatic syncing between spreadsheets, CRM and business tools','Generated documents, status updates and recurring reports'],first:'Find the three places where the same information is entered or checked more than once.'},
      nl: {title:'Administratie & gegevensoverdracht',description:'Gegevens steeds opnieuw overtypen en controleren is precies het soort werk dat gekoppelde formulieren en workflows kunnen verminderen.',demo:'workflow',tasks:['Eén slim intakeformulier in plaats van gegevens telkens overtypen','Automatische synchronisatie tussen spreadsheets, CRM en bedrijfstools','Automatisch aangemaakte documenten, statusupdates en rapportages'],first:'Zoek de drie plekken waar dezelfde informatie meer dan één keer wordt ingevoerd of gecontroleerd.'}
    },
    customers: {
      en: {title:'Customer communication',description:'Routine questions and status updates can be handled through a clearer customer journey, without losing the personal touch where it matters.',demo:'crm',tasks:['A central enquiry inbox with clear ownership and status','Automatic answers for routine questions and progress updates','Follow-up tasks and customer history in one lightweight CRM'],first:'Group the ten questions or updates customers ask most often.'},
      nl: {title:'Klantcommunicatie',description:'Terugkerende vragen en statusupdates kunnen via een duidelijkere klantreis worden afgehandeld, zonder het persoonlijke contact te verliezen waar dat belangrijk is.',demo:'crm',tasks:['Eén centrale aanvraagstroom met duidelijke status en eigenaar','Automatische antwoorden op standaardvragen en voortgangsupdates','Opvolgtaken en klantgeschiedenis in één overzichtelijk CRM'],first:'Verzamel de tien vragen of updates die klanten het vaakst stellen.'}
    },
    inventory: {
      en: {title:'Stock & reporting',description:'Stock checks and reporting become less reactive when key figures update automatically and exceptions are flagged early.',demo:'inventory',tasks:['A central stock overview with low-stock thresholds','Automatic alerts for changes, shortages and reorder points','Scheduled performance and stock reports'],first:'Identify the stock figures you check most often and where each number comes from.'},
      nl: {title:'Voorraad & rapportages',description:'Voorraadbeheer en rapportages worden minder reactief wanneer cijfers automatisch worden bijgewerkt en afwijkingen op tijd worden gesignaleerd.',demo:'inventory',tasks:['Eén centraal voorraadoverzicht met minimumvoorraden','Automatische meldingen bij wijzigingen, tekorten en bestelmomenten','Periodieke prestatie- en voorraadrapportages'],first:'Bepaal welke voorraadcijfers je het vaakst controleert en waar die gegevens vandaan komen.'}
    }
  };
  const methodCopy = nl ? {
    manual:'Je werkt grotendeels handmatig. Dat biedt vaak de meeste ruimte om herhaalstappen te schrappen, mits uitzonderingen goed worden afgevangen.',
    sheets:'Je werkt met spreadsheets en e-mail. De grootste kans zit waarschijnlijk in het koppelen van bestaande stappen en het voorkomen van dubbele invoer.',
    apps:'Je gebruikt losse apps. De winst zit vooral in betrouwbare koppelingen, automatische overdracht en één duidelijk overzicht.'
  } : {
    manual:'You handle much of this manually. That can leave substantial room to remove repeat steps, provided exceptions are handled properly.',
    sheets:'You rely on spreadsheets and email. The biggest opportunity is likely connecting existing steps and eliminating duplicate entry.',
    apps:'You use separate apps. The opportunity is mainly in reliable integrations, automatic handovers and one clear overview.'
  };
  const rates = {
    quotes:[.50,.72], booking:[.62,.82], admin:[.55,.78], customers:[.50,.74], inventory:[.48,.70]
  };
  const methodAdjustment = {manual:.04,sheets:0,apps:-.04};
  const fmt = n => new Intl.NumberFormat(nl?'nl-NL':'en-GB',{maximumFractionDigits:1}).format(n);
  const esc = value => String(value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const roundHalf = n => Math.round(n*2)/2;
  form.addEventListener('change', () => { result.hidden = true; });
  form.addEventListener('submit', event => {
    event.preventDefault();
    const data = new FormData(form);
    const pain = String(data.get('scannerPain') || '');
    const hours = Number(data.get('scannerHours') || 0);
    const method = String(data.get('scannerMethod') || '');
    if (!content[pain] || !hours || !method) return;
    const recommendation = content[pain][nl?'nl':'en'];
    const [baseLow,baseHigh] = rates[pain];
    const adjustment = methodAdjustment[method] || 0;
    const lowRate = Math.max(.35,Math.min(.82,baseLow+adjustment));
    const highRate = Math.max(lowRate,Math.min(.90,baseHigh+adjustment));
    const low = roundHalf(hours*lowRate);
    const high = Math.min(roundHalf(hours*highRate),roundHalf(hours*.90));
    const annualLow = Math.round(low*46);
    const annualHigh = Math.round(high*46);
    const demoUrl = (nl?'/nl/demos#':'/demos#') + ({quote:'quote-demo',booking:'booking-demo',workflow:'workflow-demo',crm:'crm-demo',inventory:'inventory-demo'}[recommendation.demo]);
    const contactUrl = (nl?'/nl/':'/') + '?scan='+encodeURIComponent(pain)+'&hours='+encodeURIComponent(String(hours))+'&saving='+encodeURIComponent(low+'-'+high)+'#contact';
    const title = nl?'JOUW AUTOMATISERINGSRAPPORT':'YOUR AUTOMATION OPPORTUNITY REPORT';
    const range = fmt(low)+'–'+fmt(high);
    const weeklyLabel = nl?'uur per week mogelijk terug te winnen':'hours per week potentially recoverable';
    const annualLabel = nl?'uur per jaar (op basis van 46 werkweken)':'hours per year (based on 46 working weeks)';
    const tasksTitle = nl?'Waar de winst kan zitten':'Where the opportunity may be';
    const planTitle = nl?'Eerste stap':'First step';
    const methodText = methodCopy[method];
    const caveat = nl
      ? 'Dit is een ambitieuze verkenningsinschatting, geen belofte of gegarandeerde besparing. De berekening gebruikt een indicatief automatiseringspercentage per proces en werkwijze. De uitkomst hangt af van uitzonderingen, software, datakwaliteit, implementatie en hoeveel werk daadwerkelijk automatiseerbaar is. Bij de keuze 25+ uur rekent de scan met 32 uur als rekenbasis.'
      : 'This is an ambitious screening estimate, not a promise or guaranteed saving. The calculation applies an indicative automation range to the process and working method selected. Actual results depend on exceptions, software, data quality, implementation and how much work is genuinely automatable. The 25+ hour option uses 32 hours as its calculation baseline.';
    const plan = nl
      ? ['Week 1 — Breng het huidige proces en de uitzonderingen in kaart.','Week 2 — Kies één terugkerende stap en bepaal welke gegevens nodig zijn.','Week 3 — Bouw en test een kleine workflow met echte praktijksituaties.','Week 4 — Meet de tijdwinst, verbeter uitzonderingen en breid pas daarna uit.']
      : ['Week 1 — Map the current process and its exceptions.','Week 2 — Pick one recurring step and define the data it needs.','Week 3 — Build and test a small workflow against real scenarios.','Week 4 — Measure the time saved, refine exceptions and only then expand.'];
    const reportHtml = `<!doctype html><html lang="${nl?'nl':'en'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)} — ToolForge</title><style>
      *{box-sizing:border-box}body{margin:0;padding:40px 18px;background:#eef3f8;color:#142235;font:15px/1.65 Arial,sans-serif}.report{max-width:820px;margin:auto;padding:42px;background:#fff;border:1px solid #dce5ef;border-radius:16px;box-shadow:0 12px 40px #172b4412}.brand{font-weight:800;letter-spacing:-1px;color:#10243a;font-size:23px}.brand span{color:#168acb}.kicker{margin-top:42px;color:#168acb;font:700 11px monospace;letter-spacing:1.6px}.report h1{font-size:34px;line-height:1.12;letter-spacing:-1.3px;margin:12px 0}.muted{color:#63758a}.metric{margin:28px 0;padding:25px;border-radius:12px;background:#0d2034;color:#fff}.metric strong{display:block;color:#78dcff;font-size:48px;line-height:1.1}.metric span{color:#c1d5e7}.metric small{display:block;margin-top:12px;color:#9eb4c9}.grid{display:grid;grid-template-columns:1fr 1fr;gap:14px}.panel{padding:20px;border:1px solid #dce5ef;border-radius:10px;margin:16px 0}.panel h2{font-size:17px;margin:0 0 10px}.panel ul,.panel ol{padding-left:20px;margin:8px 0}.panel li{margin:8px 0}.cta{display:inline-block;margin-top:18px;padding:12px 18px;border-radius:7px;background:#087fbe;color:white;text-decoration:none;font-weight:700}.foot{margin-top:30px;padding-top:18px;border-top:1px solid #dce5ef;color:#718096;font-size:12px}.print{position:fixed;right:18px;top:18px;border:0;border-radius:8px;background:#087fbe;color:#fff;padding:12px 16px;font-weight:700;cursor:pointer}@media(max-width:620px){.report{padding:25px 19px}.grid{grid-template-columns:1fr}.report h1{font-size:29px}.metric strong{font-size:39px}}@media print{body{padding:0;background:#fff}.report{border:0;box-shadow:none;padding:15mm;max-width:none}.print{display:none}.panel,.metric{break-inside:avoid}}
      </style></head><body><button class="print" onclick="window.print()">${nl?'Print / opslaan als PDF':'Print / save as PDF'}</button><main class="report"><div class="brand">Tool<span>Forge</span></div><div class="kicker">${esc(title)}</div><h1>${esc(recommendation.title)}</h1><p class="muted">${esc(recommendation.description)}</p><section class="metric"><strong>${esc(range)}</strong><span>${esc(weeklyLabel)}</span><small>${esc(fmt(annualLow)+'–'+fmt(annualHigh)+' '+annualLabel)}</small></section><div class="grid"><section class="panel"><h2>${esc(tasksTitle)}</h2><ul>${recommendation.tasks.map(t=>'<li>'+esc(t)+'</li>').join('')}</ul></section><section class="panel"><h2>${esc(planTitle)}</h2><p>${esc(recommendation.first)}</p><p>${esc(methodText)}</p></section></div><section class="panel"><h2>${nl?'Een praktisch 30-dagenplan':'A practical 30-day plan'}</h2><ol>${plan.map(t=>'<li>'+esc(t)+'</li>').join('')}</ol></section><p class="muted">${esc(caveat)}</p><a class="cta" href="${esc('https://toolforge.agency'+contactUrl)}">${nl?'Bespreek mijn proces met ToolForge':'Discuss my workflow with ToolForge'}</a><div class="foot">ToolForge · toolforge.agency<br>${nl?'Persoonlijk rapport op basis van jouw antwoorden.':'Personalised report based on your answers.'}</div></main></body></html>`;
    result.innerHTML = '';
    const kicker = document.createElement('div'); kicker.className='result-kicker'; kicker.textContent=title;
    const heading = document.createElement('h3'); heading.textContent=recommendation.title;
    const desc = document.createElement('p'); desc.textContent=recommendation.description+' '+methodText;
    const metric = document.createElement('div'); metric.className='result-metric';
    const number = document.createElement('strong'); number.textContent=range;
    const unit = document.createElement('span'); unit.textContent=weeklyLabel;
    metric.append(number,unit);
    const annual = document.createElement('p'); annual.textContent=fmt(annualLow)+'–'+fmt(annualHigh)+' '+annualLabel+'.';
    const tasks = document.createElement('div'); tasks.className='result-report-details';
    const taskHeading = document.createElement('h4'); taskHeading.textContent=tasksTitle;
    const list = document.createElement('ul'); recommendation.tasks.forEach(t=>{const li=document.createElement('li');li.textContent=t;list.append(li);});
    const planHeading = document.createElement('h4'); planHeading.textContent=nl?'Jouw eerste stap + 30-dagenplan':'Your first step + 30-day plan';
    const first = document.createElement('p'); first.textContent=recommendation.first;
    const planList=document.createElement('ol'); plan.forEach(t=>{const li=document.createElement('li');li.textContent=t;planList.append(li);});
    const note = document.createElement('p'); note.className='result-caveat'; note.textContent=caveat;
    const actions = document.createElement('div'); actions.className='result-actions';
    const contact = document.createElement('a'); contact.className='button button-primary'; contact.href=contactUrl; contact.textContent=nl?'Bespreek mijn proces ↗':'Discuss my workflow ↗';
    const demo = document.createElement('a'); demo.className='button button-secondary'; demo.href=demoUrl; demo.textContent=nl?'Bekijk passende demo':'Explore a matching demo';
    const download = document.createElement('button'); download.type='button'; download.className='button button-secondary'; download.textContent=nl?'Download mijn rapport':'Download my report';
    download.addEventListener('click',()=>{const blob=new Blob([reportHtml],{type:'text/html;charset=utf-8'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=nl?'toolforge-automatiseringsrapport.html':'toolforge-automation-report.html';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);});
    actions.append(contact,demo,download);
    tasks.append(taskHeading,list,planHeading,first,planList);
    result.append(kicker,heading,desc,metric,annual,tasks,note,actions);
    result.hidden=false;
    result.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'nearest'});
  });
})();