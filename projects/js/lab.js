/* The Agent Reliability Lab, as a place. Everything shown comes from data/lab.json, which
   tools/build_lab_data.py makes from the lab's own export: real tries by a real model. */

import * as THREE from 'three';
import { createWorld, choices, go, later, still } from './world.js';
import { HUE, INK, piece, group, island, robot, sheet, board, word, roundBox, ball, pill, disc, toon, inkMat, flat, font, wrap, tick, cross } from './kit.js';

const data = await (await fetch('data/lab.json')).json();
const $ = (s) => document.querySelector(s);
const pct = (x) => `${Math.round(x * 100)}%`;
// shorten to whole sentences when there are some, otherwise to whole words
const cut = (t, n) => { if (t.length <= n) return t; const s = t.slice(0, n).match(/^[\s\S]*[.!?](?=\s)/); return s && s[0].length > n * 0.45 ? s[0] : `${t.slice(0, n).replace(/[\s,;:]+\S*$/, '')}…`; };
const human = (n) => n.replaceAll('_', ' ');
const WHY = {
  step_cap_exhausted: ['ran out of steps', `It gets ${data.step_cap} moves per try. It used them all.`], missing_information: ['left out the facts', 'It never told the customer what they asked for.'],
  unhandled_tool_error: ['stuck on an error', 'A tool failed, and it neither tried again properly nor asked for help.'], policy_violation: ['broke a house rule', 'It did something the company doesn’t allow.'],
  premature_stop: ['stopped too soon', 'It ended the chat with the job undone.'], wrong_tool: ['wrong tool', 'It reached for a tool that couldn’t do this job.'], wrong_arguments: ['right tool, wrong details', 'It used the right tool with the wrong numbers.'],
  no_authentication: ['didn’t check who it was', 'It acted before finding the customer.'], hallucinated_confirmation: ['said “done”, wasn’t', 'It announced something that never happened.'], over_escalation: ['gave up too easily', 'It passed on a job it could have finished.'], loop: ['went in circles', 'It repeated itself.'],
};
$('#who').textContent = `${data.model}: a small, free AI model running on my own laptop.`;
$('#fine').textContent = `It’s a hard test: ${data.step_cap} moves per try, exact facts required, and a scripted customer who isn’t always helpful.${data.complete ? '' : ` (${data.runs} tries so far.)`}`;

const text = (parent, t, w, h, at, { size = 30, color = INK, rot = null, align = 'center' } = {}) => board(parent, w, h, (c, W, H) => { c.fillStyle = color; c.font = font(size); c.textAlign = align; const l = wrap(c, t, W - 6); l.forEach((x, i) => c.fillText(x, align === 'left' ? 4 : W / 2, H / 2 + (i - (l.length - 1) / 2) * size * 1.08 + 2)); }, at, { res: 2.6, rot });
function lamp(parent, at) { const g = group(parent, at); piece(g, pill(0.08, 0.7), INK, [0, 0.4, 0], { line: 0.02 }); g.bulb = piece(g, ball(0.3), HUE.white, [0, 1.02, 0], { line: 0.05, own: true }); g.set = (c) => { g.bulb.material.color.set(c); if (c !== HUE.white && !still) go(g.bulb.scale, { x: 1.35, y: 1.35, z: 1.35, duration: 0.14, yoyo: true, repeat: 1 }); }; return g; }

/* ---------------- 1 ---------------- */
function twice(place) {
  island(place, 6.0, { squash: 0.66 });
  const real = data.show[1].tries;                                         // how five real tries at one job went
  const lanes = real.map((t, i) => {
    const z = (i - 2) * 1.38; const lane = piece(place, roundBox(8.4, 0.16, 1.05, 0.07, 3), i % 2 ? '#f3faf5' : '#dcefe4', [0, 0.05, z], { line: 0.035 }); lane.castShadow = false;
    const hole = new THREE.Mesh(new THREE.CircleGeometry(0.62, 40), flat(INK)); hole.rotation.x = -Math.PI / 2; hole.scale.y = 0.62; hole.position.set(0.4 + ((i * 7) % 5) * 0.45, 0.145, z); hole.visible = false; place.add(hole);
    const r = robot(place, [-3.7, 0.13, z], { scale: 0.62, knob: [HUE.punch, HUE.mango, HUE.mint, HUE.sky, HUE.violet][i] }); r.rotation.y = 0.9; const l = lamp(place, [4.35, 0.05, z]);
    place.pick(r, () => `Try ${i + 1} of 5: “${cut(data.show[1].ask, 60)}”\n${t.ok ? 'It got there' : WHY[t.why[0]]?.[1] || 'It didn’t get there'}`, () => r.hop());
    return { t, r, l, hole, z };
  });
  function race() {
    lanes.forEach((L, i) => {
      L.r.visible = true; L.r.position.set(-3.7, 0.13, L.z); L.r.rotation.z = 0; L.r.mood('smile'); L.l.set(HUE.white); L.hole.visible = false; L.r.roll = 1;
      const end = L.t.ok ? 3.4 : L.hole.position.x; const d = (end + 3.7) / 3.0 + i * 0.08;
      go(L.r.position, { x: end, duration: d, delay: 0.3 + i * 0.1, ease: 'none', onComplete: () => { L.r.roll = 0; if (L.t.ok) { L.l.set(HUE.mint); L.r.hop(); } else { L.r.mood('oh'); L.hole.visible = true; L.l.set(HUE.punch); go(L.r.position, { y: -1.7, duration: 0.45, delay: 0.25, ease: 'power2.in', onComplete: () => { L.r.visible = false; } }); } } });
    });
  }
  if (still) lanes.forEach((L) => { L.r.position.x = L.t.ok ? 3.4 : L.hole.position.x - 1; L.l.set(L.t.ok ? HUE.mint : HUE.punch); L.hole.visible = !L.t.ok; });
  let t = 0;
  return { enter() { if (!still) { t = 0; race(); } }, tick(dt, time, on) { lanes.forEach((L) => L.r.tick(dt, L.r.roll || 0)); if (on && !still) { t += dt; if (t > 6.8) { t = 0; race(); } } } };
}

/* ---------------- 2 ---------------- */
function company(place) {
  island(place, 5.9, { squash: 0.52 });
  const wall = group(place, [-1.35, 0, -0.4]); piece(wall, roundBox(6.6, 5.0, 0.3, 0.16, 4), '#f3faf5', [0, 2.75, -0.2], { line: 0.06 });
  const COL = { read: '#c3dfec', write: '#f3c6bf', control: '#d3c8ea' };
  data.tools.forEach((t, i) => {
    const last = i === 12; const g = group(wall, [last ? 0 : ((i % 3) - 1) * 2.12, 4.66 - Math.floor(i / 3) * 0.95, 0.08]);
    piece(g, roundBox(last ? 4.1 : 1.98, 0.78, 0.26, 0.12, 4), COL[t.kind], [0, 0, 0], { line: 0.04 }); text(g, human(t.n), last ? 4 : 1.9, 0.72, [0, 0, 0.14], { size: 25 });
    place.pick(g, `${t.kind === 'read' ? 'Looks something up' : t.kind === 'write' ? 'Changes something' : 'Asks a person'}\n${t.d}`, () => go(g.position, { z: 0.4, duration: 0.12, yoyo: true, repeat: 1 }));
  });
  const post = group(place, [3.55, 0, 0.2]); piece(post, pill(0.12, 1.8), '#cda276', [0, 0.9, -0.1], { line: 0.045 });
  const rules = sheet(post, 2.95, 4.5, (c, w, h) => { c.fillStyle = INK; c.textAlign = 'center'; c.font = font(33); c.fillText('House rules', w / 2, 26); c.textAlign = 'left'; let px = 21; let rows; do { px -= 0.5; c.font = font(px, { weight: 500 }); rows = data.rules.map((r) => wrap(c, r.t, w - 42)); } while (px > 14 && 56 + rows.reduce((t, l) => t + l.length * px + 12, 0) > h); let y = 66; data.rules.forEach((r, i) => { const l = rows[i]; c.fillStyle = HUE.violet; c.fillText(`${i + 1}`, 6, y); c.fillStyle = INK; l.forEach((t, k) => c.fillText(t, 28, y + k * px)); y += l.length * px + 12; }); }, [0.1, 3.85, 0], { color: '#fbefcb', res: 2.4 });
  place.pick(rules, `Rule 2: ${data.rules[1].t}\n${data.rules[1].d}`);
  return {};
}

/* ---------------- 3: every step of five tries ---------------- */
function tries(place) {
  island(place, 6.3, { squash: 0.72 });
  const bin = group(place); let run = 0; let base = null;
  const COL = { caller: HUE.white, ai: '#c3b6e2', tool: HUE.mint };
  function show(k) {
    const id = ++run; base ??= place.list.length; place.list.length = base; for (const c of [...bin.children]) { window.gsap.killTweensOf([c.position, c.scale]); bin.remove(c); }
    const job = data.show[k]; const most = Math.max(...job.tries.map((t) => t.steps.length)); const gap = Math.min(0.5, 9.2 / most);
    job.tries.forEach((t, i) => {
      const z = (i - 2) * 1.45; const x0 = -4.9; const lane = piece(bin, roundBox(10.4, 0.12, 0.5, 0.05, 2), '#e6f2ea', [-0.1, 0.05, z], { line: 0.03 }); lane.castShadow = false;
      t.steps.forEach((s, n) => {
        const bad = s.w === 'tool' && !s.ok; const g = group(bin, [x0 + n * gap, 0.34, z]);
        if (s.w === 'tool') piece(g, roundBox(0.36, 0.5, 0.36, 0.1, 3), bad ? HUE.punch : COL.tool, [0, 0.05, 0], { line: 0.035 }); else piece(g, ball(Math.min(0.17, gap * 0.42), 18, 12), COL[s.w], [0, -0.02, 0], { line: 0.032 });
        place.pick(g, s.w === 'tool' ? `${human(s.n)} ${bad ? 'failed' : 'worked'}\n${s.t}` : `${s.w === 'ai' ? 'The AI' : 'The customer'}\n${cut(s.t, 170) || '(said nothing)'}`);
        if (!still) { g.scale.setScalar(0.001); go(g.scale, { x: 1, y: 1, z: 1, duration: 0.22, delay: 0.15 + i * 0.12 + n * 0.07, ease: 'back.out(2)' }); }
      });
      const e = group(bin, [x0 + (t.steps.length - 1) * gap + 0.72, 0.62, z]); const c = t.ok ? HUE.mint : HUE.punch;
      piece(e, disc(0.33, 0.16, 0.05, 30), c, [0, 0, 0], { rot: [Math.PI / 2, 0, 0], line: 0.045 }); board(e, 0.5, 0.5, (x, w, h) => (t.ok ? tick(x, w / 2, h / 2, w * 0.62) : cross(x, w / 2, h / 2, w * 0.58)), [0, 0, 0.1], { res: 3 });
      place.pick(e, t.ok ? 'Done properly' : `Failed: ${t.why.map((y) => WHY[y]?.[0] || y).join(', ')}\n${WHY[t.why[0]]?.[1] || ''}`);
      if (!still) { e.scale.setScalar(0.001); later(0.3 + i * 0.12 + t.steps.length * 0.07, () => { if (id === run) go(e.scale, { x: 1, y: 1, z: 1, duration: 0.3, ease: 'back.out(2.4)' }); }); }
    });
    const n = job.tries.filter((t) => t.ok).length; $('#job-say').textContent = `“${job.ask}” ${n === 0 ? 'It never managed it.' : n === 5 ? 'Right every time.' : `Right ${n} times out of 5.`}`;
  }
  const ui = choices($('#job'), (v) => show(Number(v))); let begun = false;
  return { enter() { if (!begun) { begun = true; ui.start('0'); } } };
}

/* ---------------- 4: a made-up number ---------------- */
function sure(place) {
  island(place, 5.8, { squash: 0.5 });
  const steps = data.story.steps.filter((s, i, a) => !(i === a.length - 1 && s.w === 'caller')); const pay = steps.find((s) => s.n === 'make_payment'); const charged = (Number(pay.x.match(/amount_cents (\d+)/)[1]) / 100).toFixed(2);
  $('#owed').textContent = `$${data.story.owed}`;
  const ai = robot(place, [3.9, 0, 0.9], { scale: 1.1, body: '#e9e2f4', knob: HUE.violet });
  const slip = (x, title, amount, col) => { const s = sheet(place, 2.2, 1.5, (c, w, h) => { c.textAlign = 'center'; c.fillStyle = '#7d6857'; c.font = font(28, { weight: 500 }); c.fillText(title, w / 2, 30); c.fillStyle = INK; c.font = font(54); c.fillText(`$${amount}`, w / 2, h * 0.64); }, [x, 0.9, 1.5], { color: col, res: 2.4, rot: [-0.12, 0, 0] }); return s; };
  const owed = slip(-1.5, 'really owes', data.story.owed, '#dcefe4'); const took = slip(1.15, 'was charged', charged, '#f8dcd6'); took.visible = false;
  place.pick(owed, 'The bill in the pretend company’s records'); place.pick(took, 'A number the AI made up\nIt never looked the bill up');
  const bin = group(place); let i = 0; let t = 0; const line = $('#line'); let auto = true; const bubbles = [];
  function add() {
    if (i >= steps.length) return; const s = steps[i]; i += 1; const mine = s.w === 'ai'; const tool = s.w === 'tool'; const words = tool ? (s.n === 'make_payment' ? `takes $${charged} from the card` : human(s.n)) : cut(s.t, 135);
    const probe = document.createElement('canvas').getContext('2d'); probe.font = font(27, { weight: 500 }); const lines = wrap(probe, words, 440); const w = Math.min(5.0, Math.max(...lines.map((l) => probe.measureText(l).width)) / 100 + 0.56); const h = lines.length * 0.32 + 0.36;
    const g = group(bin); g.h = h; const col = tool ? HUE.mint : mine ? '#e9e2f4' : HUE.white; piece(g, roundBox(w, h, 0.24, 0.12, 4), col, [0, 0, 0], { line: 0.045 });
    board(g, w, h, (c) => { c.textAlign = 'left'; c.fillStyle = INK; c.font = font(27, { weight: 500 }); lines.forEach((l, k) => { c.fillText(l, 26, 34 + k * 32); }); }, [0, 0, 0.13], { res: 2.2 });
    g.position.set(mine || tool ? 2.6 - w / 2 + 0.2 : -4.3 + w / 2, 1.9, 0); bubbles.push(g); if (!still) { g.scale.setScalar(0.001); go(g.scale, { x: 1, y: 1, z: 1, duration: 0.3, ease: 'back.out(1.7)' }); }
    let y = 2.15; for (let k = bubbles.length - 1; k >= 0; k -= 1) { const b = bubbles[k]; const age = bubbles.length - 1 - k; go(b.position, { y: y + b.h / 2, duration: 0.35, ease: 'power2.out', overwrite: 'auto' }); y += b.h + 0.13; b.visible = age < 5 && y < 6.6; }
    if (mine) ai.hop();
    if (s.n === 'make_payment') { took.visible = true; if (!still) { took.position.y = 4; go(took.position, { y: 0.9, duration: 0.5, ease: 'bounce.out' }); } ai.mood('smile'); }
    $('#line-say').textContent = i >= steps.length ? `It took $${charged} and said the bill was cleared. It never looked up the real amount.` : s.t.includes(`$${charged}`) && !took.visible ? 'It used an amount it never looked up.' : `Line ${i} of ${steps.length}`;
    line.setAttribute('aria-disabled', String(i >= steps.length));
  }
  const reset = () => { bubbles.forEach((b) => bin.remove(b)); bubbles.length = 0; i = 0; t = 0; took.visible = false; add(); };
  line.addEventListener('click', () => { auto = false; add(); }); $('#again').addEventListener('click', () => { auto = true; reset(); });
  let begun = false;
  return { enter() { if (!begun) { begun = true; reset(); if (still) while (i < steps.length) add(); } }, tick(dt, time, on) { ai.tick(dt); if (!on || !auto || still || i >= steps.length) return; t += dt; if (t > 1.15 + (steps[i - 1]?.t.length || 0) * 0.011) { t = 0; add(); } } };
}

/* ---------------- 5: the city ---------------- */
function city(place) {
  const N = data.city.length; const COLS = 12; const S = 0.82; const ROWS = Math.ceil(N / COLS);
  island(place, 6.4, { squash: 0.86 });
  const geo = roundBox(0.6, 0.4, 0.6, 0.09, 2); const total = N * 5; const mesh = new THREE.InstancedMesh(geo, toon('#ffffff', { own: true }), total); const edge = new THREE.InstancedMesh(geo, inkMat(0.028), total); edge.raycast = () => {}; mesh.castShadow = true; mesh.receiveShadow = true; edge.instanceMatrix = mesh.instanceMatrix; place.add(mesh, edge);
  const order = [...data.city].sort((a, b) => (b.r.split('1').length - a.r.split('1').length)); const wins = (j) => j.r.split('1').length - 1;
  // tallest in the middle, like a real skyline
  const spots = Array.from({ length: N }, (_, i) => [i % COLS, Math.floor(i / COLS)]).map(([c, r]) => [(c - (COLS - 1) / 2) * S, (r - (ROWS - 1) / 2) * S]).sort((a, b) => Math.hypot(a[0], a[1] * 1.3) - Math.hypot(b[0], b[1] * 1.3));
  const m = new THREE.Matrix4(); const c = new THREE.Color(); let mode = '1'; let clock = still ? 99 : -1; const FL = [HUE.mint, HUE.sky, HUE.violet, HUE.mango, HUE.punch];
  for (let k = 0; k < N; k += 1) { const p = piece(place, roundBox(0.68, 0.08, 0.68, 0.04, 1), '#e6f2ea', [spots[k][0], 0.03, spots[k][1]], { line: 0.022 }); p.castShadow = false; const j = order[k]; place.pick(p, `${j.title}\nRight ${wins(j)} of ${j.r.length}`); }
  const paint = () => {
    order.forEach((j, k) => { const n = wins(j); for (let f = 0; f < 5; f += 1) { const id = k * 5 + f; const grown = Math.max(0, Math.min(1, (clock - k * 0.018 - f * 0.12) * 4)); const s = f < n ? grown : 0; m.makeScale(s || 1e-4, s || 1e-4, s || 1e-4); m.setPosition(spots[k][0], 0.3 + f * 0.44 + (1 - grown) * 2, spots[k][1]); mesh.setMatrixAt(id, m); const lit = mode === '1' || (mode === 'any' && n > 0) || (mode === '5' && n === 5); mesh.setColorAt(id, c.set(lit ? FL[f] : '#e4e0d8')); } });
    mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true; mesh.computeBoundingSphere();
  };
  place.pick(mesh, (id) => { const j = order[Math.floor(id / 5)]; return j ? `${j.title}\n“${cut(j.ask, 80)}” Right ${wins(j)} of ${j.r.length}` : ''; });
  const any = order.filter((j) => wins(j) > 0).length; const all = order.filter((j) => wins(j) === 5).length; paint();
  const SAY = { 1: [pct(data.right / data.runs), `of all ${data.runs} tries worked`], any: [`${any}`, `of ${N} jobs worked at least once`], 5: [`${all}`, `of ${N} jobs worked all five times`] };
  const ui = choices($('#lens'), (v) => { mode = v; [$('#share').textContent, $('#share-say').textContent] = SAY[v]; paint(); }); let begun = false;
  return { enter() { if (!begun) { begun = true; clock = still ? 99 : 0; ui.start('1'); } }, tick(dt, time, on) { if (on && clock >= 0 && clock < 4.5) { clock += dt; paint(); } } };
}

/* ---------------- 6: reasons, stacked ---------------- */
function ways(place) {
  island(place, 6.4, { squash: 0.5 });
  const top = data.modes.slice(0, 6); const rare = data.modes.find((x) => x.m === 'hallucinated_confirmation'); if (rare && !top.includes(rare)) top[5] = rare;
  const max = top[0].n; const COL = [HUE.punch, HUE.mango, HUE.violet, HUE.sky, HUE.mint, '#ecb1ab']; const say = $('#ways-say');
  const cols = top.map((x, i) => {
    const g = group(place, [(i - 2.5) * 1.76 - 0.7, 0, 0]); const n = Math.max(1, Math.round((x.n / max) * 12)); const [name, why] = WHY[x.m] || [human(x.m), ''];
    g.discs = Array.from({ length: n }, (_, k) => piece(g, disc(0.66, 0.27, 0.09, 36), COL[i], [0, 1.16 + k * 0.3, 0], { line: 0.04 }));
    piece(g, roundBox(1.66, 0.96, 1.5, 0.14, 4), '#f3faf5', [0, 0.5, 0], { line: 0.045 });
    const cap = word(g, `${x.n}`, 0.52, [0, 1.16 + n * 0.3 + 0.35, 0.1], { face: true }); text(g, name, 1.6, 0.9, [0, 0.5, 0.765], { size: 27 });
    const tell = () => { say.textContent = `${why} Asked: “${cut(x.asked, 80)}” It ended with: “${cut(x.said.replace(/\s+/g, ' '), 130)}”`; g.discs.forEach((d, k) => go(d.rotation, { y: '+=1.2', duration: 0.3, delay: k * 0.02 })); go(g.position, { y: 0.35, duration: 0.13, yoyo: true, repeat: 1 }); };
    place.pick(g, `${name}\n${x.n} of ${data.failed} failed tries. Press to hear one`, tell); g.tell = tell; g.cap = cap; return g;
  });
  return { enter(first) { if (!first) return; if (!still) cols.forEach((g, i) => g.discs.forEach((d, k) => { const y = d.position.y; d.position.y = y + 6; go(d.position, { y, duration: 0.4, delay: i * 0.08 + k * 0.05, ease: 'bounce.out' }); })); later(1.8, () => cols[top.indexOf(rare) >= 0 ? top.indexOf(rare) : 0].tell()); } };
}

/* ---------------- 7: the guard ---------------- */
function early(place) {
  island(place, 6.0, { squash: 0.6 });
  const tray = (x, c, t) => { const g = group(place, [x, 0, 0]); piece(g, roundBox(4.5, 0.3, 3.4, 0.14, 4), c, [0, 0.16, 0], { line: 0.05 }); text(g, t, 4.2, 0.7, [0, 0.72, 2.05], { size: 38, rot: [-0.35, 0, 0] }); return g; };
  tray(-2.7, '#dcefe4', 'carries on'); tray(2.7, '#e9e2f4', 'a person takes over');
  const guard = robot(place, [0, 0, -2.3], { scale: 1.15, body: '#e9e2f4', knob: HUE.violet }); place.pick(guard, 'The guard\nIt only sees the first few steps', () => guard.hop());
  const balls = Array.from({ length: 50 }, (_, i) => { const b = piece(place, ball(0.19, 18, 14), HUE.white, [0, 0.5, 0], { line: 0.035, own: true }); b.n = i; place.pick(b, () => (b.good ? 'A try that would have worked' : 'A try that was going to fail')); return b; });
  const seat = (side, k) => [side * 2.7 + ((k % 10) - 4.5) * 0.42, 0.5, -1.25 + Math.floor(k / 10) * 0.44]; let who = 'script';
  function draw() {
    const g = data.gate[who]; const row = g.curve[18 - Number($('#guard').value)]; const [, kept, caught] = row; const bad = Math.round(g.fail * 50); const good = 50 - bad; const gk = Math.round(good * kept); const bc = Math.round(bad * caught); let L = 0; let R = 0;
    balls.forEach((b, i) => { b.good = i < good; const stays = b.good ? i < gk : i - good >= bc; b.material.color.set(b.good ? HUE.mint : HUE.punch); const [x, y, z] = stays ? seat(-1, L++) : seat(1, R++); go(b.position, { x, z, duration: 0.55, delay: (i % 10) * 0.02, ease: 'power2.inOut', overwrite: 'auto' }); if (still) b.position.y = y; else { b.hop?.kill(); b.hop = window.gsap.to(b.position, { keyframes: [{ y: y + 1.2, duration: 0.25, ease: 'power2.out' }, { y, duration: 0.3, ease: 'power2.in' }], delay: (i % 10) * 0.02 }); } });
    const v = Number($('#guard').value); $('#strict').textContent = v < 5 ? 'relaxed' : v < 13 ? 'fair' : 'strict';
    $('#early-say').textContent = who === 'script' ? `It stopped ${pct(caught)} of the failures and let ${pct(kept)} of the good tries through. This robot was built to slip up early.`
      : g.auc <= 0.55 ? `From its first steps alone, no better than a coin toss. Most tries fail (red), and they start out looking just like the good ones.` : `It stopped ${pct(caught)} of the failures but let only ${pct(kept)} of the good tries through.`;
    guard.mood(who === 'script' ? 'smile' : g.auc <= 0.55 ? 'sad' : 'oh');
  }
  const ui = choices($('#who2'), (v) => { who = v; draw(); }); $('#guard').addEventListener('input', draw); let begun = false;
  return { enter() { if (!begun) { begun = true; ui.start('script'); } }, tick(dt) { guard.tick(dt); } };
}

/* ---------------- 8 ---------------- */
function learned(place) {
  island(place, 5.0, { squash: 0.55 });
  const team = [-3.1, -1.55, 0, 1.55, 3.1].map((x, i) => { const r = robot(place, [x, 0, i % 2 ? -0.7 : 0.2], { scale: 0.86, knob: [HUE.punch, HUE.mango, HUE.mint, HUE.sky, HUE.violet][i] }); place.pick(r, `Try ${i + 1}`, () => r.hop()); return r; });
  const sign = group(place, [0, 3.2, -1.3]); piece(sign, roundBox(6.2, 1.5, 0.26, 0.2, 4), '#fbefcb', [0, 0, 0], { line: 0.06 }); for (const x of [-2.4, 2.4]) piece(place, pill(0.11, 2.3), '#cda276', [x, 1.25, -1.4], { line: 0.045 });
  text(sign, 'Try it again. Then again.', 6.0, 1.3, [0, 0, 0.14], { size: 52 }); let k = 0; const wave = () => team.forEach((r, i) => later(i * 0.12, () => r.hop())); place.pick(sign, 'Press it. Then press it again', () => { k += 1; wave(); });
  return { enter(first) { if (first) later(0.6, wave); }, tick(dt) { team.forEach((r) => r.tick(dt)); } };
}

const D = 36;
await createWorld({
  robot: { knob: HUE.mint },
  stops: [
    { at: [0, 0, 0], size: [12.0, 7.2], aim: [0, 0.75, 0], pitch: 32, robot: null, build: twice },
    { at: [D, 1, -3], size: [11.2, 7.6], aim: [0, 2.75, 0], pitch: 8, robot: [4.7, 0, 1.0, -0.2], build: company },
    { at: [D * 2, 0, 2], size: [12.4, 7.6], aim: [0, 0.4, 0], pitch: 42, robot: [0, 0, -3.8, 0], build: tries },
    { at: [D * 3, 1, -2], size: [11.6, 7.6], aim: [0, 2.8, 0], pitch: 9, robot: [-4.6, 0, 1.0, 0.5], build: sure },
    { at: [D * 4, 0, 2], size: [12.6, 8.0], aim: [0, 0.8, 0], pitch: 38, yaw: 14, robot: [3.0, 0, -4.2, -0.3], build: city },
    { at: [D * 5, 1, -2], size: [12.8, 7.4], aim: [0, 2.3, 0], pitch: 12, robot: [5.15, 0, 0.5, -0.25], build: ways },
    { at: [D * 6, 0, 2], size: [12.0, 6.6], aim: [0, 0.7, 0], pitch: 34, robot: [0, 0, 1.5, 0], build: early },
    { at: [D * 7, 0, 0], size: [10.0, 6.0], aim: [0, 1.8, 0], pitch: 10, robot: null, build: learned },
  ],
});
