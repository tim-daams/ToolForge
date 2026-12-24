// Six rockets, three orbits. Each one lands and lifts off once per lap.
(() => {
  const stage = document.querySelector('.globe-stage');
  if (!stage || stage.dataset.flights) return;
  stage.dataset.flights = 'on';
  const fx = document.getElementById('heroFx');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const orbits = [
    { rot: -26, rx: 232, ry: 74, dur: 30 },
    { rot: 20, rx: 206, ry: 112, dur: 38 },
    { rot: 64, rx: 168, ry: 128, dur: 46 }
  ];
  const names = ['QUOTE', 'FLOW', 'BOOK', 'APP', 'DATA', 'AI'];
  const surface = 188;

  const rocketSvg = `<svg viewBox="-40 -24 86 48" aria-hidden="true">
    <g class="hero-flame">
      <path class="flame-outer" d="M-18 -4C-40 -10 -62 0 -40 10C-34 5 -18 4 -18 4Z"/>
      <path class="flame-inner" d="M-16 -2C-32 -5 -48 0 -32 5C-28 2.4 -16 2 -16 2Z"/>
    </g>
    <path class="wing" d="M-4 -5L-16 -16 6 -8 12 -5Z M-4 5L-16 16 6 8 12 5Z"/>
    <path class="hull" d="M-18 0L-6 -7 12 -7.4C22 -6 32 0 32 0C32 0 22 6 12 7.4L-6 7Z"/>
    <path class="window" d="M14 -3.4C22 -1.8 26 0 26 0C26 0 22 1.8 14 3.4Z"/>
    <circle cx="-15" cy="0" r="2" fill="#fff6ea"/>
  </svg>`;

  const ships = names.map((label, i) => {
    const el = document.createElement('div');
    el.className = 'hero-craft';
    el.innerHTML = rocketSvg + `<span class="hero-craft-label">${label}</span>`;
    stage.appendChild(el);
    return {
      el,
      svg: el.querySelector('svg'),
      flame: el.querySelector('.hero-flame'),
      label: el.querySelector('.hero-craft-label'),
      orbit: orbits[Math.floor(i / 2)],
      t: [0.70, 0.08, 0.22, 0.40, 0.55, 0.90][i],
      phase: 'orbit',
      phaseT: 0,
      hold: null
    };
  });

  const puffs = [];
  const spawn = (x, y, lift) => {
    for (let n = 0; n < (lift ? 5 : 7); n++) {
      puffs.push({
        x, y,
        vx: (Math.random() - 0.5) * (lift ? 16 : 22),
        vy: -8 - Math.random() * (lift ? 18 : 28),
        r: 5 + Math.random() * 5,
        life: 1.8 + Math.random() * 0.7,
        age: 0,
        lift
      });
    }
  };

  const pos = (orbit, t) => {
    const a = Math.PI - t * Math.PI * 2;
    const x = orbit.rx * Math.cos(a);
    const y = orbit.ry * Math.sin(a);
    const r = orbit.rot * Math.PI / 180;
    return { x: 300 + x * Math.cos(r) - y * Math.sin(r), y: 300 + x * Math.sin(r) + y * Math.cos(r) };
  };

  const ease = v => v * v * (3 - 2 * v);
  const ang = (dx, dy) => Math.atan2(dy, dx);
  const lerpA = (a, b, v) => {
    let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
    return a + d * v;
  };

  let last = performance.now();
  const step = now => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const clock = now / 1000;
    ships.forEach(ship => {
      const orbit = ship.orbit;
      const prev = ship.t;
      if (ship.phase === 'orbit') ship.t = (ship.t + dt / orbit.dur) % 1;
      const orbitPoint = pos(orbit, ship.t);
      const ahead = pos(orbit, (ship.t + 0.012) % 1);
      const tangent = ang(ahead.x - orbitPoint.x, ahead.y - orbitPoint.y);
      const radial = ang(orbitPoint.x - 300, orbitPoint.y - 300);
      const onSurface = {
        x: 300 + Math.cos(radial) * surface,
        y: 300 + Math.sin(radial) * surface
      };

      if (ship.phase === 'orbit' && prev < 0.74 && ship.t >= 0.74 && ship.t < 0.9) {
        ship.phase = 'descend';
        ship.phaseT = 0;
        ship.hold = { ...orbitPoint, heading: tangent, landed: lerpA(tangent, radial, 0.22) };
      }

      let point = orbitPoint;
      let heading = tangent;
      let flame = 0.9 + Math.sin(clock * 14 + ship.t * 20) * 0.12;
      ship.phaseT += dt;

      if (ship.phase === 'descend') {
        const v = ease(Math.min(1, ship.phaseT / 2.8));
        point = { x: ship.hold.x + (onSurface.x - ship.hold.x) * v, y: ship.hold.y + (onSurface.y - ship.hold.y) * v };
        heading = lerpA(ship.hold.heading, ship.hold.landed, v);
        flame = 0.9 * (1 - v) + 0.06;
        if (v > 0.82 && !ship.hold.smoked) { ship.hold.smoked = true; spawn(point.x, point.y, false); }
        if (v >= 1) { ship.phase = 'landed'; ship.phaseT = 0; spawn(onSurface.x, onSurface.y, false); }
      } else if (ship.phase === 'landed') {
        point = onSurface;
        heading = ship.hold.landed;
        flame = 0.04;
        if (ship.phaseT > 1.7) { ship.phase = 'ignite'; ship.phaseT = 0; }
      } else if (ship.phase === 'ignite') {
        const v = Math.min(1, ship.phaseT / 1.6);
        point = onSurface;
        heading = ship.hold.landed;
        flame = 0.12 + v * 1.65 + Math.sin(clock * 18) * 0.08;
        if (ship.phaseT < 1.1 && Math.random() < 0.18) spawn(onSurface.x, onSurface.y, true);
        if (v >= 1) { ship.phase = 'ascend'; ship.phaseT = 0; ship.hold.pad = { ...onSurface }; }
      } else if (ship.phase === 'ascend') {
        const v = ease(Math.min(1, ship.phaseT / 2.8));
        const dest = pos(orbit, ship.t);
        point = { x: ship.hold.pad.x + (dest.x - ship.hold.pad.x) * v, y: ship.hold.pad.y + (dest.y - ship.hold.pad.y) * v };
        heading = lerpA(ship.hold.landed, tangent, v);
        flame = 1.7 - v * 0.75;
        if (ship.phaseT < 1.4 && Math.random() < 0.22) spawn(point.x, point.y, true);
        if (v >= 1) ship.phase = 'orbit';
      }

      const front = ship.phase !== 'orbit' || ship.t >= 0.5;
      const k = stage.clientWidth / 600;
      ship.el.classList.toggle('is-front', front);
      ship.el.style.transform = `translate(${point.x * k}px, ${point.y * k}px)`;
      ship.svg.style.transform = `rotate(${heading}rad) scale(.84)`;
      ship.flame.style.transform = `translate(-16px,0) scale(${Math.max(0.05, flame)}, ${0.65 + Math.min(flame, 1.8) * 0.45}) translate(16px,0)`;
      ship.label.style.transform = `translate(${Math.cos(heading) * -36}px, ${Math.sin(heading) * -36 + 14}px)`;
      ship.label.style.opacity = ship.phase === 'orbit' && front ? '1' : '0';
    });

    for (let i = puffs.length - 1; i >= 0; i--) {
      const p = puffs[i];
      p.age += dt;
      if (p.age > p.life) puffs.splice(i, 1);
      else { p.x += p.vx * dt; p.y += p.vy * dt; p.r += dt * 10; p.vy -= dt * 6; }
    }
    fx.replaceChildren();
    const ns = 'http://www.w3.org/2000/svg';
    puffs.forEach(p => {
      const c = document.createElementNS(ns, 'ellipse');
      const fade = 1 - p.age / p.life;
      c.setAttribute('cx', p.x.toFixed(1));
      c.setAttribute('cy', p.y.toFixed(1));
      c.setAttribute('rx', (p.r * 1.5).toFixed(1));
      c.setAttribute('ry', (p.r).toFixed(1));
      c.setAttribute('fill', p.lift ? `rgba(255,196,140,${(fade * 0.8).toFixed(2)})` : `rgba(186,150,128,${(fade * 0.72).toFixed(2)})`);
      fx.appendChild(c);
    });
    if (!reduced) requestAnimationFrame(step);
  };

  if (reduced) {
    ships.forEach(ship => {
      const p = pos(ship.orbit, ship.t);
      const k = stage.clientWidth / 600;
      ship.el.style.transform = `translate(${p.x * k}px, ${p.y * k}px)`;
      ship.svg.style.transform = 'rotate(0rad) scale(.84)';
    });
    return;
  }
  requestAnimationFrame(step);
})();
