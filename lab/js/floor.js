/* The workshop: one model's 465 calls, in the order they really happened. */
import { space } from '../../projects/kit/space.js';
import { h, chips, swap, icon, num, STILL } from '../../projects/kit/dom.js';
import { MODELS, MODEL_CHIPS, TURNS, letterOf } from './calls.js';
import { callStrip } from './parts.js';
import { crew, person, telephone, swarm, slab, crate, pad, spot, pointer, staged, piece, roundBox, disc, ball, ease, out3, HUE, MODEL_HUE, STEP_HUE } from './crew.js';

const WIDE = {
  view: { wide: 18.7, high: 6.6, look: [0, 1.15, 0.1], from: [0, 8.2, 15.4], shadow: 11, fov: 18 }, ground: [18.4, 7.7], phone: [-7.55, -1.7], up: 1.75, belt: [-6.2, 2.9, -2.4], gap: 1.15, waiting: 8,
  robots: [-5.5, -3.4, -1.3, 0.8, 2.9], row: 0.3, size: 1.12, right: [4.85, 1.75, 3, 3], wrong: [7.42, 1.75, 3, 4], passed: [5.3, -1.6, 2, 2], person: [7.4, -1.9],
};
const SMALL = {
  view: { wide: 9.3, high: 11.6, look: [0, 0.9, -0.2], from: [0, 13, 13], shadow: 9, fov: 20 }, ground: [9.2, 12], phone: [-3.3, -4.3], up: 1.5, belt: [-2.2, 3.8, -4.3], gap: 1.15, waiting: 5,
  robots: [-2.9, 0, 2.9], row: -1.7, size: 1.16, right: [-2.9, 2.7, 2, 4], wrong: [2.6, 2.5, 4, 4], passed: [-0.4, 4.6, 2, 2], person: [-0.4, 2.7],
};
const WOOD = '#f1d9b8'; const TURN = 0.6; const CARD = [0.62, 0.05, 0.44]; const SPEEDS = [[1, 'Slow'], [4, 'Normal'], [25, 'Fast']];

export function floor(root, page, data) {
  let model = 2; let speed = 4; let playing = !STILL; let chosen = data.models[model].calls[0]; let scene3;
  const calls = () => data.models[model].calls;
  const play = h('button', { class: 'btn', type: 'button', onclick: () => { if (scene3.done) scene3.seek(0); setPlay(scene3.done ? true : !playing); } });
  const setPlay = (x) => { playing = x; swap(play, icon(x ? 'pause' : scene3?.done ? 'again' : 'play'), x ? 'Pause' : scene3?.done ? 'Start again' : 'Play'); };
  const where = h('span'); const slide = h('input', { type: 'range', min: 0, max: 465, value: 0, 'aria-label': 'Calls finished', oninput: () => { setPlay(false); scene3.seek(Number(slide.value)); } });
  const strip = h('div', { 'aria-live': 'polite' });
  const choose = (call) => { chosen = call; swap(strip, callStrip(data, call)); scene3?.S.draw(); };
  const holder = h('div', { class: 'stage3', style: '--space-p:430px' });
  root.append(h('div', { class: 'board' },
    h('div', { class: 'bar' }, chips(MODEL_CHIPS, model, (m) => { model = m; scene3.reset(); setPlay(!STILL); choose(calls()[0]); }, 'Model'), play),
    holder,
    h('div', { class: 'under' }, h('label', null, where, slide), chips(SPEEDS, speed, (s) => { speed = s; if (!playing) play.click(); }, 'Speed')), strip));

  staged((small) => {
    const L = small ? SMALL : WIDE; const N = 465;
    const S = space(holder, { alt: 'A workshop. Cards come out of a telephone, robots work on them, and each one ends up on the pile of right calls, on the pile of wrong calls or with a person.', height: 410, ...L.view });
    const at = pointer(S); const W = S.scene;
    slab(W, L.ground[0], L.ground[1], { at: [0, 0, 0] });
    const [bx0, bx1, bz] = L.belt;
    piece(W, roundBox(1.9, L.up, 1.3, 0.16, 3), '#e9c79a', [L.phone[0], L.up / 2, L.phone[1]]);
    const phone = telephone(W, [L.phone[0], L.up, L.phone[1]], { scale: small ? 0.84 : 0.92 }); const high = L.up + 0.26;
    piece(W, roundBox(bx1 - bx0 + 0.8, 0.3, 0.86, 0.14, 3), HUE.slate, [(bx0 + bx1) / 2 + 0.2, L.up + 0.07, bz]);
    const legs = swarm(W, roundBox(0.18, L.up, 0.6, 0.06, 2), 4, { color: HUE.slate }); for (let i = 0; i < 4; i += 1) legs.put(i, bx0 + 0.5 + (i * (bx1 - bx0 - 0.6)) / 3, L.up / 2 - 0.04, bz);
    const slats = swarm(W, roundBox(0.07, 0.03, 0.7, 0.01, 1), 18, { color: '#b59f8a', line: 0, shadow: false });
    const team = crew(W, L.robots.length, { scale: L.size });
    const desks = swarm(W, roundBox(1.66, 0.44, 0.86, 0.14, 3), team.length, { color: '#e9c79a' });
    const pips = swarm(W, ball(0.052, 12, 8), team.length * TURNS, { line: 0.018, shadow: false });
    const cards = swarm(W, roundBox(...CARD, 0.025, 1), N, { line: 0.022 });
    const box = { right: crate(W, L.right[3] * 0.66, L.right[2] * 0.48, WOOD, [L.right[0], 0, L.right[1]]), wrong: crate(W, L.wrong[3] * 0.66, L.wrong[2] * 0.48, WOOD, [L.wrong[0], 0, L.wrong[1]]), passed: crate(W, L.passed[3] * 0.66, L.passed[2] * 0.48, HUE.violet, [L.passed[0], 0, L.passed[1]]) };
    const human = person(W, [L.person[0], 0, L.person[1]], { scale: 1.1 }); human.rotation.y = small ? 0 : -0.35;
    S.pick(human, 'A person takes over the calls a robot passes on.');
    const say = Object.fromEntries(['right', 'wrong', 'passed'].map((k) => [k, S.label(spot(W, [L[k][0], 0, L[k][1] + (L[k][2] * 0.48) / 2 + 0.3]), '', { up: small ? -0.25 : -0.2, kind: k === 'right' ? 'ok' : k === 'wrong' ? 'bad' : '' })]));
    const mark = spot(W, [0, 0, 0]); const marked = S.label(mark, 'This call', { up: 0.75 });
    team.forEach((r, j) => { r.position.set(L.robots[j], 0.12, L.row); desks.put(j, L.robots[j], 0.22, L.row + 1.2); });

    const pos = Array.from({ length: N }, () => [0, -9, 0, 0]); let fly = []; let count; let next; let finished; let busy; let counts = '';
    const put = (i, x, y, z, ry = 0, s = 1) => { pos[i] = [x, y, z, ry]; cards.put(i, x, y, z, { ry, s }); };
    const desk = (j) => [L.robots[j], 0.47, L.row + 1.06, 0];
    const slot = (i) => {                                    // where on its pile the next card of this kind belongs
      const c = calls()[i]; const k = c.stop === 2 ? 'passed' : c.right ? 'right' : 'wrong'; const [x, z, rows, cols] = L[k]; const n = count[k]; count[k] += 1; if (k === 'passed' && c.right) count.also += 1;
      const q = n % (rows * cols); return [x + ((q % cols) - (cols - 1) / 2) * 0.66, 0.17 + Math.floor(n / (rows * cols)) * 0.052, z + (Math.floor(q / cols) - (rows - 1) / 2) * 0.48, Math.sin(i * 7.3) * 0.07];
    };
    const color = (i) => (calls()[i].right ? HUE.mint : HUE.punch);
    const send = (i, to, d, high) => { fly = fly.filter((f) => f.i !== i); fly.push({ i, from: [...pos[i]], to, t: 0, d, high }); };
    const take = (j) => {
      const r = busy[j]; if (next >= N) { r.call = null; r.seen = -1; return; }
      const i = next; next += 1; r.call = calls()[i]; r.long = r.call.turns.length * TURN + 0.5; r.left = r.long; r.seen = 0; r.face = 0;
      if (pos[i][1] < 0) put(i, bx1, high, bz);
      send(i, desk(j), 0.4, 0.9); for (let t = 0; t < TURNS; t += 1) pips.tint(j * TURNS + t, STEP_HUE.off);
    };
    const finish = (j) => { const r = busy[j]; const { n, right } = r.call; cards.tint(n, color(n)); send(n, slot(n), 0.6, 1.7); finished += 1; team[j].mood(right ? 'smile' : 'sad'); r.face = 0.55; if (right) team[j].hop(); if (r.call.stop === 2) human.wave(); };
    const queue = (dt) => { for (let k = 0; k < L.waiting; k += 1) { const i = next + k; if (i >= N) break; const goal = bx1 - k * L.gap; if (pos[i][1] < 0) { put(i, dt ? bx0 : goal, high, bz); if (dt) phone.ring(); } else if (!dt) put(i, goal, high, bz); else put(i, ease(pos[i][0], goal, dt, 3 + speed / 3), high, bz); } };
    const tell = () => {
      const t = `${finished}|${model}`; if (t === counts) return; counts = t;
      say.right.text(`Right: ${count.right}`); say.wrong.text(`Wrong: ${count.wrong}`); say.passed.text(count.passed ? `Passed on: ${count.passed}, ${count.also} right` : 'Passed on: 0');
      where.textContent = `Call ${num(finished)} of ${N}`; slide.value = finished; if (finished === N && playing) { setPlay(false); }
    };
    const seek = (n) => {
      count = { right: 0, wrong: 0, passed: 0, also: 0 }; fly = []; next = n; finished = n; busy = team.map(() => ({ call: null, left: 0, seen: -1, face: 0 }));
      for (let i = 0; i < N; i += 1) { if (i < n) { cards.tint(i, color(i)); put(i, ...slot(i)); } else { cards.tint(i, '#fffdf9'); pos[i] = [0, -9, 0, 0]; cards.hide(i); } }
      team.forEach((r, j) => { r.mood('smile'); take(j); if (busy[j].call) put(busy[j].call.n, ...desk(j)); }); fly = []; queue(0); tell(); S.draw();
    };
    for (let j = 0; j < team.length; j += 1) for (let t = 0; t < TURNS; t += 1) pips.put(j * TURNS + t, L.robots[j] + (t - 5.5) * 0.122, 0.48, L.row + 1.5);

    let roll = 0;
    S.tick((dt) => {
      const run = playing ? dt * speed : 0;
      team.forEach((r, j) => {
        const b = busy[j];
        if (b.call && run) {
          b.left -= run; let guard = 0;
          while (b.call && b.left <= 0 && guard < 9) { const over = b.left; finish(j); take(j); b.left += over; guard += 1; }
          if (b.call) {
            const t = Math.min(b.call.turns.length, Math.floor((b.long - b.left) / TURN));
            while (b.seen < t) { const c = letterOf(b.call.turns[b.seen]); pips.tint(j * TURNS + b.seen, STEP_HUE[c]); if (c === 'x' && b.face <= 0) { r.mood('oh'); b.face = 0.3; } b.seen += 1; }
          }
        }
        if (b.face > 0) { b.face -= dt; if (b.face <= 0) r.mood('smile'); }
        const work = b.call && playing; r.look.set(work ? Math.sin(performance.now() / 420 + j * 2) * 0.5 : 0, work ? -0.9 : 0);
        for (const s of [0, 1]) { const k = work ? Math.sin(performance.now() / (s ? 130 : 160) + j) * 0.06 : 0; r.hold(s, (s ? 1 : -1) * 0.5, 0.62 + k, 0.72); }
        r.tick(dt);
      });
      if (run) { queue(dt); roll = (roll + dt * (0.5 + speed * 0.12)) % 0.55; }
      for (let i = 0; i < 18; i += 1) { const x = bx0 + 0.1 + i * 0.55 + roll; if (x < bx1 + 0.4) slats.put(i, x, high - 0.025, bz); else slats.hide(i); }
      fly = fly.filter((f) => {
        f.t = Math.min(1, f.t + (STILL ? 1 : dt / f.d)); const k = out3(f.t); const a = f.from; const b = f.to;
        put(f.i, a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + Math.sin(k * Math.PI) * f.high, a[2] + (b[2] - a[2]) * k, a[3] + (b[3] - a[3]) * k); return f.t < 1;
      });
      const p = pos[chosen.n]; marked.show(chosen.model === model && p[1] > 0); mark.position.set(p[0], p[1], p[2]);
      phone.tick(dt); human.tick(dt); team.sync(); tell();
    });
    S.pick(cards.mesh, () => { const i = at.which(cards.mesh); return i < 0 ? 'Show the next card' : `${data.jobs[calls()[i].job].title}, try ${calls()[i].trial + 1}`; }, () => { const i = at.which(cards.mesh); choose(calls()[i < 0 ? Math.min(464, next) : i]); });
    L.robots.forEach((x, j) => S.pick(pad(W, 1.5, 2, 1.2, [x, 0.95, L.row]), () => (busy?.[j]?.call ? `Robot ${j + 1}: ${data.jobs[busy[j].call.job].title}` : `Robot ${j + 1}`), () => { if (busy[j].call) choose(busy[j].call); }));
    const from = scene3 ? scene3.at() : STILL ? N : 0;
    scene3 = { S, seek, at: () => finished, get done() { return finished >= N; }, reset() { team.paint(MODEL_HUE[model]); counts = ''; seek(STILL ? N : 0); } };
    team.paint(MODEL_HUE[model]); seek(from); setPlay(playing);
    return S;
  });
  choose(chosen);
}
