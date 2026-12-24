/* ToolForge hero: six rockets in independent 3D orbital planes. No launch or landing loops. */
(() => {
  const stage = document.querySelector('.globe-stage');
  if (!stage || stage.dataset.orbitScene) return;
  stage.dataset.orbitScene = 'ready';

  const canvas = stage.querySelector('.globe-canvas');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = window.matchMedia('(max-width: 650px)');
  const ns = 'http://www.w3.org/2000/svg';
  const tracksBack = document.createElementNS(ns, 'svg');
  const tracksFront = document.createElementNS(ns, 'svg');
  [tracksBack, tracksFront].forEach(svg => {
    svg.setAttribute('viewBox', '0 0 600 600');
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.setAttribute('aria-hidden', 'true');
    svg.classList.add('hero-orbit-tracks');
  });
  tracksBack.classList.add('hero-orbit-tracks-back');
  tracksFront.classList.add('hero-orbit-tracks-front');
  stage.insertBefore(tracksBack, canvas);
  canvas.insertAdjacentElement('afterend', tracksFront);

  const orbitSpecs = [
    { label:'QUOTES',      radius:1.34, inclination:24, node:-58, speed: .19, start:.18, hue:0 },
    { label:'BOOKINGS',    radius:1.43, inclination:48, node:-8,  speed:-.155,start:1.34,hue:1 },
    { label:'WEB APPS',    radius:1.51, inclination:67, node:39,  speed: .125,start:2.55,hue:2 },
    { label:'AUTOMATION',  radius:1.39, inclination:78, node:91,  speed:-.17, start:3.72,hue:3 },
    { label:'DATA',        radius:1.56, inclination:39, node:143, speed: .205,start:4.81,hue:4 },
    { label:'AI SYSTEMS',  radius:1.47, inclination:57, node:197, speed:-.135,start:5.66,hue:5 }
  ];
  const palette = ['#f0a078','#e9bd87','#f08b62','#d9a77d','#ffc08e','#d78c70'];
  const craftMarkup = (i) => `
    <svg viewBox="0 0 76 32" role="presentation" focusable="false">
      <defs>
        <linearGradient id="rocket-hull-${i}" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stop-color="#fff0d9"/><stop offset=".48" stop-color="${palette[i]}"/><stop offset="1" stop-color="#743d32"/>
        </linearGradient>
      </defs>
      <path class="rocket-exhaust" d="M9 13 C-2 8 -8 12 -13 16 C-6 18 0 20 10 18Z"/>
      <path class="rocket-exhaust-core" d="M10 14 C2 12 -2 15 -7 16 C0 18 5 18 10 17Z"/>
      <path class="rocket-fin" d="M22 12 L13 3 L34 9 L38 13Z M22 20 L13 29 L34 23 L38 19Z"/>
      <path class="rocket-body" d="M17 16 C25 6 45 5 63 16 C45 27 25 26 17 16Z"/>
      <path class="rocket-nose" d="M55 11 Q70 16 55 21 Q61 16 55 11Z"/>
      <path class="rocket-window" d="M42 12.5 Q49 16 42 19.5 Q38 16 42 12.5Z"/>
      <path class="rocket-panel" d="M25 12 L31 16 L25 20" />
    </svg>`;
  const crafts = orbitSpecs.map((spec, i) => {
    const el = document.createElement('div');
    el.className = 'hero-orbit-rocket';
    el.innerHTML = craftMarkup(i) + `<span class="hero-orbit-label">${spec.label}</span>`;
    stage.appendChild(el);
    return { spec, el, svg:el.querySelector('svg'), theta:spec.start, hue:palette[i] };
  });

  const rad = n => n * Math.PI / 180;
  const radius = 195;
  const point3D = (spec, theta, scale) => {
    const inc = rad(spec.inclination), node = rad(spec.node);
    const r = radius * spec.radius * scale;
    const c = Math.cos(theta), s = Math.sin(theta);
    const x0 = r * c, y0 = r * s * Math.cos(inc), z0 = r * s * Math.sin(inc);
    return {
      x: x0 * Math.cos(node) - y0 * Math.sin(node),
      y: x0 * Math.sin(node) + y0 * Math.cos(node),
      z: z0
    };
  };
  const project = p => {
    const focal = 3.5 * 600;
    const perspective = focal / (focal - p.z);
    return { x:300 + p.x * perspective, y:300 + p.y * perspective, z:p.z };
  };
  const segmentPath = (spec, front) => {
    let d='', drawing=false;
    const samples=220;
    for(let i=0;i<=samples;i++){
      const p=project(point3D(spec, i/samples*Math.PI*2, 1));
      const isFront=p.z>=0;
      if(isFront!==front){drawing=false;continue;}
      d += (drawing?'L':'M') + p.x.toFixed(2)+' '+p.y.toFixed(2)+' ';
      drawing=true;
    }
    return d;
  };
  orbitSpecs.forEach((spec,i)=>{
    const back=document.createElementNS(ns,'path');
    back.setAttribute('d',segmentPath(spec,false));
    back.setAttribute('class','hero-orbit-track');
    back.style.setProperty('--orbit-colour',palette[i]);
    tracksBack.appendChild(back);
    const front=document.createElementNS(ns,'path');
    front.setAttribute('d',segmentPath(spec,true));
    front.setAttribute('class','hero-orbit-track');
    front.style.setProperty('--orbit-colour',palette[i]);
    tracksFront.appendChild(front);
  });

  let width=0,height=0,frame=0,last=0,visible=false;
  const resize=()=>{
    const r=stage.getBoundingClientRect();
    width=r.width;height=r.height;
    tracksBack.setAttribute('viewBox',`0 0 ${width} ${height}`);
    tracksFront.setAttribute('viewBox',`0 0 ${width} ${height}`);
  };
  const observer=new ResizeObserver(resize);
  observer.observe(stage);resize();

  const render = now => {
    if(!visible || document.hidden) return;
    if(now-last<30){frame=requestAnimationFrame(render);return;}
    const dt=Math.min(.05,last?(now-last)/1000:0);
    last=now;
    const scale=Math.min(width,height)/600;
    const cx=width/2,cy=height/2;
    crafts.forEach(({spec,el,svg},i)=>{
      if(!reducedMotion.matches) spec._theta=(spec._theta ?? spec.start)+spec.speed*dt;
      const theta=spec._theta ?? spec.start;
      const p=point3D(spec,theta,1),q=point3D(spec,theta+.008,1);
      const a=project(p),b=project(q);
      const x=cx+(a.x-300)*scale,y=cy+(a.y-300)*scale;
      const tx=cx+(b.x-300)*scale,ty=cy+(b.y-300)*scale;
      const angle=Math.atan2(ty-y,tx-x);
      el.style.transform=`translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) translate(-50%,-50%)`;
      svg.style.transform=`rotate(${angle}rad)`;
      el.classList.toggle('is-front',p.z>=0);
      el.classList.toggle('is-back',p.z<0);
      const inFrontOfSurface = p.z > Math.sqrt(Math.max(0,radius*radius-p.x*p.x-p.y*p.y));
      el.classList.toggle('is-near-surface',inFrontOfSurface);
      el.style.setProperty('--rocket-glow',spec.hue);
    });
    frame=requestAnimationFrame(render);
  };
  const start=()=>{
    if(!visible||document.hidden||frame)return;
    last=0;
    if(reducedMotion.matches){render(performance.now());return;}
    frame=requestAnimationFrame(render);
  };
  const stop=()=>{if(frame)cancelAnimationFrame(frame);frame=0;last=0;};
  const visibility=new IntersectionObserver(entries=>{
    visible=entries[0].isIntersecting;
    if(visible)start();else stop();
  },{threshold:.02});
  visibility.observe(stage);
  document.addEventListener('visibilitychange',()=>document.hidden?stop():start());
  reducedMotion.addEventListener?.('change',()=>{stop();if(visible)start();});
  if(reducedMotion.matches){visible=true;start();}
})();