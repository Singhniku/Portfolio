/* The little pink console: two games, small enough to finish between two emails.

   Heart catcher: thirty seconds, hearts are 1, bows are 3, and three bugs end it.
   Find the pairs: twelve cards, all of them things from this page.

   Best scores stay in this browser and go nowhere else. */

const keep = {
  get(k) { try { return Number(localStorage.getItem(k)) || 0; } catch { return 0; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* private window: fine */ } },
};
const $ = (id) => document.getElementById(id);

export function createArcade({ still, onScore = () => {}, onEnd = () => {} }) {
  const screen = $('screen');
  const canvas = $('game');
  const c = canvas.getContext('2d');
  const board = $('pairs');
  const hud = [$('hud-a'), $('hud-b'), $('hud-c')];
  const card = $('card');
  const text = $('card-text');
  const go = $('go');
  const carts = [...document.querySelectorAll('.cart')];
  const W = 320;
  const H = 240;
  let game = 'hearts';
  let playing = false;
  let here = false;
  let raf = 0;

  const say = (a = '', b = '', d = '') => { hud[0].textContent = a; hud[1].textContent = b; hud[2].textContent = d; };
  function offer(words, label) { text.textContent = words; go.textContent = label; card.hidden = false; playing = false; }
  const spot = () => { const r = screen.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height * 0.45]; };

  /* ---------------- heart catcher ---------------- */

  const me = new Image();
  me.src = new URL('../assets/her/badge.webp', import.meta.url).href;
  let x = W / 2;
  let want = W / 2;
  let push = 0;
  let things = [];
  let pops = [];
  let score = 0;
  let lives = 3;
  let left = 30;
  let next = 0;
  let last = 0;
  let clock = 0;

  function fit() {
    const r = canvas.getBoundingClientRect();
    const k = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.max(1, r.width * k);
    canvas.height = Math.max(1, r.height * k);
    paint();
  }
  const heart = (s) => { c.beginPath(); c.moveTo(0, s * 0.42); c.bezierCurveTo(-s * 0.72, -s * 0.06, -s * 0.4, -s * 0.52, 0, -s * 0.18); c.bezierCurveTo(s * 0.4, -s * 0.52, s * 0.72, -s * 0.06, 0, s * 0.42); c.fill(); };
  const SHOW = {
    heart(s) { c.fillStyle = '#e28f8b'; heart(s); c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.ellipse(-s * 0.2, -s * 0.12, s * 0.07, s * 0.11, 0.6, 0, 7); c.fill(); },
    bow(s) { c.fillStyle = '#fff'; c.strokeStyle = '#dc8478'; c.lineWidth = 1.4; for (const d of [-1, 1]) { c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(d * s * 0.16, -s * 0.44, d * s * 0.56, -s * 0.4, d * s * 0.5, 0); c.bezierCurveTo(d * s * 0.56, s * 0.36, d * s * 0.16, s * 0.3, 0, 0); c.fill(); c.stroke(); } c.fillStyle = '#e79c97'; c.beginPath(); c.arc(0, 0, s * 0.13, 0, 7); c.fill(); c.stroke(); },
    bug(s) {
      c.strokeStyle = '#5d4a3c'; c.lineWidth = 1.6; c.lineCap = 'round';
      for (const d of [-1, 1]) for (const y of [-0.12, 0.08, 0.28]) { c.beginPath(); c.moveTo(d * s * 0.28, s * y); c.lineTo(d * s * 0.52, s * (y + Math.sin(clock * 14 + y * 9) * 0.08)); c.stroke(); }
      c.fillStyle = '#5d4a3c'; c.beginPath(); c.arc(0, -s * 0.28, s * 0.2, 0, 7); c.fill();
      c.fillStyle = '#b4574f'; c.beginPath(); c.ellipse(0, s * 0.08, s * 0.33, s * 0.36, 0, 0, 7); c.fill();
      c.beginPath(); c.moveTo(0, -s * 0.26); c.lineTo(0, s * 0.44); c.stroke();
      c.fillStyle = '#5d4a3c'; for (const [a, b] of [[-0.16, 0], [0.16, 0], [-0.14, 0.22], [0.14, 0.22]]) { c.beginPath(); c.arc(a * s, b * s, s * 0.05, 0, 7); c.fill(); }
      c.fillStyle = '#fff'; c.beginPath(); c.arc(-s * 0.08, -s * 0.32, s * 0.05, 0, 7); c.arc(s * 0.08, -s * 0.32, s * 0.05, 0, 7); c.fill();
    },
  };
  function paint() {
    c.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    const g = c.createLinearGradient(0, 0, 0, H);
    const dark = document.documentElement.dataset.theme === 'dark';
    g.addColorStop(0, dark ? '#34315f' : '#fbeadd'); g.addColorStop(1, dark ? '#6a5682' : '#f7fafa');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.fillStyle = dark ? 'rgba(178,172,216,.5)' : 'rgba(255,255,255,.8)';
    for (const [a, b, r] of [[40, 66, 16], [58, 60, 21], [78, 67, 15], [236, 44, 14], [252, 38, 19], [271, 45, 13], [150, 104, 11], [163, 100, 15], [178, 105, 11]]) { c.beginPath(); c.arc(a, b, r, 0, 7); c.fill(); }
    c.fillStyle = dark ? '#4c4878' : '#dfeaf0'; for (let i = 0; i < 9; i += 1) { c.beginPath(); c.arc(i * 40, H + 8, 27, 0, 7); c.fill(); }
    for (const t of things) { c.save(); c.translate(t.x, t.y); c.rotate(Math.sin(t.y / 26 + t.seed) * 0.22); SHOW[t.kind](t.s); c.restore(); }
    // her, and the basket she holds up
    if (me.complete && me.naturalWidth) c.drawImage(me, x - 23, H - 52, 46, 46);
    c.fillStyle = '#fff'; c.strokeStyle = '#dc8478'; c.lineWidth = 2; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(x - 27, H - 66); c.lineTo(x + 27, H - 66); c.lineTo(x + 20, H - 46); c.lineTo(x - 20, H - 46); c.closePath(); c.fill(); c.stroke();
    c.beginPath(); for (const d of [-14, 0, 14]) { c.moveTo(x + d, H - 64); c.lineTo(x + d * 0.8, H - 48); } c.moveTo(x - 24, H - 56); c.lineTo(x + 24, H - 56); c.lineWidth = 1; c.stroke();
    c.textAlign = 'center'; c.font = '600 14px Cabin, sans-serif';
    for (const p of pops) { c.globalAlpha = Math.max(0, 1 - p.t); c.fillStyle = p.bad ? (dark ? '#cdbcc0' : '#5d4a3c') : (dark ? '#f7c3b4' : '#c7685f'); c.fillText(p.w, p.x, p.y - p.t * 26); c.globalAlpha = 1; }
  }
  function drop() {
    const r = Math.random();
    const pace = 1 + (30 - left) / 26;
    things.push({ kind: r < 0.62 ? 'heart' : r < 0.7 ? 'bow' : 'bug', x: 22 + Math.random() * (W - 44), y: -16, v: (58 + Math.random() * 42) * pace, s: r < 0.62 ? 24 : 30, seed: Math.random() * 6 });
    next = (0.62 + Math.random() * 0.34) / pace;
  }
  function tick(now) {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    clock += dt;
    left -= dt; next -= dt;
    if (next <= 0) drop();
    if (push) want = Math.max(24, Math.min(W - 24, want + push * 330 * dt));
    x += (want - x) * Math.min(1, dt * 16);
    things = things.filter((t) => {
      t.y += t.v * dt;
      if (t.y > H - 74 && t.y < H - 48 && Math.abs(t.x - x) < 32) {
        const worth = { heart: 1, bow: 3, bug: 0 }[t.kind];
        if (worth) { score += worth; onScore(...at(t.x, t.y), worth); } else lives -= 1;
        pops.push({ x: t.x, y: H - 78, t: 0, w: worth ? `+${worth}` : 'a bug!', bad: !worth });
        return false;
      }
      return t.y < H + 20;
    });
    pops = pops.filter((p) => { p.t += dt * 1.5; return p.t < 1; });
    say('♥'.repeat(Math.max(0, lives)), String(score), `${Math.max(0, Math.ceil(left))}s`);
    paint();
    if (lives <= 0 || left <= 0) {
      cancelAnimationFrame(raf); raf = 0;
      const best = Math.max(score, keep.get('best-hearts'));
      const record = score > keep.get('best-hearts');
      keep.set('best-hearts', best);
      offer(`${lives <= 0 ? 'The bugs got you.' : 'Time’s up!'} You scored ${score}.${record && score ? ' That’s your best yet!' : ` Best so far: ${best}.`}`, 'Again');
      onEnd('hearts', score, record && score > 0, ...spot());
    }
  }
  const at = (gx, gy) => { const r = canvas.getBoundingClientRect(); return [r.left + (gx / W) * r.width, r.top + (gy / H) * r.height]; };
  function startHearts() { things = []; pops = []; score = 0; lives = 3; left = 30; next = 0.3; playing = true; card.hidden = true; resume(); }
  function resume() { if (playing && game === 'hearts' && here && !raf && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(tick); } }
  function pause() { cancelAnimationFrame(raf); raf = 0; push = 0; }

  const aim = (e) => { const r = canvas.getBoundingClientRect(); want = Math.max(24, Math.min(W - 24, ((e.clientX - r.left) / r.width) * W)); };
  screen.addEventListener('pointermove', (e) => { if (playing) aim(e); });
  screen.addEventListener('pointerdown', (e) => { if (playing && game === 'hearts') aim(e); });
  document.addEventListener('keydown', (e) => {
    const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (d && playing && here && game === 'hearts') { push = d; e.preventDefault(); }
  });
  document.addEventListener('keyup', (e) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') push = 0; });
  for (const [id, d] of [['pad-left', -1], ['pad-right', 1]]) {
    $(id).addEventListener('pointerdown', (e) => { e.preventDefault(); push = d; });
    for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) $(id).addEventListener(ev, () => { push = 0; });
    $(id).addEventListener('click', (e) => { if (e.detail === 0) want = Math.max(24, Math.min(W - 24, want + d * 46)); });   // by keyboard
  }

  /* ---------------- find the pairs ---------------- */

  const art = (sel) => document.querySelector(sel).outerHTML.replace(/ class="[^"]*"/g, '');
  const FACES = [
    ['a sunrise', art('.spot[data-act=yoga] svg')], ['a globe', art('.spot[data-act=travel] svg')], ['a basketball', art('.spot[data-act=hoops] svg')], ['ankle bells', art('.spot[data-act=dance] svg')],
    ['a robot', '<svg viewBox="0 0 60 60" aria-hidden="true"><use href="#bot"/></svg>'], ['a bow', '<svg viewBox="0 0 64 50" aria-hidden="true"><use href="#bow"/></svg>'],
  ];
  let up = [];
  let turns = 0;
  let found = 0;
  let busy = false;
  function deal() {
    const deck = [...FACES, ...FACES].map((f, i) => ({ id: i % FACES.length, f, o: Math.random() })).sort((a, b) => a.o - b.o);
    up = []; turns = 0; found = 0; busy = false; playing = true; card.hidden = true;
    say('', '0 of 6', '0 turns');
    board.replaceChildren(...deck.map((d, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'pair';
      b.setAttribute('aria-label', `Card ${i + 1}, face down`);
      b.innerHTML = `<span class="pair__in"><span class="pair__back"></span><span class="pair__face">${d.f[1]}</span></span>`;
      b.addEventListener('click', () => turn(b, d, i));
      return b;
    }));
  }
  function turn(b, d, i) {
    if (busy || b.classList.contains('is-up')) return;
    b.classList.add('is-up');
    b.setAttribute('aria-label', `Card ${i + 1}, ${d.f[0]}`);
    up.push({ b, d, i });
    if (up.length < 2) return;
    turns += 1;
    const [p, q] = up;
    up = [];
    if (p.d.id === q.d.id) {
      found += 1;
      for (const s of [p, q]) { s.b.classList.add('is-pair'); const r = s.b.getBoundingClientRect(); onScore(r.left + r.width / 2, r.top + r.height / 2, 1); }
    } else {
      busy = true;
      setTimeout(() => { for (const s of [p, q]) { s.b.classList.remove('is-up'); s.b.setAttribute('aria-label', `Card ${s.i + 1}, face down`); } busy = false; }, still ? 700 : 850);
    }
    say('', `${found} of 6`, `${turns} ${turns === 1 ? 'turn' : 'turns'}`);
    if (found === 6) {
      const old = keep.get('best-pairs');
      const record = !old || turns < old;
      if (record) keep.set('best-pairs', turns);
      setTimeout(() => {
        if (game !== 'pairs' || found !== 6) return;
        offer(`All six pairs in ${turns} turns.${record ? ' That’s your best yet!' : ` Best so far: ${old}.`}`, 'Again');
        onEnd('pairs', turns, record, ...spot());
      }, 900);
    }
  }

  /* ---------------- choosing ---------------- */

  function load(name) {
    pause();
    game = name;
    for (const b of carts) b.setAttribute('aria-pressed', String(b.dataset.game === name));
    canvas.hidden = name !== 'hearts';
    board.hidden = name !== 'pairs';
    $('console').dataset.game = name;
    say();
    if (name === 'hearts') { things = []; pops = []; offer('Catch the hearts and dodge the bugs.', 'Play'); fit(); } else { board.replaceChildren(); offer('Turn over two cards at a time and find all six pairs.', 'Play'); }
  }
  for (const b of carts) b.addEventListener('click', () => load(b.dataset.game));
  go.addEventListener('click', () => { if (game === 'hearts') startHearts(); else { deal(); board.querySelector('button').focus({ preventScroll: true }); } });
  me.addEventListener('load', paint);
  new ResizeObserver(fit).observe(screen);
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); else resume(); });
  load('hearts');

  return { setActive(on) { here = on; if (on) resume(); else pause(); } };
}
