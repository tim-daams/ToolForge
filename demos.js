// ToolForge Demo Lab v2 — all interactions use local illustrative data.
const menuToggle=document.querySelector('.menu-toggle'),nav=document.querySelector('.nav-links');
menuToggle?.addEventListener('click',()=>{const open=nav.classList.toggle('open');menuToggle.setAttribute('aria-expanded',String(open));});
nav?.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{nav.classList.remove('open');menuToggle?.setAttribute('aria-expanded','false');}));
const ctx={language:document.documentElement.lang==='nl'?'nl':'en',device:/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)?'mobile':'desktop'};
function trackVercelEvent(name,data={}){if(typeof window.va==='function')window.va('event',{name,data:{...ctx,...data}});}
const started=new Set();function startDemo(id){if(started.has(id))return;started.add(id);trackVercelEvent('Demo Started',{demo:id});}
document.querySelectorAll('[data-demo-contact]').forEach(a=>a.addEventListener('click',()=>trackVercelEvent('Demo Contact Click',{demo:a.dataset.demoContact})));
const money=n=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:2}).format(n);
const qs=document.getElementById('quoteService'),qh=document.getElementById('quoteHours');
function updateQuote(){if(!qs||!qh)return;const h=Number(qh.value),rate=Number(qs.value),extra=[...document.querySelectorAll('.quote-extra:checked')].reduce((s,e)=>s+Number(e.value),0);document.getElementById('quoteHoursValue').textContent=h+(ctx.language==='nl'?' uur':' hours');document.getElementById('quoteTotal').textContent=money(h*rate+extra);document.getElementById('quoteBreakdown').textContent=h+' × '+money(rate)+(ctx.language==='nl'?'/uur · extra opties ':'/hr · extras ')+money(extra);}
qs?.addEventListener('change',()=>{startDemo('quote_builder');updateQuote();});qh?.addEventListener('input',()=>{startDemo('quote_builder');updateQuote();});document.querySelectorAll('.quote-extra').forEach(e=>e.addEventListener('change',()=>{startDemo('quote_builder');updateQuote();}));updateQuote();
const dateInput=document.getElementById('bookingDate'),serviceInput=document.getElementById('bookingService');let selectedTime='09:00';
if(dateInput){const today=new Date();today.setMinutes(today.getMinutes()-today.getTimezoneOffset());dateInput.min=today.toISOString().slice(0,10);dateInput.value=today.toISOString().slice(0,10);}
function updateBooking(){if(!serviceInput)return;const option=serviceInput.options[serviceInput.selectedIndex],name=option.text.split(' — ')[0],date=dateInput?.value;document.getElementById('bookingSummaryService').textContent=name;document.getElementById('bookingSummaryPrice').textContent=money(Number(serviceInput.value));const when=date?new Intl.DateTimeFormat(ctx.language==='nl'?'nl-NL':'en-GB',{day:'2-digit',month:'short',year:'numeric'}).format(new Date(date+'T12:00:00')):(ctx.language==='nl'?'Kies een datum':'Choose a date');document.getElementById('bookingSummaryWhen').textContent=when+' · '+selectedTime;}
serviceInput?.addEventListener('change',()=>{startDemo('booking_scheduler');updateBooking();});dateInput?.addEventListener('change',()=>{startDemo('booking_scheduler');updateBooking();});
document.querySelectorAll('.time-slot').forEach(b=>b.addEventListener('click',()=>{startDemo('booking_scheduler');document.querySelectorAll('.time-slot').forEach(x=>x.classList.remove('selected'));b.classList.add('selected');selectedTime=b.dataset.time;updateBooking();}));
document.getElementById('bookingForm')?.addEventListener('submit',e=>{e.preventDefault();startDemo('booking_scheduler');const f=document.getElementById('bookingFeedback');if(!dateInput.value){f.textContent=ctx.language==='nl'?'Kies eerst een datum.':'Please choose a date first.';return;}f.textContent=(ctx.language==='nl'?'Voorbeeldbevestiging klaar: ':'Preview ready: ')+document.getElementById('bookingSummaryService').textContent+' · '+document.getElementById('bookingSummaryWhen').textContent+'. '+(ctx.language==='nl'?'Er is niets geboekt.':'Nothing has been booked.');});updateBooking();
const periods={month:['$24,860','18','8.6%',[36,52,43,69,58,82,72,94],(ctx.language==='nl'?'Maandelijkse prestaties':'Monthly performance')],quarter:['$68,420','42','9.1%',[42,49,61,55,72,78,88,96],(ctx.language==='nl'?'Kwartaalprestaties':'Quarterly performance')],year:['$248,600','136','9.8%',[25,38,46,54,62,70,83,98],(ctx.language==='nl'?'Jaarlijkse prestaties':'Yearly performance')]};
function renderRevenueChart(values){const chart=document.getElementById('revenueChart');if(!chart)return;let svg=chart.querySelector('.chart-trend');if(!svg){svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('class','chart-trend');svg.setAttribute('viewBox','0 0 800 160');svg.setAttribute('preserveAspectRatio','none');svg.setAttribute('aria-hidden','true');const defs=document.createElementNS('http://www.w3.org/2000/svg','defs'),gradient=document.createElementNS('http://www.w3.org/2000/svg','linearGradient');gradient.setAttribute('id','trendFill');gradient.setAttribute('x1','0');gradient.setAttribute('x2','0');gradient.setAttribute('y1','0');gradient.setAttribute('y2','1');const a=document.createElementNS('http://www.w3.org/2000/svg','stop');a.setAttribute('offset','0%');a.setAttribute('stop-color','#45caff');a.setAttribute('stop-opacity','.25');const b=document.createElementNS('http://www.w3.org/2000/svg','stop');b.setAttribute('offset','100%');b.setAttribute('stop-color','#45caff');b.setAttribute('stop-opacity','0');gradient.append(a,b);defs.append(gradient);const area=document.createElementNS('http://www.w3.org/2000/svg','path');area.setAttribute('class','trend-area');const line=document.createElementNS('http://www.w3.org/2000/svg','polyline');line.setAttribute('class','trend-line');svg.append(defs,area,line);chart.append(svg);}const pts=values.map((v,i)=>[40+i*(720/(values.length-1)),145-v*1.25]);const coords=pts.map(p=>p.join(',')).join(' '),areaD='M '+pts[0][0]+' 160 L '+pts.map(p=>p.join(' ')).join(' L ')+' L '+pts[pts.length-1][0]+' 160 Z';svg.querySelector('.trend-area').setAttribute('d',areaD);svg.querySelector('.trend-line').setAttribute('points',coords);svg.querySelectorAll('.trend-point').forEach(n=>n.remove());pts.forEach(([x,y])=>{const dot=document.createElementNS('http://www.w3.org/2000/svg','circle');dot.setAttribute('class','trend-point');dot.setAttribute('cx',x);dot.setAttribute('cy',y);dot.setAttribute('r','4');svg.append(dot);});chart.querySelectorAll('i').forEach((bar,i)=>{bar.style.height=values[i]+'%';bar.style.setProperty('--bar-delay',(i*45)+'ms');});}
document.getElementById('dashboardPeriod')?.addEventListener('change',e=>{startDemo('business_dashboard');const d=periods[e.target.value];document.getElementById('metricRevenue').textContent=d[0];document.getElementById('metricProjects').textContent=d[1];document.getElementById('metricConversion').textContent=d[2];document.getElementById('chartPeriodLabel').textContent=d[4];renderRevenueChart(d[3]);});
renderRevenueChart(periods.month[3]);
function refreshCrm(){const stages=['New','Qualified','Proposal'];let total=0,value=0;stages.forEach(s=>{const col=document.querySelector('.crm-column[data-stage="'+s+'"]'),count=col?.querySelectorAll('.lead-card').length||0,target=document.getElementById('crmCount'+s);if(target)target.textContent=count;total+=count;col?.querySelectorAll('.lead-card b').forEach(b=>value+=Number(b.textContent.replace(/[^0-9.]/g,'')));});document.getElementById('crmLeadCount').textContent=total;document.getElementById('crmPipelineValue').textContent=money(value);}
function bindLead(select){select.addEventListener('change',()=>{startDemo('mini_crm');const card=select.closest('.lead-card'),stage=select.value;if(stage==='Won'){card.remove();}else document.querySelector('.crm-column[data-stage="'+stage+'"]')?.appendChild(card);document.getElementById('crmFeedback').textContent=(ctx.language==='nl'?'Verkooppijplijn lokaal bijgewerkt. Er worden geen echte klantgegevens opgeslagen.':'Pipeline updated locally. No real customer records are stored.');refreshCrm();});}
document.querySelectorAll('.lead-stage').forEach(bindLead);
document.getElementById('addLead')?.addEventListener('click',()=>{startDemo('mini_crm');const card=document.createElement('article');card.className='lead-card';card.innerHTML='<strong>'+(ctx.language==='nl'?'Nieuwe voorbeeldlead':'New sample lead')+'</strong><span>'+(ctx.language==='nl'?'Maatwerk bedrijfstool':'Custom business tool')+'</span><b>$1,200</b><select class="lead-stage" aria-label="'+(ctx.language==='nl'?'Fase nieuwe voorbeeldlead':'New sample lead stage')+'"><option selected>New</option><option>Qualified</option><option>Proposal</option><option>Won</option></select>';document.querySelector('.crm-column[data-stage="New"]').appendChild(card);bindLead(card.querySelector('select'));document.getElementById('crmFeedback').textContent=(ctx.language==='nl'?'Een fictieve lead toegevoegd aan de pijplijn.':'Added a fictional lead to the pipeline.');refreshCrm();});refreshCrm();
const inventory=document.getElementById('inventoryList');
function refreshInventory(){if(!inventory)return;let low=0,units=0;const rows=[...inventory.querySelectorAll('.inventory-row')];rows.forEach(r=>{const n=Number(r.dataset.stock),min=Number(r.dataset.min);units+=n;if(n<=min)low++;r.classList.toggle('is-low',n<=min);r.querySelector('.stock-count').textContent=n+(ctx.language==='nl'?' stuks':' units')+(n<=min?(ctx.language==='nl'?' · LAAG':' · LOW'):'');});document.getElementById('inventoryProducts').textContent=rows.length;document.getElementById('inventoryLow').textContent=low;document.getElementById('inventoryUnits').textContent=units;}
inventory?.addEventListener('click',e=>{const b=e.target.closest('[data-stock-change]');if(!b)return;startDemo('inventory_manager');const r=b.closest('.inventory-row');r.dataset.stock=Math.max(0,Number(r.dataset.stock)+Number(b.dataset.stockChange));refreshInventory();document.getElementById('inventoryFeedback').textContent=(ctx.language==='nl'?'Voorraad lokaal bijgewerkt voor ':'Stock updated locally for ')+r.dataset.name+'.';});
document.getElementById('inventorySearch')?.addEventListener('input',e=>{startDemo('inventory_manager');const q=e.target.value.toLowerCase();inventory.querySelectorAll('.inventory-row').forEach(r=>r.hidden=!r.dataset.name.toLowerCase().includes(q));});refreshInventory();
document.getElementById('runWorkflow')?.addEventListener('click',()=>{startDemo('workflow_builder');const actions=[['actionCrm',(ctx.language==='nl'?'CRM-kans aangemaakt':'CRM opportunity created')],['actionEmail',(ctx.language==='nl'?'Bevestigingsmail voorbereid':'Acknowledgement email prepared')],['actionMelden',(ctx.language==='nl'?'Teamnotificatie voorbereid':'Team notification prepared')]],lines=['<small>EXECUTION LOG</small>','<p class="log-ok">✓ Trigger received: New enquiry</p>'];actions.forEach(([id,label])=>lines.push(document.getElementById(id).checked?'<p class="log-ok">✓ '+label+'</p>':'<p>— '+label+' skipped</p>'));lines.push('<p class="log-ok">✓ Simulation complete. No external systems were contacted.</p>');document.getElementById('executionLog').innerHTML=lines.join('');const state=document.getElementById('workflowState');state.textContent='SIMULATED';state.style.color='#6fe0b0';});

// Subtle pointer depth on desktop; disabled for touch and reduced-motion users.
if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches && window.matchMedia('(hover: hover) and (pointer: fine)').matches){document.querySelectorAll('.app-window').forEach(card=>{card.addEventListener('pointermove',e=>{const r=card.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;card.style.transform='perspective(1200px) rotateX('+(-y*2.2)+'deg) rotateY('+(x*2.8)+'deg) translateY(-2px)';});card.addEventListener('pointerleave',()=>{card.style.transform='perspective(1200px) rotateX(0) rotateY(0) translateY(0)';});});}


// Demo Lab navigation and gentle section reveals.
const jumpLinks=[...document.querySelectorAll('.demo-jump-nav a')];
const demoSections=jumpLinks.map(a=>document.querySelector(a.getAttribute('href'))).filter(Boolean);
if('IntersectionObserver' in window && demoSections.length){
 const navObserver=new IntersectionObserver(entries=>{entries.forEach(entry=>{if(entry.isIntersecting){jumpLinks.forEach(a=>a.classList.toggle('is-current',a.getAttribute('href')==='#'+entry.target.id));}});},{rootMargin:'-25% 0px -60% 0px',threshold:0});
 demoSections.forEach(section=>navObserver.observe(section));
}
if('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches){
 document.documentElement.classList.add('demo-reveal-ready');
 const revealTargets=document.querySelectorAll('.demo-block,.micro-reel,.demo-card,.demo-cta-inner');
 const revealObserver=new IntersectionObserver((entries,observer)=>{entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('is-visible');observer.unobserve(entry.target);}});},{threshold:.08,rootMargin:'0px 0px -35px 0px'});
 revealTargets.forEach(el=>revealObserver.observe(el));
}


// Lightweight WebGL globe for the Demo Lab hero. Falls back to the static NASA image.
(()=>{
 const stage=document.querySelector('.mc-planet-stage');
 const canvas=stage?.querySelector('.mc-planet-canvas');
 if(!stage||!canvas||!window.WebGLRenderingContext)return;
 const gl=canvas.getContext('webgl',{alpha:true,antialias:true,powerPreference:'low-power'});
 if(!gl)return;
 const vertexSource=`
 attribute vec3 aPosition; attribute vec2 aUv;
 uniform float uAngle; varying vec2 vUv; varying vec3 vNormal;
 void main(){
   float c=cos(uAngle),s=sin(uAngle);
   vec3 p=vec3(aPosition.x*c+aPosition.z*s,aPosition.y,-aPosition.x*s+aPosition.z*c);
   vNormal=vec3(aPosition.x*c+aPosition.z*s,aPosition.y,-aPosition.x*s+aPosition.z*c);
   vUv=aUv;
   float w=3.0-p.z;
   gl_Position=vec4(p.x*1.88,p.y*1.88,p.z-3.0,w);
 }`;
 const fragmentSource=`
 precision mediump float; varying vec2 vUv; varying vec3 vNormal; uniform sampler2D uTexture;
 void main(){
   vec3 n=normalize(vNormal); vec3 light=normalize(vec3(-0.48,0.24,0.92));
   float diffuse=max(dot(n,light),0.0);
   float illumination=0.16+0.96*diffuse;
   vec3 tex=texture2D(uTexture,vUv).rgb;
   float limb=smoothstep(-0.18,0.22,n.z);
   vec3 color=tex*illumination;
   color*=mix(0.52,1.0,limb);
   color+=vec3(0.30,0.095,0.045)*pow(1.0-max(n.z,0.0),3.0)*0.20;
   gl_FragColor=vec4(color,1.0);
 }`;
 const shader=(type,source)=>{const sh=gl.createShader(type);gl.shaderSource(sh,source);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(sh));return sh};
 let program;
 try{
   program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vertexSource));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragmentSource));gl.linkProgram(program);
   if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program));
 }catch(e){return}
 const lat=56,lon=72,verts=[],uvs=[],indices=[];
 for(let y=0;y<=lat;y++){const v=y/lat,theta=v*Math.PI;for(let x=0;x<=lon;x++){const u=x/lon,phi=u*Math.PI*2;verts.push(Math.sin(theta)*Math.cos(phi),Math.cos(theta),Math.sin(theta)*Math.sin(phi));uvs.push(1-u,1-v);}}
 for(let y=0;y<lat;y++)for(let x=0;x<lon;x++){const a=y*(lon+1)+x,b=a+lon+1;indices.push(a,b,a+1,b,b+1,a+1);}
 const buffer=(data,target)=>{const b=gl.createBuffer();gl.bindBuffer(target,b);gl.bufferData(target,data,target===gl.ELEMENT_ARRAY_BUFFER?gl.STATIC_DRAW:gl.STATIC_DRAW);return b};
 gl.useProgram(program);
 const pos=buffer(new Float32Array(verts),gl.ARRAY_BUFFER);gl.bindBuffer(gl.ARRAY_BUFFER,pos);const pLoc=gl.getAttribLocation(program,'aPosition');gl.enableVertexAttribArray(pLoc);gl.vertexAttribPointer(pLoc,3,gl.FLOAT,false,0,0);
 const uv=buffer(new Float32Array(uvs),gl.ARRAY_BUFFER);gl.bindBuffer(gl.ARRAY_BUFFER,uv);const uvLoc=gl.getAttribLocation(program,'aUv');gl.enableVertexAttribArray(uvLoc);gl.vertexAttribPointer(uvLoc,2,gl.FLOAT,false,0,0);
 const ib=buffer(new Uint16Array(indices),gl.ELEMENT_ARRAY_BUFFER);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);
 const texture=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 gl.uniform1i(gl.getUniformLocation(program,'uTexture'),0);
 const image=new Image();image.crossOrigin='anonymous';image.src='https://www.solarsystemscope.com/textures/download/2k_mars.jpg';
 image.onload=()=>{try{gl.bindTexture(gl.TEXTURE_2D,texture);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);gl.generateMipmap(gl.TEXTURE_2D);stage.classList.add('mc-webgl-ready');start()}catch(e){}};
 let raf=0,last=0,angle=0,visible=true;
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 const angleLoc=gl.getUniformLocation(program,'uAngle');
 function resize(){const size=Math.max(1,Math.round(canvas.clientWidth*Math.min(window.devicePixelRatio||1,1.5)));if(canvas.width!==size||canvas.height!==size){canvas.width=size;canvas.height=size;}gl.viewport(0,0,canvas.width,canvas.height);}
 function draw(now){if(!visible)return;resize();if(last)angle+=(now-last)*0.000075;last=now;gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.useProgram(program);gl.uniform1f(angleLoc,angle);gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);if(!reduced)raf=requestAnimationFrame(draw);}
 function start(){if(raf)cancelAnimationFrame(raf);last=0;draw(performance.now());}
 if('IntersectionObserver'in window){new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible&&stage.classList.contains('mc-webgl-ready'))start();else if(raf){cancelAnimationFrame(raf);raf=0;}},{threshold:0.05}).observe(stage);}else start();
 window.addEventListener('resize',()=>{if(visible&&stage.classList.contains('mc-webgl-ready'))resize()},{passive:true});
})();
