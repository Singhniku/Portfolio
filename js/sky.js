/* The air: petals on the wind, and a sky where everything can be pressed.

   One canvas draws all the small floating things (petals, hearts, stars, bows and
   the blossoms that open wherever an empty bit of page is pressed). The clouds,
   the sun, the branch and the butterflies are ordinary elements that answer in
   their own way. It is all decoration: nothing here is needed to read the page,
   and none of it runs when reduced motion has been asked for. */

const TAU = Math.PI * 2;
const PINKS = ['#f0c4bb', '#f6d9d0', '#fbe9e2', '#ffffff', '#e6aaa4'];
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (list) => list[Math.floor(Math.random() * list.length)];

/* ---------------- the shapes, drawn once each ---------------- */

const DRAW = {
  petal(c) { c.beginPath(); c.moveTo(0, 0.46); c.bezierCurveTo(-0.5, 0.2, -0.36, -0.42, -0.1, -0.44); c.lineTo(0, -0.34); c.lineTo(0.1, -0.44); c.bezierCurveTo(0.36, -0.42, 0.5, 0.2, 0, 0.46); c.fill(); },
  heart(c) { c.beginPath(); c.moveTo(0, 0.42); c.bezierCurveTo(-0.72, -0.06, -0.4, -0.52, 0, -0.18); c.bezierCurveTo(0.4, -0.52, 0.72, -0.06, 0, 0.42); c.fill(); },
  star(c) { c.beginPath(); for (let i = 0; i < 8; i += 1) { const r = i % 2 ? 0.13 : 0.48; c.lineTo(Math.cos((i / 8) * TAU) * r, Math.sin((i / 8) * TAU) * r); } c.closePath(); c.fill(); },
  bow(c) { for (const s of [-1, 1]) { c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(0.16 * s, -0.4, 0.5 * s, -0.4, 0.46 * s, 0); c.bezierCurveTo(0.5 * s, 0.34, 0.16 * s, 0.26, 0, 0); c.fill(); c.beginPath(); c.moveTo(0, 0); c.lineTo(0.26 * s, 0.46); c.lineTo(0.1 * s, 0.42); c.fill(); } c.beginPath(); c.arc(0, 0, 0.1, 0, TAU); c.fillStyle = '#dc9584'; c.fill(); },
  bloom(c, colour) {
    for (let i = 0; i < 5; i += 1) { c.save(); c.rotate((i / 5) * TAU); c.translate(0, -0.25); c.scale(0.62, 0.56); c.rotate(Math.PI); c.fillStyle = colour; DRAW.petal(c); c.restore(); }
    c.fillStyle = '#e6aaa4'; c.beginPath(); c.arc(0, 0, 0.075, 0, TAU); c.fill();
    c.strokeStyle = '#e6aaa4'; c.lineWidth = 0.018; for (let i = 0; i < 5; i += 1) { const a = (i / 5) * TAU + 0.6; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * 0.19, Math.sin(a) * 0.19); c.stroke(); }
  },
};
const sprites = new Map();
function sprite(shape, colour) {
  const key = shape + colour;
  if (!sprites.has(key)) {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 96;
    const c = cv.getContext('2d');
    c.translate(48, 48);
    c.scale(88, 88);
    c.fillStyle = colour;
    DRAW[shape](c, colour);
    sprites.set(key, cv);
  }
  return sprites.get(key);
}

/* ---------------- the canvas they fly in ---------------- */

export function createSky({ gsap, still, getHer = () => null, onCatch = () => {} }) {
  if (still) return { burst() {}, rain() {} };

  const canvas = document.getElementById('fx');
  const c = canvas.getContext('2d');
  let W = 0;
  let H = 0;
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  const bits = [];
  const wind = { x: -999, y: -999, vx: 0, vy: 0 };

  /* After dark the petals turn into fireflies. */
  const glow = document.createElement('canvas');
  glow.width = glow.height = 64;
  {
    const g = glow.getContext('2d');
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'rgba(255,248,214,1)'); r.addColorStop(0.16, 'rgba(255,232,160,.95)'); r.addColorStop(0.42, 'rgba(255,206,120,.26)'); r.addColorStop(1, 'rgba(255,196,110,0)');
    g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  }
  let dark = document.documentElement.dataset.theme === 'dark';
  addEventListener('themechange', (e) => {
    if (dark === e.detail.dark) return;
    dark = e.detail.dark;
    for (const b of bits) if (b.ambient) Object.assign(b, petal(true), { x: b.x, y: b.y });
  });
  function petal(anywhere) {
    if (dark) return { k: glow, fly: true, x: rand(-10, W + 10), y: anywhere ? rand(H * 0.12, H) : H + 20, vx: 0, vy: 0, drift: 0, rot: 0, vr: 0, size: rand(12, 26), seed: rand(0, 9), ambient: true };
    return { fly: false, k: sprite('petal', pick(['#f6d9d0', '#fbe9e2', '#fbe8e1', '#ffffff'])), x: rand(-40, W + 60), y: anywhere ? rand(-20, H) : -24, vx: 0, vy: rand(20, 44), drift: rand(-16, 6), rot: rand(0, TAU), vr: rand(-1, 1), size: rand(10, 20), seed: rand(0, 9), ambient: true };
  }
  function resize() {
    W = innerWidth; H = innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    const want = Math.round(Math.max(8, Math.min(18, W / 85)));
    const have = bits.filter((b) => b.ambient);
    for (let i = have.length; i < want; i += 1) bits.push(petal(true));
    for (const b of have.slice(want)) bits.splice(bits.indexOf(b), 1);
  }
  resize();
  addEventListener('resize', resize);

  /* A handful of small things thrown out from one point. */
  function burst(x, y, n = 14, shapes = ['heart', 'star', 'petal']) {
    for (let i = 0; i < n; i += 1) {
      const a = (i / n) * TAU + rand(-0.3, 0.3);
      const v = rand(110, 260);
      bits.push({ k: sprite(pick(shapes), pick(PINKS)), x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90, g: 420, rot: rand(0, TAU), vr: rand(-5, 5), size: rand(12, 24), life: rand(0.8, 1.3), age: 0 });
    }
  }
  /* Something falling gently out of a wide thing, like hearts out of a cloud. */
  function rain(box, n = 12, shapes = ['heart']) {
    for (let i = 0; i < n; i += 1) bits.push({ k: sprite(pick(shapes), pick(PINKS)), x: rand(box.left + box.width * 0.15, box.right - box.width * 0.15), y: box.top + box.height * rand(0.55, 0.9), vx: rand(-14, 14), vy: rand(20, 70), g: 120, rot: rand(-0.4, 0.4), vr: rand(-0.8, 0.8), size: rand(12, 22), life: rand(1.6, 2.6), age: -i * 0.05 });
  }
  function bloom(x, y) {
    if (bits.filter((b) => b.bloom).length > 26) bits.splice(bits.findIndex((b) => b.bloom), 1);
    bits.push({ k: sprite('bloom', pick(['#f0c4bb', '#f7dfa6', '#fbe8e1'])), x, y, vx: 0, vy: 0, rot: rand(0, TAU), vr: 0.12, size: rand(46, 74), life: 7, age: 0, bloom: true });
    burst(x, y, 5, ['petal']);
  }

  let lastY = scrollY;
  let last = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    const slid = scrollY - lastY;
    lastY = scrollY;
    wind.vx *= 0.9; wind.vy *= 0.9;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, W, H);
    for (let i = bits.length - 1; i >= 0; i -= 1) {
      const b = bits[i];
      if (b.ambient) {
        const d = Math.hypot(b.x - wind.x, b.y - wind.y);
        if (d < 130) { b.vx += wind.vx * 0.05 * (1 - d / 130); b.vy += wind.vy * 0.03 * (1 - d / 130); }
        b.vx += (b.drift + Math.sin(now / (b.fly ? 1700 : 900) + b.seed) * 22 - b.vx) * dt * 1.4;
        b.vy += ((b.fly ? Math.cos(now / 1300 + b.seed * 3) * 20 - 3 : 32) - b.vy) * dt * 0.8;
        b.y -= slid * 0.28;                    // the page moves past them a little
        if (b.y > H + 30) Object.assign(b, petal(false));
        if (b.y < -60) b.y = H + 20;
        if (b.x < -50) b.x = W + 30;
        if (b.x > W + 60) b.x = -30;
      } else {
        b.age += dt;
        if (b.age < 0) continue;
        if (b.age > b.life) { bits.splice(i, 1); continue; }
        b.vy += (b.g || 0) * dt;
        if (b.bloom) b.y -= slid;
      }
      b.x += b.vx * dt; b.y += b.vy * dt; b.rot += b.vr * dt;
      let s = b.size;
      let a = 1;
      if (b.bloom) {
        const t = Math.min(1, b.age / 0.7);
        s *= 1 - (1 - t) ** 3 * Math.cos(t * 7);          // opens with a little spring
        a = Math.min(1, (b.life - b.age) / 0.9);
      } else if (b.fly) a = 0.35 + 0.65 * Math.max(0, Math.sin(now / 760 + b.seed * 5));
      else if (!b.ambient) { a = Math.min(1, (b.life - b.age) / 0.45); s *= 0.7 + 0.3 * a; }
      c.save();
      c.globalAlpha = Math.max(0, a);
      c.translate(b.x, b.y);
      c.rotate(b.rot);
      if (b.ambient && !b.fly) c.scale(0.55 + 0.45 * Math.abs(Math.sin(now / 1300 + b.seed)), 1);     // turning over as it falls
      c.drawImage(b.k, -s / 2, -s / 2, s, s);
      c.restore();
    }
  }
  requestAnimationFrame(frame);

  /* The cursor leaves sparkles when it moves with purpose, and stirs the petals. */
  let trail = { x: 0, y: 0 };
  addEventListener('pointermove', (e) => {
    wind.vx = e.movementX * 9; wind.vy = e.movementY * 9; wind.x = e.clientX; wind.y = e.clientY;
    if (e.pointerType !== 'mouse' || Math.hypot(e.clientX - trail.x, e.clientY - trail.y) < 34) return;
    trail = { x: e.clientX, y: e.clientY };
    bits.push({ k: sprite(Math.random() < 0.25 ? 'heart' : 'star', pick(['#f6d9d0', '#ffffff', '#f0c4bb'])), x: e.clientX + rand(-6, 6), y: e.clientY + rand(2, 14), vx: rand(-12, 12), vy: rand(8, 30), rot: rand(0, 1), vr: rand(-2, 2), size: rand(9, 16), life: 0.75, age: 0 });
  }, { passive: true });

  /* ---------------- the sky itself ---------------- */

  const middle = (el) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, r }; };

  for (const cloud of document.querySelectorAll('.sky__cloud')) {
    cloud.addEventListener('click', () => {
      rain(cloud.getBoundingClientRect());
      cloud.style.setProperty('--face', 1);
      gsap.timeline({ onComplete: () => cloud.style.removeProperty('--face') })
        .to(cloud, { scaleX: 1.16, scaleY: 0.78, duration: 0.12, transformOrigin: '50% 100%' })
        .to(cloud, { scaleX: 1, scaleY: 1, duration: 1.3, ease: 'elastic.out(1.1, 0.35)' });
    });
  }

  const sun = document.getElementById('sun');
  sun.addEventListener('click', () => {
    const m = middle(sun);
    burst(m.x, m.y, 18, ['star', 'star', 'heart']);
    gsap.fromTo(sun.querySelector('.sun-rays'), { rotate: 0 }, { rotate: 180, duration: 1.4, ease: 'back.out(1.6)', transformOrigin: '50% 50%' });
    gsap.fromTo(sun.querySelector('svg'), { scale: 0.86 }, { scale: 1, duration: 1.1, ease: 'elastic.out(1.2, 0.4)' });
  });

  /* A branch in the corner. Blossoms are placed along it; press it and it lets go. */
  const branch = document.getElementById('branch');
  const spots = [[322, 26, 15], [300, 58, 19], [276, 36, 13], [262, 78, 21], [236, 60, 15], [226, 96, 18], [204, 78, 12], [186, 112, 20], [160, 96, 13], [146, 126, 17], [120, 118, 12], [104, 142, 16], [78, 136, 11], [60, 156, 14], [286, 104, 14], [270, 132, 17], [252, 152, 12], [330, 88, 17], [344, 124, 13], [205, 140, 12]];
  branch.innerHTML = `<svg viewBox="0 0 380 190"><g fill="none" stroke="#b39c86" stroke-linecap="round"><path stroke-width="9" d="M384 22C330 40 300 66 246 84"/><path stroke-width="6" d="M250 82C200 104 150 112 58 156"/><path stroke-width="4.5" d="M312 52c-16 34-30 66-62 100M352 32c2 34 0 62-10 92M196 104c10 14 10 24 8 36"/></g>${spots.map(([x, y, r], i) => `<g class="blossom" style="--d:${(i % 5) * 0.4}s" transform="translate(${x} ${y})"><g>${[0, 72, 144, 216, 288].map((a) => `<path transform="rotate(${a + i * 17})" d="M0 0C${-r * 0.75} ${-r * 0.4} ${-r * 0.55} ${-r * 1.15} ${-r * 0.12} ${-r}L0 ${-r * 0.84}L${r * 0.12} ${-r}C${r * 0.55} ${-r * 1.15} ${r * 0.75} ${-r * 0.4} 0 0z" fill="${['#fbe9e2', '#fdf3ec', '#fbe8e1', '#fff'][i % 4]}" stroke="#cfc7e0" stroke-width="1"/>`).join('')}<circle r="${r * 0.2}" fill="#e6aaa4"/></g></g>`).join('')}</svg>`;
  branch.addEventListener('click', () => {
    rain(branch.getBoundingClientRect(), 22, ['petal', 'petal', 'bloom']);
    gsap.fromTo(branch.firstElementChild, { rotate: -5 }, { rotate: 0, duration: 1.8, ease: 'elastic.out(1.3, 0.25)', transformOrigin: '100% 10%' });
  });

  /* Butterflies wander, dodge a hand that comes at them, and settle on her once caught. */
  const flies = Array.from({ length: innerWidth < 700 ? 2 : 3 }, (_, i) => {
    const el = document.createElement('div');
    el.className = 'fly';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<svg viewBox="0 0 60 50"><g class="fly__l"><path d="M30 26C22 4 4 2 3 14s12 16 27 14z" fill="#f6d9d0" stroke="#dc9584" stroke-width="2"/><path d="M30 28C18 30 8 36 12 44s16 0 18-14z" fill="#fbe9e2" stroke="#dc9584" stroke-width="2"/></g><g class="fly__r"><path d="M30 26C38 4 56 2 57 14s-12 16-27 14z" fill="#f6d9d0" stroke="#dc9584" stroke-width="2"/><path d="M30 28c12 2 22 8 18 16s-16 0-18-14z" fill="#fbe9e2" stroke="#dc9584" stroke-width="2"/></g><path d="M30 17v20M30 17c-1-4-3-6-6-7M30 17c1-4 3-6 6-7" fill="none" stroke="#8a6a55" stroke-width="2.4" stroke-linecap="round"/></svg>';
    document.body.append(el);
    const f = { el, x: rand(0.2, 0.9) * innerWidth, y: rand(0.15, 0.5) * innerHeight, tx: 0, ty: 0, vx: 0, vy: 0, hurry: 0, rest: 0, next: 0, i };
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (f.rest > 0) return;
      burst(f.x, f.y, 16, ['heart', 'star']);
      f.rest = 6;
      onCatch();
    });
    return f;
  });
  const roam = (f) => { f.tx = rand(0.08, 0.92) * W; f.ty = rand(0.1, 0.62) * H; f.next = rand(2.5, 6); };
  flies.forEach(roam);
  gsap.ticker.add((time, ms) => {
    const dt = Math.min(0.05, ms / 1000);
    for (const f of flies) {
      const b = f.rest > 0 ? getHer() : null;
      if (f.rest > 0) { f.rest -= dt; if (b) { f.tx = b.x + (f.i - 1) * 26; f.ty = b.top + 4; } if (f.rest <= 0) roam(f); }
      else {
        f.next -= dt;
        if (f.next < 0) roam(f);
        const d = Math.hypot(f.x - wind.x, f.y - wind.y);
        if (d < 84 && Math.hypot(wind.vx, wind.vy) > 60) { f.hurry = 1; f.tx = f.x + ((f.x - wind.x) / d) * 210; f.ty = Math.max(40, Math.min(H * 0.7, f.y + ((f.y - wind.y) / d) * 170)); f.next = 1.2; }
      }
      f.hurry = Math.max(0, f.hurry - dt * 0.8);
      const pull = b ? 5 : 0.9 + f.hurry * 3;
      f.vx += ((f.tx - f.x) * pull - f.vx) * dt * 2.4;
      f.vy += ((f.ty - f.y) * pull - f.vy) * dt * 2.4;
      const top = b ? 900 : 130 + f.hurry * 330;
      const v = Math.hypot(f.vx, f.vy);
      if (v > top) { f.vx *= top / v; f.vy *= top / v; }
      f.x = Math.max(16, Math.min(W - 16, f.x + f.vx * dt));
      f.y += f.vy * dt;
      const flutter = b ? 0 : Math.sin(time * 5 + f.i * 2) * 7;
      f.el.style.transform = `translate(${f.x.toFixed(1)}px, ${(f.y + flutter).toFixed(1)}px) rotate(${Math.max(-28, Math.min(28, f.vx * 0.12)).toFixed(1)}deg)`;
    }
  });

  /* An empty bit of page: a blossom opens there. */
  document.addEventListener('click', (e) => {
    if (e.target === document.body || e.target === document.documentElement || e.target.matches?.('main, .room, .room__pin')) bloom(e.clientX, e.clientY);
  });

  /* Pictures lean towards the cursor, with the light sliding over them. */
  document.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const card = e.target.closest?.('.work, .view');
    if (!card) return;
    const face = card.querySelector('.work__toy, .view__pane');
    const r = face.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
    const y = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
    face.style.setProperty('--ry', `${((x - 0.5) * 16).toFixed(1)}deg`);
    face.style.setProperty('--rx', `${((0.5 - y) * 14).toFixed(1)}deg`);
    face.style.setProperty('--mx', `${(x * 100).toFixed(0)}%`);
    face.style.setProperty('--my', `${(y * 100).toFixed(0)}%`);
  }, { passive: true });
  document.addEventListener('pointerout', (e) => {
    const card = e.target.closest?.('.work, .view');
    if (!card || card.contains(e.relatedTarget)) return;
    const face = card.querySelector('.work__toy, .view__pane');
    face.style.removeProperty('--rx'); face.style.removeProperty('--ry');
  });

  return { burst, rain };
}
