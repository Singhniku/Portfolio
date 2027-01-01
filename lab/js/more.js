/* All 93 jobs as a garden, the calls that went wrong in glass tubes, and the gate to a person. */
import { space } from '../../projects/kit/space.js';
import { h, chips, swap, narrow, pct, STILL } from '../../projects/kit/dom.js';
import { MODEL_CHIPS, KINDS, LABELS, has, did, loadJob, loadRisk, openCall } from './calls.js';
import { callStrip } from './parts.js';
import { crew, person, swarm, slab, pad, spot, pointer, staged, piece, group, roundBox, disc, ball, pill, ring, flat, THREE, HUE, MODEL_HUE, ease, pop } from './crew.js';

const clamp = (x) => Math.max(0, Math.min(1, x));
const note = (i, k = 1) => { const x = Math.sin(i * 12.9898 * k) * 43758.5453; return x - Math.floor(x); };   // the same small scatter every time

/* ---------------- the garden ---------------- */
const PLOTS = { wide: [[1, -2.85, -1.95, 12], [4, 5.95, -1.95, 5], [0, -5.6, 1.75, 6], [2, 0.4, 1.75, 6], [3, 5.5, 1.75, 4]], small: [[1, 0, -5.6, 9], [0, 0, -2.0, 9], [2, 0, 0.75, 9], [4, 0, 3.5, 9], [3, 0, 6.25, 9]] };
const BLOOM = [HUE.sky, '#e89a96', HUE.violet, HUE.mango, '#ef9fbd'];
export function garden(root, page, data) {
  let model = 2; let S3; const score = (j, m = model) => data.models[m].byJob[j].filter((c) => c.right).length;
  const holder = h('div', { class: 'stage3', style: '--space-p:560px' }); const sum = h('p', { class: 'sum', 'aria-live': 'polite' }); const list = h('div');
  const tell = () => {
    const some = data.jobs.filter((j) => score(j.id)).length; const all = data.jobs.filter((j) => score(j.id) === 5).length;
    swap(sum, h('span', null, h('b', null, some), ` of 93 jobs went right at least once`), h('span', null, h('b', null, all), ' went right all five times'));
    swap(list, KINDS.map(([name], k) => [h('b', null, name), h('div', { class: 'tiles' }, data.jobs.filter((j) => j.kind === k).map((j) => h('button', { type: 'button', class: score(j.id) ? 'some' : '', title: j.title, 'aria-label': `${j.title}: ${score(j.id)} of 5 right`, onclick: () => openCall(j.id, model) }, score(j.id))))]));
  };
  root.append(h('div', { class: 'board' }, h('div', { class: 'bar' }, chips(MODEL_CHIPS, model, (m) => { model = m; tell(); S3.grow(); }, 'Model')), holder, sum),
    h('details', { class: 'hood' }, h('summary', null, 'The same jobs as a list'), h('p', { class: 'muted' }, 'The number is how many of the five tries went right. Press a job to watch it.'), list));
  staged((small) => {
    const S = space(holder, { alt: 'A garden with five beds, one for each kind of job, and a flower for each of the 93 jobs. A flower has one petal for every try that went right.', height: 450, shadow: 11, fov: 18, ...(small ? { wide: 9.4, high: 13.6, look: [0, 0.5, -0.1], from: [0, 15, 11] } : { wide: 18.2, high: 7.6, look: [0, 0.75, 0.25], from: [0, 9, 13] }) });
    const W = S.scene; const at = pointer(S); const dx = 0.92; const dz = 0.86; slab(W, small ? 9.2 : 18, small ? 16.4 : 8.4, { top: '#e3ecd2', side: '#cdb08f' });
    const place = [];
    for (const [k, cx, cz, cols] of PLOTS[small ? 'small' : 'wide']) {
      const jobs = data.jobs.filter((j) => j.kind === k); const rows = Math.ceil(jobs.length / cols); const w = cols * dx + 0.2; const d = rows * dz + 0.2;
      piece(W, roundBox(w, 0.3, d, 0.12, 3), '#e2b98a', [cx, 0.14, cz]); piece(W, roundBox(w - 0.3, 0.12, d - 0.3, 0.05, 2), '#b8977b', [cx, 0.27, cz], { line: 0 });
      jobs.forEach((j, i) => { const r = Math.floor(i / cols); const inRow = Math.min(cols, jobs.length - r * cols); place[j.id] = [cx + ((i % cols) - (inRow - 1) / 2) * dx + (note(i) - 0.5) * 0.16, cz + (r - (rows - 1) / 2) * dz + (note(i, 2) - 0.5) * 0.14]; });
      S.label(spot(W, [cx, 0.05, cz + d / 2 + 0.16]), KINDS[k][0], { up: 0 });
    }
    const stems = swarm(W, new THREE.CylinderGeometry(0.035, 0.045, 1, 8), 93, { color: '#6f9e63', line: 0.02 }); const leaves = swarm(W, ball(0.13, 10, 8), 186, { color: '#86b074', line: 0.018, shadow: false });
    const hearts = swarm(W, ball(0.13, 14, 10), 93, { line: 0.026 }); const petals = swarm(W, ball(0.19, 14, 10), 465, { line: 0.026 }); const pads = swarm(W, new THREE.BoxGeometry(0.8, 1.7, 0.8), 93, { line: 0, shadow: false }); pads.mesh.visible = false;
    data.jobs.forEach((j) => pads.put(j.id, place[j.id][0], 0.9, place[j.id][1]));
    const tilt = new THREE.Euler(small ? -0.75 : -0.45, 0, 0); const v = new THREE.Vector3();
    const draw = (j, n, tries, k) => {            // a flower with n petals, k from 0 (nothing) to 1 (grown)
      const [x, z] = place[j]; const tall = (n ? 0.5 + n * 0.3 : 0.2) * Math.max(0.05, k); const y = 0.3 + tall; const open = Math.max(0, k);
      stems.put(j, x, 0.3 + tall / 2, z, { sy: tall, sx: 1, sz: 1 });
      for (const s of [0, 1]) if (n) leaves.put(j * 2 + s, x + (s ? 0.13 : -0.13), 0.3 + tall * (s ? 0.3 : 0.42), z, { rz: s ? 0.5 : -0.5, sx: open, sy: open * 0.4, sz: open * 0.6 }); else leaves.hide(j * 2 + s);
      hearts.tint(j, n ? '#f6d77c' : '#9dbb86'); hearts.put(j, x, y, z, { s: (n ? 1 : 0.8) * open, sy: (n ? 1 : 1.15) * open });
      for (let p = 0; p < 5; p += 1) {
        if (!n) { petals.hide(j * 5 + p); continue; }
        const a = Math.PI / 2 - (p * Math.PI * 2) / 5; const ok = tries[p].right; const r = ok ? 0.245 : 0.16; v.set(Math.cos(a) * r, Math.sin(a) * r, 0).applyEuler(tilt);
        petals.tint(j * 5 + p, ok ? BLOOM[data.jobs[j].kind] : '#9dbb86'); petals.put(j * 5 + p, x + v.x * open, y + v.y * open, z + v.z * open, { rx: tilt.x, rz: a, sx: (ok ? 1 : 0.34) * open, sy: (ok ? 0.82 : 0.26) * open, sz: (ok ? 0.42 : 0.3) * open });
      }
    };
    const bot = crew(W, 1, { scale: 0.78 }); const can = group(W); piece(can, disc(0.26, 0.38, 0.05, 20), HUE.sky, [0, 0, 0], { line: 0.035 }); piece(can, pill(0.05, 0.36, 4, 10), HUE.sky, [0.34, 0.06, 0], { line: 0.03, rot: [0, 0, -0.85] }); piece(can, ring(0.17, 0.035, 20), HUE.sky, [-0.22, 0.05, 0], { line: 0.02 });
    const drops = swarm(W, ball(0.055, 8, 6), 9, { color: HUE.sky, line: 0.012, shadow: false });
    const X0 = small ? -3.5 : -7.5; const X1 = small ? 3.3 : 6.9; const Z = small ? 7.9 : 3.72; let was = new Array(93).fill(-1); let goal = []; let walk = STILL ? 2 : 0; let shown = new Array(93).fill(-9); let dir = 1;
    const now = () => data.jobs.map((j) => model);
    const grow = () => { was = goal.length ? [...goal] : was; goal = now(); shown.fill(-9); bot.paint(MODEL_HUE[model]); dir = walk >= 1 ? -dir : dir; walk = STILL ? 2 : 0; S.draw(); };
    S.tick((dt, t) => {
      walk = Math.min(2, walk + dt / 2.6); const k = clamp(walk); const e = k < 1 ? k : 1; const bx = dir > 0 ? X0 + (X1 - X0) * e : X1 - (X1 - X0) * e; const busy = walk < 1;
      const r = bot[0]; r.position.set(bx, 0, Z); r.rotation.y = ease(r.rotation.y, busy ? dir * 1.1 : 0, dt || 1, 8); r.hold(1, 0.5, 0.75, 0.75); r.tick(dt, busy ? 1 : 0); can.position.set(bx + (busy ? dir * 0.72 : 0.42), 0.72 + Math.sin(t * 9) * (busy ? 0.03 : 0), Z + (busy ? 0.25 : 0.62)); can.rotation.set(0, dir > 0 || !busy ? 0 : Math.PI, busy ? -0.5 : 0);
      for (let i = 0; i < 9; i += 1) { const q = (t * 1.6 + i / 9) % 1; if (busy) drops.put(i, can.position.x + dir * (0.5 + q * 0.25 + note(i) * 0.1), 0.72 * (1 - q * q), can.position.z + (note(i, 3) - 0.5) * 0.3); else drops.hide(i); }
      data.jobs.forEach(({ id }) => {
        const x = place[id][0]; const pass = (dir > 0 ? x - X0 : X1 - x) / (X1 - X0); const a = STILL ? 9 : (walk - pass) * 2.6; const s = a <= 0 ? -1 : a < 0.9 ? a : 1; if (shown[id] === s) return; shown[id] = s;
        if (s < 0.25) { if (was[id] < 0) draw(id, 0, null, s < 0 ? 0.6 : 0.6 - s); else draw(id, score(id, was[id]), data.models[was[id]].byJob[id], s < 0 ? 1 : 1 - s * 3.4); } else draw(id, score(id, goal[id]), data.models[goal[id]].byJob[id], s === 1 ? 1 : pop((s - 0.25) / 0.65));
      });
      bot.sync();
    });
    const job = () => at.which(pads.mesh);
    S.pick(pads.mesh, () => { const j = job(); return j < 0 ? 'Open a job' : `${data.jobs[j].title}. ${score(j)} of 5 right. Press to watch.`; }, () => { const j = job(); openCall(j < 0 ? 0 : j, model); });
    S3 = { grow }; grow(); return S;
  });
  tell();
}

/* ---------------- the tubes ---------------- */
const LAYER = [[0, 0], ...Array.from({ length: 6 }, (_, i) => [Math.cos(i * 1.0472) * 0.225, Math.sin(i * 1.0472) * 0.225]), ...Array.from({ length: 12 }, (_, i) => [Math.cos(i * 0.5236) * 0.45, Math.sin(i * 0.5236) * 0.45])];
export function tubes(root, page, data) {
  let model = 2; let label = 0; let call = null; let S3; const inTube = (l, m = model) => data.models[m].calls.filter((c) => has(c, l));
  const holder = h('div', { class: 'stage3', style: '--space-p:500px' }); const about = h('div', { 'aria-live': 'polite' }); const pickers = h('div');
  const choose = async (l, c) => {
    label = l; const all = inTube(l); call = c || all[0]; picks(); S3?.paint(); const mine = call; const [name, what] = LABELS[l];
    const more = h('button', { class: 'btn quiet', type: 'button', onclick: () => choose(l, all[(all.indexOf(call) + 1 + Math.floor(Math.random() * Math.max(1, all.length - 1))) % all.length]) }, 'Another call');
    const head = h('div', { class: 'bar', style: 'margin:var(--space) 0 0' }, h('div', null, h('h3', { style: 'margin:0' }, `${name}: ${all.length} of ${data.models[model].calls.length - data.models[model].right} failed calls`), what), more);
    const body = h('div', null, callStrip(data, call)); swap(about, head, body);
    try {
      const own = (await loadJob(call.job))[model][call.trial]; if (mine !== call) return; const t = own.places[l]; const s = own.steps.filter((x) => x.who !== 'u')[t];
      swap(body, callStrip(data, call, { now: t, note: `Turn ${t + 1}. ${s.who === 't' ? `${did(s)}. The tool answered: “${s.text}”` : `The robot said: “${s.text}”`}` }));
    } catch { /* the strip already shows the call without its words */ }
  };
  const tight = () => holder.clientWidth < 940;                 // too narrow for a name under each tube, so the names become buttons
  const picks = () => swap(pickers, narrow() ? h('select', { 'aria-label': 'What went wrong', style: 'width:100%;margin-top:var(--space)', onchange: (e) => choose(Number(e.target.value)) }, LABELS.map((l, i) => h('option', { value: i, selected: i === label }, `${l[0]}: ${inTube(i).length}`))) : tight() ? chips(LABELS.map((l, i) => [i, `${l[2]}: ${inTube(i).length}`]), label, (l) => choose(Number(l)), 'What went wrong') : null);
  new ResizeObserver(() => { picks(); S3?.names(); }).observe(holder);
  root.append(h('div', { class: 'board' }, h('div', { class: 'bar' }, chips(MODEL_CHIPS, model, (m) => { model = m; S3.fill(); choose(label); }, 'Model')), holder, h('div', { class: 'kinds' }, pickers), about));
  staged((small) => {
    const S = space(holder, { alt: 'Eleven glass tubes, one for each way a call went wrong. Each ball is one real call.', height: 460, shadow: 11, fov: 14, ...(small ? { wide: 9.5, high: 13.6, look: [0, 5.9, 0], from: [0, 8, 22] } : { wide: 17.6, high: 7.4, look: [0, 1.95, 0], from: [0, 5.2, 18] }) });
    const W = S.scene; const at = pointer(S); const TALL = 4;
    const spotOf = (l) => (small ? (l < 6 ? [(l - 2.5) * 1.54, 6.4] : [(l - 8) * 1.54, 0.35]) : [(l - 5) * 1.56, 0.35]);
    for (const [y, w] of small ? [[6.4, 9.4], [0.35, 8]] : [[0.35, 17.4]]) { piece(W, roundBox(w, 0.42, 2, 0.18, 4), '#e2b98a', [0, y - 0.24, 0]); piece(W, roundBox(w, 0.16, 0.16, 0.06, 2), '#e2b98a', [0, y + 3.3, -0.86], { line: 0.035 }); for (const x of [-w / 2 + 0.1, w / 2 - 0.1]) piece(W, roundBox(0.18, 3.5, 0.18, 0.07, 2), '#e2b98a', [x, y + 1.6, -0.86], { line: 0.035 }); }
    const shape = disc(0.6, TALL + 0.3, 0.26, 36);
    const back = swarm(W, shape, 11, { mat: flat('#fbf4ea', { side: THREE.BackSide }), line: 0.06, shadow: false }); const front = swarm(W, shape, 11, { mat: flat('#ffffff', { transparent: true, opacity: 0.2, depthWrite: false }), line: 0, shadow: false }); front.mesh.renderOrder = 3; front.mesh.raycast = () => {};
    const balls = swarm(W, ball(0.112, 12, 8), 1260, { line: 0.02, shadow: false }); let who = []; let t0 = 0; let settled = false; const counts = []; const names = [];
    for (let l = 0; l < 11; l += 1) {
      const [x, y] = spotOf(l); back.put(l, x, y + TALL / 2 + 0.15, 0); front.put(l, x, y + TALL / 2 + 0.15, 0); counts.push(S.label(spot(W, [x, y, 0.6]), '0', { up: 0 }));
      if (!small) { const n = S.label(spot(W, [x, -0.55, 1]), LABELS[l][2], { up: 0, kind: 'wide' }); Object.assign(n.el.style, { maxWidth: '5.25rem', padding: '.1rem .2rem' }); names.push(n); }
      S.pick(pad(W, 1.4, TALL + 0.4, 1, [x, y + TALL / 2, -0.4]), () => `${LABELS[l][0]}: ${inTube(l).length}`, () => choose(l));
    }
    const paint = () => { who.forEach(([l, c], i) => balls.tint(i, c === call ? '#4a3a2e' : l === label ? '#dc6f68' : '#efb9b2')); names.forEach((n, l) => n.el.classList.toggle('bad', l === label)); S.draw(); };
    const fill = () => { who = []; for (let l = 0; l < 11; l += 1) { const all = inTube(l); counts[l].text(String(all.length)); all.forEach((c, n) => who.push([l, c, n])); } for (let i = who.length; i < 1260; i += 1) balls.hide(i); t0 = 0; settled = false; paint(); };
    S.tick((dt) => {
      if (settled) return; t0 = STILL ? 99 : t0 + dt; let moving = false;
      who.forEach(([l, , n], i) => { const q = n % 19; const f = Math.floor(n / 19); const [x, y] = spotOf(l); const a = clamp((t0 - f * 0.055 - note(i) * 0.1) / 0.42); if (a < 1) moving = true; const turn = f % 2 ? 0.26 : 0; const [px, pz] = LAYER[q]; const top = y + 0.28 + f * 0.188;
        balls.put(i, x + px * Math.cos(turn) - pz * Math.sin(turn), top + (1 - a * a) * (TALL + 1.4 - f * 0.2), px * Math.sin(turn) + pz * Math.cos(turn), { s: a > 0 ? 1 : 0 }); });
      settled = !moving;
    });
    S.pick(balls.mesh, () => { const i = at.which(balls.mesh); return i < 0 ? 'Another call' : `${LABELS[who[i][0]][0]}. ${data.jobs[who[i][1].job].title}, try ${who[i][1].trial + 1}.`; }, () => { const i = at.which(balls.mesh); if (i >= 0) choose(who[i][0], who[i][1]); else choose(label, inTube(label)[Math.floor(Math.random() * inTube(label).length)]); });
    S3 = { fill, paint, names() { names.forEach((n) => n.show(!tight())); S.draw(); } }; fill(); S3.names(); return S;
  });
  choose(0);
}

/* ---------------- the gate ---------------- */
export async function gate(root, page, data) {
  const risk = await loadRisk(); let model = 2; let by = 'steps'; let S3; let cut = 6; let order = []; let call = null;
  const calls = () => data.models[model].calls; const size = () => (narrow() ? [15, 31] : [31, 15]);
  const sort = () => { const r = by === 'toss' ? null : risk[model][`${by}3`].risk; const tie = calls().map((c, i) => (r ? note(i, 1.7) : Math.random())); order = calls().map((_, i) => i).sort((a, b) => (r ? r[a] - r[b] : 0) || tie[a] - tie[b]); };
  const holder = h('div', { class: 'stage3', style: '--space-p:420px' }); const slide = h('input', { type: 'range', min: 0, value: 0, 'aria-label': 'How many calls go to a person', oninput: () => { cut = Number(slide.value); tell(); S3.draw(); } }); const how = h('span');
  const box = (title, color) => { const n = h('span', { class: 'big' }); const fill = h('i', { style: `background:${color}` }); const line = h('u'); const t = h('span', { class: 'muted' }); return { el: h('div', { class: 'pair' }, h('b', null, title), n, h('div', { class: 'track', 'aria-hidden': 'true' }, fill, line), t), set(a, b, random) { n.textContent = `${a} of ${b}`; fill.style.width = pct(a / b); line.style.left = pct(random); t.textContent = `The line marks what a coin toss gets: about ${Math.round(random * b)}.`; } }; };
  const caught = box('Bad calls caught', 'var(--human)'); const lost = box('Good calls taken from the robot', 'var(--pass)'); const verdict = h('p', { class: 'verdict', 'aria-live': 'polite' }); const strip = h('div');
  const say = () => {
    if (by === 'toss') return 'A coin toss sorts the calls at random. Press it again for another toss.';
    const { auc, low } = risk[model][`${by}3`]; const n = Math.round(auc * 100); const pair = `Shown one bad call and one good call, it points to the bad one ${n} times in 100. A coin toss gets 50`;
    if (by === 'task') return `${pair}. Most of that is knowing which jobs are hard.`;
    return low > 0.5 ? `${pair}. That helps a little, but it’s too weak to rely on.` : `${pair}, so the score is no real help here.`;
  };
  const tell = () => {
    const [cols, rows] = size(); slide.max = cols; slide.value = cut; const over = cut * rows; const gone = order.slice(465 - over); const good = calls().filter((c) => c.right).length; const g = gone.filter((i) => calls()[i].right).length;
    how.textContent = `${over} of 465 go to a person`; caught.set(over - g, 465 - good, over / 465); lost.set(g, good, over / 465); verdict.textContent = say();
  };
  const again = () => { sort(); tell(); call = null; swap(strip); S3?.arrange(); };
  const sorters = chips([['steps', 'The first three steps'], ['task', 'Steps and the kind of job'], ['toss', 'A coin toss']], by, (v) => { by = v; again(); }, 'What sorts the calls');
  root.append(h('div', { class: 'board' }, h('div', { class: 'bar' }, chips(MODEL_CHIPS, model, (m) => { model = m; again(); }, 'Model'), h('div', { class: 'pickjob' }, h('b', null, 'Sorted by'), sorters)), holder, h('div', { class: 'under' }, h('label', null, how, slide)), h('div', { class: 'pairs' }, caught.el, lost.el), verdict, strip));
  sort();
  staged((small) => {
    const [cols, rows] = size(); cut = Math.round(cols * 0.2);
    const S = space(holder, { alt: 'Every call in order of risk. A gate splits them: the riskier side goes to a person, and the rest stays with the robot.', height: 420, turn: 0, shadow: 11, fov: 18, ...(small ? { wide: 10.6, high: 13.4, look: [0, 0.3, 0], from: [0, 16, 9] } : { wide: 18.8, high: 7.4, look: [0, 0.5, 0], from: [0, 10.5, 14] }) });
    const W = S.scene; const at = pointer(S); const dx = small ? 0.56 : 0.45; const dz = small ? 0.4 : 0.42; const gap = small ? 0.55 : 0.95; const deep = rows * dz; const x0 = -((cols - 1) * dx + gap) / 2; const zTop = small ? 0.4 : 0;
    slab(W, small ? 10.4 : 18.6, deep + (small ? 3.4 : 1.7), { at: [0, 0, small ? -0.7 : 0] });
    const carpet = new THREE.Mesh(new THREE.PlaneGeometry(1, deep + 0.5), flat('#d9cff2')); carpet.rotation.x = -Math.PI / 2; carpet.position.set(0, 0.012, zTop); W.add(carpet);
    const right = swarm(W, ball(small ? 0.2 : 0.19, 14, 10), 465, { color: '#5fae8d', line: 0.025 }); const wrong = swarm(W, roundBox(0.25, 0.25, 0.25, 0.05, 2), 465, { color: '#e07a73', line: 0.022 });
    const arch = group(W); const tallness = small ? 0.9 : 1.5; for (const s of [-1, 1]) piece(arch, roundBox(0.3, tallness, 0.3, 0.12, 3), HUE.violet, [0, tallness / 2, zTop + s * (deep / 2 + 0.3)]); piece(arch, roundBox(0.34, 0.34, deep + 0.96, 0.15, 3), HUE.violet, [0, tallness, zTop]); const handle = S.label(spot(arch, [0, tallness, zTop + deep / 2 + 0.3]), 'Drag me', { up: small ? 0.5 : 0.55 });
    const bot = crew(W, 1, { scale: small ? 0.8 : 0.95 }); const end = small ? [4, -deep / 2 - 0.9] : [8.55, -0.2]; bot[0].position.set(-end[0], 0, end[1]); bot[0].rotation.y = small ? 0 : 0.5; const human = person(W, [end[0], 0, end[1]], { scale: small ? 0.74 : 0.9 }); human.rotation.y = small ? 0 : -0.5;
    S.pick(human, 'A person takes the calls on this side.'); S.pick(pad(W, 1.4, 2, 1.2, [-end[0], 1, end[1]]), 'The robot keeps the calls on this side.');
    const spots = Array.from({ length: 465 }, () => ({ x: 0, z: 0, hop: 1, over: false })); let gx = 0; let rank = [];
    const goalX = (r) => { const c = Math.floor(r / rows); return x0 + c * dx + (c >= cols - cut ? gap : 0); }; const goalZ = (r) => zTop + ((r % rows) - (rows - 1) / 2) * dz;
    const arrange = (jump) => { rank = []; order.forEach((i, r) => { rank[i] = r; }); calls().forEach((c, i) => { const p = spots[i]; (c.right ? wrong : right).hide(i); if (jump) { p.x = goalX(rank[i]); p.z = goalZ(rank[i]); } else p.hop = 0; (c.right ? right : wrong).tint(i, c.right ? '#5fae8d' : '#e07a73'); }); bot.paint(MODEL_HUE[model]); S.draw(); };
    S.tick((dt) => {
      const d = STILL ? 9 : dt; const g = x0 + (cols - cut) * dx - dx / 2 + gap / 2; gx = ease(gx, g, d || 1, 14); arch.position.x = gx; const edge = small ? 5 : 7.75; carpet.scale.x = Math.max(0.01, edge - gx); carpet.position.x = (edge + gx) / 2;
      calls().forEach((c, i) => { const p = spots[i]; const X = goalX(rank[i]); const Z = goalZ(rank[i]); const over = rank[i] >= 465 - cut * rows; if (over !== p.over) { p.over = over; if (p.hop >= 1) p.hop = 0; } p.hop = Math.min(1, p.hop + d * 2.6); p.x = ease(p.x, X, d || 1, 9); p.z = ease(p.z, Z, d || 1, 9);
        (c.right ? right : wrong).put(i, p.x, 0.15 + (c.right ? 0.04 : 0) + Math.sin(p.hop * Math.PI) * 0.5, p.z, { s: c === call ? 1.7 : 1, ry: c.right ? 0 : note(i) * 0.5 }); });
      bot[0].look.set(0.8, -0.3); bot[0].tick(dt); human.tick(dt); bot.sync();
    });
    const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.3); let held = null;
    S.canvas.addEventListener('pointerdown', (e) => { held = { x: e.clientX, moved: false }; });
    S.canvas.addEventListener('pointermove', (e) => { if (!held || !e.buttons) return; if (Math.abs(e.clientX - held.x) > 4) { held.moved = true; try { S.canvas.setPointerCapture(e.pointerId); } catch { /* the finger is already up */ } } if (!held.moved) return; const p = at.on(ground); if (!p) return; handle.show(false); cut = Math.max(0, Math.min(cols, cols - Math.round((p.x - gap / 2 - x0 + dx / 2) / dx))); tell(); S.draw(); });
    addEventListener('pointerup', () => { held = null; });
    const press = (mesh) => { S.pick(mesh, () => { const i = at.which(mesh); if (i < 0) return 'Show a call'; const c = calls()[i]; return `${data.jobs[c.job].title}. ${c.right ? 'Went right' : 'Went wrong'}${by === 'toss' ? '' : `, risk ${(risk[model][`${by}3`].risk[i] / 1000).toFixed(2)}`}.`; }, () => { const i = at.which(mesh); call = calls()[i < 0 ? order[464] : i]; swap(strip, callStrip(data, call, { note: by === 'toss' ? '' : `Its risk score was ${(risk[model][`${by}3`].risk[call.n] / 1000).toFixed(2)} out of 1.` })); }); };
    press(right.mesh); press(wrong.mesh);
    S3 = { arrange, draw: S.draw }; arrange(true); tell(); return S;
  });
}
