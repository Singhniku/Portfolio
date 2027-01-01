/* A small railway: every application is a train, and the signal only turns green for a yes. */
import { h, STILL, lamp, setLamp, sleep } from '../kit/dom.js';
import { robot, board } from '../kit/toy.js';
import { stage } from './stage.js';
import { ApprovalBoard, LABEL } from './approvals.js';
import { G, go, person, scribble, HUE, INK, WOOD, piece, group, roundBox, ball, pill, disc, flat, sheet, THREE } from './toys.js';

const JOBS = [['Backend engineer', 'Moon Bakery', HUE.punch], ['Data engineer', 'Quiet Lighthouse', HUE.violet], ['ML engineer', 'Paper Boat', HUE.sky]];
const X0 = -9.5; const FORK1 = -3.9; const STOP = 0.55; const FORK2 = 1.3; const LINE = 0.34;
const straight = (a, b) => { const p = []; for (let x = a; x < b - 0.01; x += 0.5) p.push([x, 0]); return p; };
const WAYS = {
  you: [[FORK1, 0], [-3.2, 0.12], [-2.3, 0.9], [-1.3, 1.95], [-0.1, 2.35], [1.3, 2.4]],
  sent: [[FORK2, 0], [2.0, -0.12], [3.0, -0.95], [4.1, -1.55], [5.4, -1.7], [7.2, -1.7], [10.5, -1.7]],
  skip: [[FORK2, 0], [2.0, 0.08], [3.0, 0.5], [4.1, 0.95], [5.2, 1.05], [6.0, 1.05]],
};
const curve = (pts) => new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');

function track(parent, pts) {
  const c = curve(pts); const n = Math.ceil(c.getLength() / 0.12); const sides = [[], []]; const ties = Math.floor(c.getLength() / 0.38); const V = new THREE.Vector3();
  for (let i = 0; i <= n; i += 1) { const p = c.getPointAt(i / n); const t = c.getTangentAt(i / n); [-0.2, 0.2].forEach((o, k) => sides[k].push(new THREE.Vector3(p.x - t.z * o, 0.1, p.z + t.x * o))); }
  for (const s of sides) piece(parent, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(s), n, 0.03, 6), INK, [0, 0, 0], { line: 0, shadow: false });
  const wood = new THREE.InstancedMesh(roundBox(0.16, 0.07, 0.66, 0.03, 2), flat('#cba57f'), ties + 1); const o = new THREE.Object3D();
  for (let i = 0; i <= ties; i += 1) { c.getPointAt(i / ties, V); const t = c.getTangentAt(i / ties); o.position.set(V.x, 0.04, V.z); o.rotation.y = -Math.atan2(t.z, t.x); o.updateMatrix(); wood.setMatrixAt(i, o.matrix); } parent.add(wood);
}
function house(parent, at, roof, { w = 1.3, d = 1.0, h: H = 0.9 } = {}) {
  const g = group(parent, at); piece(g, roundBox(w, H, d, 0.07, 3), HUE.white, [0, H / 2, 0], { line: 0.045 });
  const gable = new THREE.Shape([[-w / 2 - 0.14, 0], [w / 2 + 0.14, 0], [0, 0.66]].map(([x, y]) => new THREE.Vector2(x, y)));
  piece(g, new THREE.ExtrudeGeometry(gable, { depth: d + 0.24, bevelEnabled: false }), roof, [0, H, -d / 2 - 0.12], { line: 0.05 });
  piece(g, roundBox(0.3, 0.52, 0.06, 0.03, 2), roof, [0, 0.27, d / 2 + 0.02], { line: 0.03 }); return g;
}
function tree(parent, x, z, s = 1) { const g = group(parent, [x, 0, z]); g.scale.setScalar(s); piece(g, pill(0.07, 0.4), WOOD, [0, 0.22, 0], { line: 0.035 }); piece(g, ball(0.42, 20, 14), '#a9c99a', [0, 0.82, 0], { line: 0.045 }); }

function train(parent, col) {
  const wheels = (g, xs) => xs.forEach((x) => [-0.26, 0.26].forEach((z) => piece(g, disc(0.15, 0.08, 0.03, 20), HUE.slate, [x, -0.14, z], { rot: [Math.PI / 2, 0, 0], line: 0.03 })));
  const eng = group(parent); piece(eng, pill(0.27, 0.62, 8, 22), col, [0.12, 0.2, 0], { rot: [0, 0, Math.PI / 2], line: 0.045 }); piece(eng, roundBox(0.46, 0.66, 0.62, 0.1, 4), col, [-0.36, 0.3, 0], { line: 0.045 }); piece(eng, roundBox(0.56, 0.1, 0.72, 0.05, 3), HUE.mango, [-0.36, 0.66, 0], { line: 0.035 }); piece(eng, pill(0.075, 0.2), HUE.slate, [0.38, 0.5, 0], { line: 0.035 }); piece(eng, ball(0.07, 14, 10), HUE.mango, [0.7, 0.22, 0], { line: 0.03 }); wheels(eng, [-0.38, 0.05, 0.42]);
  const car = group(parent); piece(car, roundBox(0.95, 0.24, 0.66, 0.08, 3), WOOD, [0, 0.06, 0], { line: 0.045 }); wheels(car, [-0.28, 0.28]);
  car.letter = sheet(car, 0.78, 0.86, (c, w) => { scribble(c, 8, 16, w - 20, 1, { h: 9 }); for (let i = 0; i < 2; i += 1) { c.fillStyle = '#f7efe3'; c.strokeStyle = '#d9c7b1'; c.lineWidth = 2.5; c.beginPath(); c.roundRect(6, 30 + i * 24, w - 14, 17, 5); c.fill(); c.stroke(); } }, [0, 0.58, 0], { rot: [0, 0.35, 0], line: 0.035 });
  const t = { eng, car, s: 0, way: null, puff: 0 };
  t.place = () => { for (const [g, back] of [[eng, 0], [car, 1.12]]) { const u = Math.max(0, Math.min(1, (t.s - back) / t.way.len)); const p = t.way.c.getPointAt(u); const d = t.way.c.getTangentAt(u); g.position.set(p.x, LINE, p.z); g.rotation.y = -Math.atan2(d.z, d.x); g.visible = t.s - back > 0.02; } };
  return t;
}

export function approval(root, page) {
  const box = h('div', { class: 'board' }); root.append(box);
  const { S, world, label, focus, tick, refresh } = stage(box, { alt: 'A toy railway seen from above. Trains with application forms stop at a signal beside a person. From there, one track leads to Sent and one to Skipped. An earlier track leads back to you.', height: 450, full: 14.6, wide: 6.2, high: 6.5, look: [0, 0.55, 0.1], from: [0, 9.2, 13], turn: 0.3, shadow: 9 });
  const ground = piece(world, roundBox(19, 0.3, 7.6, 0.14, 3), '#dbe6cc', [0, -0.16, 0.1], { line: 0.05 }); ground.castShadow = false;
  track(world, [...straight(X0, FORK2), [FORK2, 0]]); for (const k of Object.keys(WAYS)) track(world, WAYS[k]);
  const ways = Object.fromEntries(Object.entries(WAYS).map(([k, p]) => { const c = curve([...straight(X0, p[0][0]), ...p]); c.arcLengthDivisions = 600; return [k, { c, len: c.getLength() }]; }));
  const post = house(world, [5.1, 0, -2.75], HUE.mint, { w: 1.7 }); const home = house(world, [2.15, 0, 2.55], HUE.violet, { w: 1.25 });
  const stopper = group(world, [6.25, 0, 1.05]); piece(stopper, roundBox(0.22, 0.62, 0.9, 0.08, 3), HUE.punch, [0, 0.34, 0], { line: 0.045 });
  [[-6.2, -2.4, 1.1], [-5.2, 2.5, 0.9], [-4.6, -2.7, 0.8], [3.4, -2.8, 0.9], [6.9, -2.9, 1], [4.4, 2.6, 1.05], [5.4, 2.9, 0.8], [-3.5, 2.9, 1.05]].forEach((t) => tree(world, ...t));
  const bot = robot(world, [-2.7, 0, -1.3], { scale: 0.86 }); const desk = group(world, [0.1, 0, -1.55]); piece(desk, disc(0.78, 0.95, 0.09, 40), HUE.white, [0, 0.47, 0], { line: 0.05 }); piece(desk, disc(0.86, 0.14, 0.05, 40), HUE.mango, [0, 0.95, 0], { line: 0.045 }); const you = person(desk, [0, 1.02, 0], { scale: 0.86 });
  const signal = group(world, [1.25, 0, -0.62]); piece(signal, pill(0.055, 1.35), HUE.slate, [0, 0.72, 0], { line: 0.035 }); piece(signal, roundBox(0.42, 0.78, 0.26, 0.12, 4), HUE.slate, [0, 1.75, 0], { line: 0.045 });
  const red = piece(signal, ball(0.14, 18, 12), HUE.punch, [0, 1.93, 0.1], { line: 0.025, own: true }); const green = piece(signal, ball(0.14, 18, 12), HUE.grey, [0, 1.58, 0.1], { line: 0.025, own: true });
  const arm = group(world, [1.05, 0.62, 0.5]); piece(world, pill(0.06, 0.5), HUE.slate, [1.05, 0.34, 0.5], { line: 0.035 }); for (let i = 0; i < 4; i += 1) piece(arm, roundBox(0.1, 0.12, 0.26, 0.04, 2), i % 2 ? HUE.white : HUE.punch, [0, 0, -0.14 - i * 0.26], { line: 0.03 });
  const light = (go1) => { red.material.color.set(go1 ? HUE.grey : '#d6473a'); green.material.color.set(go1 ? '#2f9e78' : HUE.grey); go(arm.rotation, { x: go1 ? 1.25 : 0, duration: 0.4, ease: go1 ? 'back.out(1.5)' : 'bounce.out' }); };
  const clock = group(world, [-1.3, 0, -2.0]); piece(clock, pill(0.06, 1.9), WOOD, [0, 1, 0], { line: 0.035 }); piece(clock, disc(0.56, 0.16, 0.06, 44), HUE.white, [0, 2.25, 0], { rot: [Math.PI / 2, 0, 0], line: 0.05 });
  let shown = -1; const dial = board(clock, 1.0, 1.0, () => {}, [0, 2.25, 0.1], { res: 2.4 });
  const time = (left) => { const k = Math.round(left * 20); if (k === shown) return; shown = k; dial.redraw((c, w) => { const r = w * 0.44; for (let i = 0; i < 5; i += 1) { const a = -Math.PI / 2 + (i / 5) * Math.PI * 2; const full = Math.max(0, Math.min(1, left - i)); c.fillStyle = '#efe4d4'; c.beginPath(); c.moveTo(w / 2, w / 2); c.arc(w / 2, w / 2, r, a, a + (Math.PI * 2) / 5); c.fill(); if (full) { c.fillStyle = HUE.mango; c.beginPath(); c.moveTo(w / 2, w / 2); c.arc(w / 2, w / 2, r, a, a + ((Math.PI * 2) / 5) * full); c.fill(); } c.strokeStyle = INK; c.lineWidth = 2.5; c.beginPath(); c.moveTo(w / 2, w / 2); c.lineTo(w / 2 + Math.cos(a) * r, w / 2 + Math.sin(a) * r); c.stroke(); } }); };
  label(post, 'Sent', { up: 1.95 }); label(home, 'Back to you', { up: 1.85 }); label(stopper, 'Skipped', { up: 1.0 }); label(you, 'You', { up: 2.25 }); label(clock, '5 minutes', { up: 3.2 });
  const trains = JOBS.map(([, , col]) => { const t = train(world, col); t.way = ways.sent; return t; });

  /* ---------- the run, one application at a time, as in auto_apply.py ---------- */
  const say = h('p', { class: 's-says', 'aria-live': 'polite' }); const list = h('ul', { class: 's-board', 'aria-label': 'The applications in this run' });
  const rows = JOBS.map(([title, at]) => { const l = lamp(null, 'not started'); const flap = h('span', { class: 's-flap' }); const li = h('li', null, l, h('span', null, `${title}, ${at}`), flap); list.append(li); return { li, l, flap }; });
  const b = (text, kind, fn) => h('button', { class: `btn ${kind}`, type: 'button', onclick: fn }, text);
  const more = b('Start the run again', 'quiet', () => run());
  const halt = b('Stop the run', 'quiet', () => { rush = false; if (live) { desks.cancel(); tell('You stopped the run. Nothing else is sent.'); } });
  const hurry = b('Let the time run out', 'quiet', () => { if (at === null) idle(); else if (STILL) { const k = JOBS[at][0]; at = null; time(0); desks.timeout(k); } else rush = true; });
  box.append(h('div', { class: 's-under' }, say, h('div', { class: 'row' }, b('Approve', '', () => answer(true)), b('Skip', 'quiet', () => answer(false)), hurry, halt, more)), list);
  const tell = (text, kind = '') => { say.textContent = text; say.className = `s-says ${kind}`; };
  const idle = () => tell('Nothing is waiting right now, so that press does nothing.');
  let desks = null; let at = null; let left = 5; let rush = false; let live = false; let turn = 0; let moving = null;
  function answer(yes) { if (at === null || !desks.decide(JOBS[at][0], yes)) idle(); }
  function draw() { rows.forEach((r, i) => { const e = desks.entries.get(JOBS[i][0]); r.flap.textContent = LABEL[e.status]; setLamp(r.l, e.status === 'done' ? 'ok' : e.status === 'skipped' || e.status === 'needs_you' ? 'bad' : '', LABEL[e.status]); r.li.classList.toggle('now', ['filling', 'waiting_approval', 'submitting'].includes(e.status)); }); }
  const ride = (t, s, duration, ease = 'power2.inOut') => new Promise((done) => { if (STILL || !G) { t.s = s; refresh(); done(); return; } moving = G.to(t, { s, duration, ease, onComplete: done }); });
  async function run() {
    const id = ++turn; const stale = () => id !== turn; moving?.kill(); desks?.cancel(); rush = false; live = true; more.disabled = true; halt.disabled = false; light(false); time(5); left = 5; at = null;
    trains.forEach((t) => { t.way = ways.sent; t.s = 0; }); desks = new ApprovalBoard(JOBS.map((j) => j[0]), draw); const mine = desks; draw();
    for (let i = 0; i < JOBS.length && !mine.cancelled; i += 1) {
      const key = JOBS[i][0]; const t = trains[i]; const needs = i === 1; t.way = needs ? ways.you : ways.sent; t.s = 0;
      mine.update(key, 'navigating'); tell('The next train rolls in, and the robot fills in the form.'); focus(-3.4); await ride(t, FORK1 - 0.4 - X0, 1.9, 'power1.out'); if (stale()) return;
      mine.update(key, 'filling'); bot.hop(); await sleep(900); if (stale()) return;
      if (needs) { tell('This form asks about salary. Only you can answer that, so it goes back to you.'); focus(-0.6); mine.update(key, 'needs_you', 'Expected salary'); bot.mood('oh'); await ride(t, t.way.len, 2.4); if (stale()) return; await sleep(1300); bot.mood('smile'); if (stale()) return; continue; }
      focus(0.5); await ride(t, STOP - X0, 1.7); if (stale()) return;
      left = 5; rush = false; at = i; tell('It stopped at the signal. Approve it, skip it or let the time run out.'); you.reach(1, 0.75, 1.25, 0.3);
      const yes = await mine.wait(key); at = null; you.reach(1); if (stale()) return;
      if (yes === true) { tell('You said yes, so this one train may go.', 'ok'); light(true); focus(4.2); await ride(t, t.way.len, 3.0, 'power1.in'); if (stale()) return; mine.update(key, 'done'); light(false); } else {
        if (yes === false) tell('You skipped it. Nothing was sent.'); else if (!mine.cancelled) tell('Five minutes without an answer counts as no. Nothing was sent.');
        mine.update(key, 'skipped', yes === false ? 'You skipped it' : 'No approval in time'); t.way = ways.skip; focus(4.2); await ride(t, t.way.len - 0.35, 2.4); if (stale()) return;
        if (i < 2) await sleep(900); if (stale()) return;
      }
      time(5); left = 5;
    }
    mine.finish(); live = false; more.disabled = false; halt.disabled = true; if (!mine.cancelled) tell('The run is over. Start it again and answer differently.'); refresh();
  }
  S.pick(signal, 'Green only after you approve'); S.pick(post, 'Approved applications end here'); S.pick(home, 'You finish these yourself'); S.pick(stopper, 'Skipped applications stop here. Nothing is sent.'); S.pick(clock, 'It waits five minutes. This clock is sped up.'); S.pick(you, 'Approve this train', () => answer(true)); S.pick(bot, 'The robot fills in the form here', () => bot.hop());
  tick((dt) => {
    bot.tick(dt || 0.016); you.tick(dt); trains.forEach((t) => t.place());
    if (at !== null && dt) { left -= dt * (rush ? 4.2 : 0.16); time(Math.max(0, left)); if (left <= 0) { const k = JOBS[at][0]; at = null; rush = false; desks.timeout(k); } }
  });
  page.addEventListener('hidden', () => moving?.pause()); page.addEventListener('shown', () => moving?.resume());
  run();
}
