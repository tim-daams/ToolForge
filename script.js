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
  trackVercelEvent('Pricing Click', { package: packageName.split(' — ')[0] || 'unknown' });
  const message = document.getElementById('message');
  if (message) message.value = `I'm interested in the ${packageName} package. `;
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
    const banner = event.target.closest('a.giveaway-banner');
    if (banner) {
      trackEvent('banner_click');
      trackVercelEvent('Giveaway Banner Click', { placement: 'homepage_banner' });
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
  const cx=w/2,cy=h/2,R=Math.min(w,h)*.355;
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
      ? 'Ik heb de ToolForge-werkprocesscan gedaan. Ik wil graag onderzoeken hoe '+label+' slimmer kan. Mijn indicatie is '+(hours||'?')+' uur per week. '
      : 'I completed the ToolForge Workflow Scanner. I would like to explore how '+label+' could work smarter. My estimate is '+(hours||'?')+' hours per week. ';
    if(project) project.value = nl
      ? (projectName === 'Custom web application' ? 'Webapplicatie op maat' : 'AI & automatisering')
      : projectName;
  }
})();
 
/* Interactive workflow scanner — answers stay in the browser and are never submitted. */
(() => {
  const form = document.getElementById('workflowScanner');
  const result = document.getElementById('scannerResult');
  if (!form || !result) return;
  const nl = document.documentElement.lang === 'nl';
  const content = {
    quotes: {
      en: ['Quote flow & follow-up', 'A guided quote calculator can collect the right details up front, calculate a consistent estimate and prepare a structured enquiry.','quote'],
      nl: ['Offerteproces & opvolging', 'Een offertecalculator kan vooraf de juiste gegevens verzamelen, een consistente prijsindicatie berekenen en een complete aanvraag klaarzetten.','quote']
    },
    booking: {
      en: ['Bookings & scheduling', 'A booking flow can show services and availability, collect appointment requests and send consistent confirmations.','booking'],
      nl: ['Afspraken & planning', 'Een boekingsproces kan diensten en beschikbaarheid tonen, afspraken laten aanvragen en consistente bevestigingen versturen.','booking']
    },
    admin: {
      en: ['Admin & data handover', 'A connected workflow can move information between forms, spreadsheets and business tools, reducing repeated entry.','workflow'],
      nl: ['Administratie & gegevensoverdracht', 'Een gekoppelde workflow kan informatie tussen formulieren, spreadsheets en bedrijfstools verplaatsen en dubbel invoerwerk verminderen.','workflow']
    },
    customers: {
      en: ['Customer communication', 'A customer portal or automated message flow can handle routine updates and keep requests in one clear place.','crm'],
      nl: ['Klantcommunicatie', 'Een klantportaal of geautomatiseerde berichtenstroom kan terugkerende updates afhandelen en aanvragen overzichtelijk bij elkaar houden.','crm']
    },
    inventory: {
      en: ['Stock & reporting', 'A simple operations dashboard can bring stock levels and key figures together, with alerts for changes that need attention.','inventory'],
      nl: ['Voorraad & rapportages', 'Een operationeel dashboard kan voorraad en belangrijke cijfers samenbrengen, met meldingen bij wijzigingen die aandacht vragen.','inventory']
    }
  };
  form.addEventListener('change', () => { result.hidden = true; });
  form.addEventListener('submit', event => {
    event.preventDefault();
    const data = new FormData(form);
    const pain = String(data.get('scannerPain') || '');
    const hours = Number(data.get('scannerHours') || 0);
    const method = String(data.get('scannerMethod') || '');
    if (!content[pain] || !hours || !method) return;
    const recommendation = content[pain][nl ? 'nl' : 'en'];
    const estimate = Math.max(0.5, Math.round(hours * 0.3 * 2) / 2);
    const methodCopy = nl
      ? ({manual:'Omdat je veel handmatig werkt, is een kleine eerste automatisering waarschijnlijk de beste plek om te beginnen.',sheets:'Omdat je met spreadsheets en e-mail werkt, kan het koppelen van je bestaande stappen veel dubbel werk wegnemen.',apps:'Omdat je losse apps gebruikt, ligt een integratie tussen je bestaande systemen voor de hand.'})[method]
      : ({manual:'Because much of this is handled manually, a small first automation is likely the best place to start.',sheets:'Because you rely on spreadsheets and email, connecting the steps you already use may remove repeated work.',apps:'Because you use separate apps, connecting your existing systems is a sensible place to start.'})[method];
    const demoUrl = (nl ? '/nl/demos#' : '/demos#') + ({quote:'quote-demo',booking:'booking-demo',workflow:'workflow-demo',crm:'crm-demo',inventory:'inventory-demo'}[recommendation[2]]);
    const contactUrl = (nl ? '/nl/' : '/') + '?scan=' + encodeURIComponent(pain) + '&hours=' + encodeURIComponent(String(hours)) + '#contact';
    result.innerHTML = '';
    const kicker = document.createElement('div'); kicker.className='result-kicker'; kicker.textContent=nl?'JOUW EERSTE KANS':'YOUR FIRST OPPORTUNITY';
    const heading = document.createElement('h3'); heading.textContent=recommendation[0];
    const desc = document.createElement('p'); desc.textContent=recommendation[1]+' '+methodCopy;
    const metric = document.createElement('div'); metric.className='result-metric';
    const number = document.createElement('strong'); number.textContent='~'+new Intl.NumberFormat(nl?'nl-NL':'en-GB',{maximumFractionDigits:1}).format(estimate);
    const unit = document.createElement('span'); unit.textContent=nl?'uur per week om op te onderzoeken':'hours per week worth investigating';
    metric.append(number,unit);
    const note = document.createElement('p'); note.textContent=nl?'Dit is een grove verkenningsindicatie op basis van je antwoorden, geen gegarandeerde besparing. De werkelijke winst hangt af van je proces en de gekozen oplossing.':'This is a rough screening estimate based on your answers, not a guaranteed saving. Actual impact depends on your process and the solution selected.';
    const actions = document.createElement('div'); actions.className='result-actions';
    const contact = document.createElement('a'); contact.className='button button-primary'; contact.href=contactUrl; contact.textContent=nl?'Bespreek mijn proces ↗':'Discuss my workflow ↗';
    const demo = document.createElement('a'); demo.className='button button-secondary'; demo.href=demoUrl; demo.textContent=nl?'Bekijk passende demo':'Explore a matching demo';
    actions.append(contact,demo); result.append(kicker,heading,desc,metric,note,actions); result.hidden=false;
    result.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'nearest'});
    if (typeof trackVercelEvent === 'function') trackVercelEvent('Workflow Scanner Completed',{pain_point:pain,weekly_hours_band:hours,working_method:method});
  });
})();
