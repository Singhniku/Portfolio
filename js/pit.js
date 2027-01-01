/* The toolkit, as a pit of basketballs you can throw.

   Every ball is a real button in a real list, so the skills are text whatever
   happens here; this file only moves them about. Circles, gravity, a floor and
   a hoop: small enough to write out rather than bring in an engine. It stops
   itself once everything has settled. */

const G = 2300;                       // px per second squared

export function createPit(root, list, hoop, { still = false, tips, onSwish = () => {} } = {}) {
  const balls = [...list.querySelectorAll('.ball')].map((el) => ({
    el, li: el.parentElement, g: el.dataset.g,
    r: 40, base: 40, x: 0, y: -100, vx: 0, vy: 0, roll: 0, held: false, flying: false, thrown: false,
  }));
  const note = (el) => el.nextElementSibling.textContent;
  let W = 0;
  let H = 0;
  let floor = 0;
  let only = null;
  let raf = 0;
  let last = 0;
  let calm = 0;
  let dropped = false;
  let running = false;
  let picked = null;
  let score = 0;

  /* ---- sizes: each ball is as big as its word needs ---- */
  function measure() {
    W = root.clientWidth;
    H = root.clientHeight;
    const dock = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--dock')) || 84;
    floor = H - dock - 8;
    const f = Math.max(11.5, Math.min(17, W / 74));
    const pad = W < 700 ? 6 : 12;
    // Fill a sensible share of the space on any screen, whatever the words need.
    for (const b of balls) {
      b.el.style.setProperty('--f', `${f}px`);
      const s = b.el.firstElementChild;
      b.base = Math.max(f * 2.1, Math.hypot(s.offsetWidth, s.offsetHeight) / 2 + pad);
    }
    const area = balls.reduce((a, b) => a + Math.PI * b.base * b.base, 0);
    const room = W * Math.max(220, (floor - H * 0.36)) * (W < 700 ? 0.86 : 0.5);
    const grow = Math.max(0.94, Math.min(1.32, Math.sqrt((room * 0.8) / area)));
    for (const b of balls) { b.base *= grow; b.el.style.setProperty('--f', `${f * Math.max(1, grow * 0.96)}px`); size(b, only && b.g !== only ? 0.3 : 1); }
  }
  function size(b, k) { b.want = b.base * k * (only && b.g === only ? 1.14 : 1); if (still) { b.r = b.want; b.el.style.setProperty('--r', `${b.base}px`); } }

  if (still) {
    list.classList.add('pit--still');
    measure();
    window.addEventListener('resize', measure);
  } else list.classList.add('pit--waiting');          // out of sight until they drop in, or they would sit in a heap in the corner

  /* ---- the world ---- */
  function scatter() {
    balls.forEach((b, i) => {
      b.r = b.want;
      b.x = W * (0.12 + 0.76 * ((i * 0.382) % 1));
      b.y = -60 - i * 34;
      b.vx = (Math.random() - 0.5) * 160;
      b.vy = 0;
    });
  }

  function rim() {
    const a = hoop.getBoundingClientRect();
    const o = root.getBoundingClientRect();
    return { x: a.left - o.left + a.width / 2, half: a.width * 0.36, y: a.top - o.top + a.height * 0.6 };
  }

  function swish(b) {
    b.flying = false;
    b.thrown = false;
    b.vx *= 0.15;
    score += 1;
    hoop.classList.remove('is-swish');
    void hoop.offsetWidth;
    hoop.classList.add('is-swish');
    hoop.querySelector('.hoop__score').textContent = score;
    const r = hoop.getBoundingClientRect();
    onSwish(b.el.dataset.name, r.left + r.width / 2, r.top + r.height * 0.7, score);
  }

  function step(dt) {
    const ring = rim();
    let fastest = 0;
    for (const b of balls) {
      b.r += (b.want - b.r) * Math.min(1, dt * 9);
      if (b.held) continue;
      const was = b.y;
      b.vy += G * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.thrown && b.vy > 0 && was < ring.y && b.y >= ring.y && Math.abs(b.x - ring.x) < ring.half) swish(b);
      if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx) * 0.45; }
      if (b.x > W - b.r) { b.x = W - b.r; b.vx = -Math.abs(b.vx) * 0.45; }
      if (b.y > floor - b.r) {
        b.y = floor - b.r;
        b.vy = b.vy > 90 ? -b.vy * 0.42 : 0;
        b.vx *= 0.94;
        b.flying = false;
        b.thrown = false;
      }
    }
    for (let pass = 0; pass < 3; pass += 1) {
      for (let i = 0; i < balls.length; i += 1) {
        const a = balls[i];
        if (a.flying) continue;
        for (let j = i + 1; j < balls.length; j += 1) {
          const c = balls[j];
          if (c.flying) continue;
          const dx = c.x - a.x;
          const dy = c.y - a.y;
          const min = a.r + c.r + 1;
          const d2 = dx * dx + dy * dy;
          if (d2 >= min * min || d2 === 0) continue;
          const d = Math.sqrt(d2);
          const nx = dx / d;
          const ny = dy / d;
          const push = (min - d) * 0.5;
          const wa = a.held ? 0 : c.held ? 2 : 1;
          const wc = c.held ? 0 : a.held ? 2 : 1;
          a.x -= nx * push * wa; a.y -= ny * push * wa;
          c.x += nx * push * wc; c.y += ny * push * wc;
          const rel = (c.vx - a.vx) * nx + (c.vy - a.vy) * ny;
          if (rel < 0) {
            const hit = rel * (rel < -160 ? 0.62 : 0.5);
            a.vx += nx * hit * wa; a.vy += ny * hit * wa;
            c.vx -= nx * hit * wc; c.vy -= ny * hit * wc;
          }
        }
        if (!a.held) {
          a.x = Math.max(a.r, Math.min(W - a.r, a.x));
          a.y = Math.min(floor - a.r, a.y);
        }
      }
    }
    for (const b of balls) {
      if (!b.flying) b.vx *= 1 - 0.7 * dt;       // no drag in the air, so an aimed shot lands
      b.roll += (b.vx * dt) / b.r;
      fastest = Math.max(fastest, Math.abs(b.vx), Math.abs(b.vy), Math.abs(b.want - b.r) * 40, b.held ? 999 : 0);
    }
    return fastest;
  }

  function draw() {
    for (const b of balls) {
      b.li.style.transform = `translate3d(${b.x.toFixed(1)}px, ${b.y.toFixed(1)}px, 0)`;
      if (Math.abs((b.drawn || 0) - b.r) > 0.2) { b.el.style.setProperty('--r', `${b.r.toFixed(1)}px`); b.drawn = b.r; }
      b.el.style.setProperty('--roll', `${(b.roll * 57.3).toFixed(0)}deg`);
    }
    const o = tips.owner();
    if (o && o.classList.contains('ball')) tips.place();
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.034, (now - last) / 1000 || 0.016);
    last = now;
    let fast = 0;
    for (let i = 0; i < 3; i += 1) fast = step(dt / 3);
    draw();
    calm = fast < 26 ? calm + 1 : 0;
    if (calm > 45) stop();
  }
  function wake() { calm = 0; if (!raf && running && !still) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  function stop() { cancelAnimationFrame(raf); raf = 0; }

  /* ---- shooting ---- */
  function shoot() {
    const pool = balls.filter((c) => !only || c.g === only);
    const b = picked || pool[Math.floor(Math.random() * pool.length)];
    if (still) { hoop.classList.add('is-swish'); score += 1; hoop.querySelector('.hoop__score').textContent = score; onSwish(b.el.dataset.name, 0, 0, score); return; }
    const ring = rim();
    const top = Math.min(ring.y, b.y) - 70 - b.r;
    b.vy = -Math.sqrt(2 * G * (b.y - top));
    const time = -b.vy / G + Math.sqrt((2 * (ring.y - top)) / G);
    b.vx = (ring.x - b.x) / time;
    b.flying = true;
    b.thrown = true;
    tips.hide();
    wake();
  }

  /* ---- hands ---- */
  const byEl = new Map(balls.map((b) => [b.el, b]));
  function pick(b) {
    if (picked) picked.el.classList.remove('is-picked');
    picked = b;
    if (b) b.el.classList.add('is-picked');
  }
  for (const b of balls) {
    let trail = [];
    let start = null;
    let moved = false;
    b.el.addEventListener('pointerdown', (e) => {
      moved = false;
      if (still || e.pointerType === 'touch' || e.button !== 0) return;   // a finger is probably scrolling
      const o = root.getBoundingClientRect();
      start = { x: e.clientX, y: e.clientY, dx: b.x - (e.clientX - o.left), dy: b.y - (e.clientY - o.top) };
      trail = [{ x: e.clientX, y: e.clientY, t: e.timeStamp }];
      b.el.setPointerCapture(e.pointerId);
    });
    b.el.addEventListener('pointermove', (e) => {
      if (!start) return;
      if (!moved && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 6) return;
      moved = true;
      b.held = true;
      tips.hide();
      const o = root.getBoundingClientRect();
      b.x = e.clientX - o.left + start.dx;
      b.y = Math.min(floor - b.r, e.clientY - o.top + start.dy);
      trail.push({ x: e.clientX, y: e.clientY, t: e.timeStamp });
      if (trail.length > 6) trail.shift();
      wake();
    });
    const drop = () => {
      if (!start) return;
      if (b.held) {
        const a = trail[0];
        const z = trail[trail.length - 1];
        const t = Math.max(16, z.t - a.t) / 1000;
        b.vx = Math.max(-2600, Math.min(2600, (z.x - a.x) / t));
        b.vy = Math.max(-2600, Math.min(2600, (z.y - a.y) / t));
        // thrown, not just let go: it flies clear of the others until it lands
        if (Math.hypot(b.vx, b.vy) > 700) b.flying = true;
        b.held = false;
        b.thrown = true;
        wake();
      }
      start = null;
    };
    b.el.addEventListener('pointerup', drop);
    b.el.addEventListener('pointercancel', drop);
    b.el.addEventListener('click', (e) => {
      if (moved) { moved = false; return; }
      const again = picked === b && tips.owner() === b.el && e.pointerType === 'touch';
      pick(again ? null : b);
      if (again) { tips.hide(); return; }
      tips.show(b.el, note(b.el));
      if (!still) { b.vy = -330; wake(); }
    });
  }
  hoop.addEventListener('click', () => shoot());
  document.addEventListener('pointerdown', (e) => {
    if (!(e.target instanceof Element) || e.target.closest('.ball, .hoop')) return;
    if (picked) { pick(null); tips.hide(); }
  });

  window.addEventListener('resize', () => { if (still) return; measure(); wake(); });

  return {
    /* A ball in the air has nothing to say. */
    note: (el) => { const b = byEl.get(el); return b && !b.held && !b.thrown ? note(el) : ''; },
    /* Only runs while its room is on screen. */
    setActive(on) {
      running = on;
      if (still) return;
      if (on) {
        const first = !dropped;
        if (first) { dropped = true; measure(); scatter(); }
        wake();
        if (first) requestAnimationFrame(() => requestAnimationFrame(() => list.classList.remove('pit--waiting')));
      } else stop();
    },
    filter(g) {
      only = g;
      pick(null);
      tips.hide();
      for (const b of balls) { b.el.classList.toggle('is-dim', !!g && b.g !== g); size(b, g && b.g !== g ? 0.3 : 1); if (!still) b.vy -= 260 + Math.random() * 260; }
      wake();
    },
    shake() {
      tips.hide();
      for (const b of balls) { b.vx = (Math.random() - 0.5) * 1500; b.vy = -600 - Math.random() * 900; }
      wake();
    },
    refresh() { measure(); wake(); },
  };
}
