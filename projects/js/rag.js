/* dspy-rag, as a place. Every number and every answer comes from data/rag.json,
   which tools/build_rag_data.py writes from the project's own result files. */

import * as THREE from 'three';
import { createWorld, choices, go, later, still } from './world.js';
import { HUE, INK, piece, group, island, robot, sheet, board, word, roundBox, ball, pill, disc, ring, toon, flat, inkMat, font, wrap, tick, cross } from './kit.js';

const data = await (await fetch('data/rag.json')).json();
const $ = (s) => document.querySelector(s);
const DOC = { Leave: HUE.mint, Expenses: HUE.mango, Security: HUE.violet, Engineering: HUE.sky };
const PAPER_LINES = (ctx, w, h) => { ctx.fillStyle = '#e2d9cc'; for (let i = 0; i < 5; i += 1) { ctx.beginPath(); ctx.roundRect(w * 0.12, h * (0.14 + i * 0.13), w * [0.76, 0.6, 0.7, 0.5, 0.64][i], h * 0.05, 9); ctx.fill(); } };
// halves go to the even number, as in the project's own tables (12.5% is written 12%)
const pct = (x) => { const v = Math.round(x * 1000) / 10; const f = Math.floor(v); return `${v - f === 0.5 ? f + (f % 2) : Math.round(v)}%`; };
const cut = (t, n) => (t.length > n ? `${t.slice(0, n).replace(/\s+\S*$/, '')}…` : t);
const plain = (t) => t.replace(/[#*]+/g, '').replace(/\s+/g, ' ').trim();

function badge(parent, good, at, s = 0.42) {
  const g = group(parent, at);
  piece(g, disc(s, 0.16, 0.05, 36), good === 1 ? HUE.mint : good === 0 ? HUE.punch : HUE.mango, [0, 0, 0], { rot: [Math.PI / 2, 0, 0], line: 0.045 });
  board(g, s * 1.7, s * 1.7, (c, w, h) => {
    if (good === 1) tick(c, w / 2, h / 2, w * 0.42); else if (good === 0) cross(c, w / 2, h / 2, w * 0.42);
    else { c.fillStyle = '#fff'; c.font = font(h * 0.62); c.textAlign = 'center'; c.fillText('½', w / 2, h * 0.53); }
  }, [0, 0, 0.1], { res: 3 });
  return g;
}

/* ---------------- 1: answer, mark, check the mark ---------------- */
function question(place) {
  island(place, 6.1, { squash: 0.5 });
  const desk = piece(place, roundBox(10, 0.5, 2.5, 0.2, 4), HUE.lilac, [0, 0.42, 0.7], { line: 0.05 });
  desk.castShadow = false;
  const belt = piece(place, roundBox(9.6, 0.12, 1.7, 0.05, 2), HUE.slate, [0, 0.72, 0.7], { line: 0.03 });
  belt.castShadow = false;
  const judge = robot(place, [0.1, 0.7, -1.35], { scale: 1.2, body: '#e9e2f4', knob: HUE.violet });
  const checker = robot(place, [3.7, 0.7, -1.35], { scale: 1.2, body: '#dcecf4', knob: HUE.sky });
  const shelf = piece(place, roundBox(9.4, 0.7, 1.4, 0.2, 4), '#d3c8ea', [0, 0.32, -1.35], { line: 0.05 }); shelf.castShadow = false;

  const stamp = group(place, [0.1, 3.75, 0.75]);
  piece(stamp, roundBox(1.25, 0.34, 0.9, 0.12, 4), HUE.mango, [0, 0, 0]);
  piece(stamp, pill(0.13, 0.5), HUE.mango, [0, 0.5, 0]);
  piece(stamp, ball(0.3), HUE.mango, [0, 1.0, 0]);
  const lens = group(place, [3.7, 2.5, 0.8]);
  const glass = group(lens, [0, 0, 0], [-Math.PI / 2 + 0.25, 0, 0]);
  piece(glass, ring(0.72, 0.11), HUE.sky, [0, 0, 0], { line: 0.045 });
  const pane = new THREE.Mesh(new THREE.CircleGeometry(0.68, 40), flat('#ffffff', { transparent: true, opacity: 0.32, depthWrite: false })); glass.add(pane);
  piece(glass, pill(0.12, 0.75), INK, [0.86, -0.86, 0], { rot: [0, 0, Math.PI / 4], line: 0.02 });

  const papers = [0, 1, 2].map((i) => {
    const p = sheet(place, 1.35, 1.62, PAPER_LINES, [0, 0, 0], { rot: [-Math.PI / 2, 0, 0], thick: 0.07 });
    const ok = badge(p, 1, [0.32, -0.42, 0.06], 0.3); const no = badge(p, 0, [0.32, -0.42, 0.06], 0.3);
    p.show = (m) => { ok.visible = m === 1; no.visible = m === 0; };
    p.show(-1); p.at = i;
    return p;
  });
  // the conveyor: -1 the writer, 0 the judge, 1 the checker
  const X = (u) => 0.1 + u * 3.6;
  let t = 0; let marks = 0; let done = -1;
  const press = () => { go(stamp.position, { y: 1.12, duration: 0.13, ease: 'power3.in', overwrite: true, onComplete: () => go(stamp.position, { y: 3.75, duration: 0.5, delay: 0.12, ease: 'back.out(1.6)' }) }); };
  place.pick(stamp, 'The judge: Qwen 2.5 7B\nIt marks each answer right or wrong', press);
  place.pick(judge, 'The judge: Qwen 2.5 7B\nIt marks each answer right or wrong', () => judge.hop());
  place.pick(checker, 'The check\nEvery mark was reviewed a second time', () => checker.hop());
  place.pick(lens, 'The check\nEvery mark was reviewed a second time');
  const T = 3.2;
  return {
    tick(dt, time, on) {
      judge.tick(dt); checker.tick(dt);
      if (still) { papers.forEach((p, i) => { p.position.set(X(i - 1), 0.83, 0.75); p.show(i ? (i + 1) % 2 : -1); }); return; }
      if (!on) return;
      t += dt;
      const step = Math.floor(t / T); const u = Math.min(1, (t % T) / 1.0);
      const s = u * u * (3 - 2 * u);
      papers.forEach((p, i) => {
        const slot = (((i - step) % 3) + 3) % 3;               // 2 enters, 1 judged, 0 checked
        const from = slot === 2 ? -1.55 : slot === 1 ? -1 : 0; const to = slot === 2 ? -1 : slot === 1 ? 0 : 1;
        p.position.set(X(from + (to - from) * s), 0.83, 0.75);
        p.scale.setScalar(slot === 2 ? Math.max(0.01, s) : 1);
        if (slot === 2) p.show(-1);
        if (slot === 1 && t % T > 1.45 && done !== step) { done = step; press(); p.pending = 1.45; }
        if (slot === 1 && done === step && t % T > 1.6) p.show((step + marks) % 3 === 1 ? 0 : 1);
      });
      const c = (t % T) / T;
      lens.position.x = 3.7 + Math.sin(c * Math.PI * 2) * 0.45; lens.position.z = 0.95 + Math.cos(c * Math.PI * 2) * 0.25; lens.position.y = 1.75 + Math.sin(time * 2) * 0.05;
      checker.look.set((lens.position.x - 3.7) * 0.9, -0.7); judge.look.set(0, -0.6);
    },
  };
}

/* ---------------- 2: the pieces, floating where their meaning puts them ---------------- */
function look(place) {
  island(place, 4.4, { at: [0, -0.4, 0], squash: 0.6 });
  const spin = group(place, [0, 3.5, 0]);
  const S = [3.3, 2.5, 3.0];
  const at = (p) => new THREE.Vector3(p[0] * S[0], p[1] * S[1], p[2] * S[2]);
  const cards = data.chunks.map((c) => {
    const g = group(spin, at(c.p).toArray()); g.userData.face = true;
    const inner = group(g);
    piece(inner, roundBox(0.62, 0.78, 0.12, 0.1, 3), DOC[c.doc], [0, 0, 0], { line: 0.04 });
    board(inner, 0.5, 0.62, (x, w, h) => { x.fillStyle = '#ffffffd0'; for (let i = 0; i < 4; i += 1) { x.beginPath(); x.roundRect(w * 0.1, h * (0.12 + i * 0.22), w * [0.8, 0.6, 0.76, 0.45][i], h * 0.1, 3); x.fill(); } }, [0, 0, 0.075]);
    place.pick(g, () => `${c.doc} policy\n${cut(plain(c.text), 130)}`, () => {});
    g.inner = inner;
    return g;
  });
  const asker = group(spin); asker.userData.face = true;
  piece(asker, ball(0.38), HUE.punch, [0, 0, 0], { line: 0.05 });
  board(asker, 0.6, 0.6, (x, w, h) => { x.fillStyle = '#fff'; x.font = font(h * 0.8); x.textAlign = 'center'; x.fillText('?', w / 2, h * 0.54); }, [0, 0, 0.4], { res: 3 });
  const ropes = [0, 1, 2, 3].map(() => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 10), toon(HUE.punch)); m.raycast = () => {};
    spin.add(m); return m;
  });
  let q = null;
  const aim = new THREE.Vector3(); const up = new THREE.Vector3(0, 1, 0);
  function ask(id) {
    q = data.questions.find((x) => x.id === id);
    const home = at(q.p); const near = q.top.map(([i]) => i);
    cards.forEach((c, i) => go(c.inner.scale, { x: near.includes(i) ? 1.55 : 0.8, y: near.includes(i) ? 1.55 : 0.8, z: near.includes(i) ? 1.55 : 0.8, duration: 0.5, delay: near.includes(i) ? 0.45 + near.indexOf(i) * 0.16 : 0, ease: 'back.out(2)' }));
    asker.position.set(home.x, still ? home.y : home.y + 5, home.z);
    go(asker.position, { y: home.y, duration: 0.6, ease: 'bounce.out' });
    ropes.forEach((r, k) => {
      const [i, sim] = q.top[k]; const to = at(data.chunks[i].p);
      aim.subVectors(to, home); const len = aim.length();
      r.position.copy(home).addScaledVector(aim, 0.5); r.quaternion.setFromUnitVectors(up, aim.clone().normalize());
      const th = 0.02 + Math.max(0, sim) * 0.11;
      r.scale.set(0.001, len, 0.001); go(r.scale, { x: th, z: th, duration: 0.35, delay: 0.45 + k * 0.16 });
    });
    place.asked?.(q);
  }
  place.pick(asker, () => `“${q.q}”\nClosest match: ${Math.round(q.top[0][1] * 100)} out of 100`);
  const ui = choices($('#ask'), ask);
  let begun = false;
  return {
    spin,
    enter() { if (!begun) { begun = true; ui.start('q21'); } },
    tick(dt, time, on) { if (on) spin.rotation.y += dt * 0.12; },
  };
}

/* ---------------- 3: three notes, one question ---------------- */
function tune(place) {
  island(place, 5.6, { squash: 0.5 });
  const Q = data.questions.find((x) => x.id === 'q21');
  const table = piece(place, roundBox(3.3, 0.5, 1.5, 0.2, 4), HUE.lilac, [-2.5, 0.25, 0.9], { line: 0.05 }); table.castShadow = false;
  // the note it works from
  let shown = data.prompts[0];
  const noteDraw = (p) => (c, w, h) => {
    c.fillStyle = INK; c.font = font(23, { weight: 600 }); c.textAlign = 'left'; c.fillText('Its instructions', 6, 26);
    c.font = font(20.5, { weight: 500, body: true });
    wrap(c, `“${cut(p.note.replace('Do not use outside knowledge and do not invent facts, numbers, or policies.', '').trim(), 150)}”`, w - 10).slice(0, 7).forEach((l, i) => c.fillText(l, 6, 58 + i * 25));
  };
  const noteCard = sheet(place, 3.3, 2.35, noteDraw(shown), [-2.5, 4.55, -0.5], { color: '#fbefcb', res: 2.4, rot: [0, 0, -0.03] });
  piece(noteCard, ball(0.13), HUE.punch, [1.3, 0.98, 0.12], { line: 0.035 });
  const extras = [0, 1].map((i) => {
    const s = sheet(place, 1.35, 1.0, (c, w, h) => { c.fillStyle = INK; c.font = font(19); c.fillText('Example', 6, 16); c.fillStyle = '#e2d9cc'; for (let k = 0; k < 3; k += 1) { c.beginPath(); c.roundRect(6, 34 + k * 19, w * [0.85, 0.65, 0.75][k], 9, 4); c.fill(); } }, [-3.9 + i * 2.8, 2.65, -0.2 + i * 0.05], { color: '#dcefe4', rot: [0, 0, i ? 0.05 : -0.06] });
    s.scale.setScalar(0.001);
    return s;
  });
  // what it answered
  const ans = group(place, [2.05, 2.55, 0]);
  piece(ans, roundBox(4.5, 4.1, 0.16, 0.12, 4), HUE.paper, [0, 0, 0], { line: 0.055 });
  piece(ans, roundBox(4.7, 0.22, 0.6, 0.1, 3), HUE.lilac, [0, -2.2, 0.05], { line: 0.05 });
  let said = Q.answers.baseline[0]; let row = Q.answers.baseline;
  const face = board(ans, 4.2, 3.8, () => {}, [0, 0, 0.1], { res: 2 });
  const draw = () => face.redraw((c, w, h) => {
    c.textAlign = 'left'; c.fillStyle = '#7d6857'; c.font = font(25, { weight: 500 });
    wrap(c, `“${Q.q}”`, w - 120).forEach((l, i) => c.fillText(l, 12, 28 + i * 30));
    c.fillStyle = INK;
    const size = said.a.length < 12 ? 96 : said.a.length < 70 ? 40 : 31;
    c.font = font(size);
    const lines = wrap(c, said.a, w - 24); const mid = 185 - ((lines.length - 1) * size * 1.12) / 2;
    lines.forEach((l, i) => c.fillText(l, 12, mid + i * size * 1.12));
    c.font = font(20, { weight: 500 }); c.fillStyle = '#7d6857';
    c.fillText(row.length > 1 && $('#note [aria-pressed=true]')?.value !== 'baseline' ? 'All five runs:' : 'Same answer in all five runs', 12, h - 24);
    if ($('#note [aria-pressed=true]')?.value !== 'baseline') row.forEach((r, i) => {
      const x = 168 + i * 42; c.beginPath(); c.arc(x, h - 25, 15, 0, 7); c.fillStyle = r.review === 1 ? HUE.mint : r.review === 0 ? HUE.punch : HUE.mango; c.fill(); c.lineWidth = 3.5; c.strokeStyle = INK; c.stroke();
      if (r.review === 1) tick(c, x, h - 25, 13); else if (r.review === 0) cross(c, x, h - 25, 12); else { c.fillStyle = '#fff'; c.font = font(17); c.textAlign = 'center'; c.fillText('½', x, h - 24); c.textAlign = 'left'; }
    });
  });
  const marks = { 1: badge(ans, 1, [1.8, 1.65, 0.24], 0.62), 0.5: badge(ans, 0.5, [1.8, 1.65, 0.24], 0.62), 0: badge(ans, 0, [1.8, 1.65, 0.24], 0.62) };
  Object.values(marks).forEach((m) => { m.visible = false; m.rotation.z = -0.15; });
  place.pick(ans, () => `The right answer\n${Q.gold}`);
  place.pick(noteCard, () => `The real note, in full\n${shown.note}`);
  extras.forEach((e) => place.pick(e, 'A worked example\nChosen from 16 practice questions and pasted into the prompt'));
  const SAY = {
    baseline: 'Half right: it forgot Europe.',
    bootstrap: 'BootstrapFewShot pastes in two solved examples. Now the answer is complete.',
    mipro: 'MIPROv2 wrote a strange note about leave days, and lost my “say you don’t know” rule. It still got this one right.',
  };
  const RUN = { baseline: 0, bootstrap: 0, mipro: 2 };
  function choose(v) {
    row = Q.answers[v]; said = row[RUN[v]];
    shown = data.prompts.find((p) => p.setup === v && (v === 'baseline' || p.seed === RUN[v] + 1));
    noteCard.face.redraw(noteDraw(shown)); noteCard.body.material.color.set(v === 'mipro' ? '#f8dcd6' : '#fbefcb');
    if (!still) { go(noteCard.rotation, { y: '+=6.283', duration: 0.7, ease: 'back.out(1.2)', overwrite: true, onComplete: () => { noteCard.rotation.y = 0; } }); }
    extras.forEach((e, i) => go(e.scale, { x: v === 'baseline' ? 0.001 : 1, y: v === 'baseline' ? 0.001 : 1, z: v === 'baseline' ? 0.001 : 1, duration: 0.4, delay: 0.25 + i * 0.12, ease: 'back.out(1.8)' }));
    draw(); $('#note-say').textContent = SAY[v];
    for (const [k, m] of Object.entries(marks)) { m.visible = Number(k) === said.review; if (m.visible) { m.scale.setScalar(still ? 1 : 2.6); go(m.scale, { x: 1, y: 1, z: 1, duration: 0.35, delay: 0.35, ease: 'power3.in' }); } }
  }
  const ui = choices($('#note'), choose); let begun = false;
  return { enter() { if (!begun) { begun = true; ui.start('baseline'); } }, tick(dt, time) { noteCard.position.y = 4.55 + Math.sin(time * 1.3) * 0.05; } };
}

/* ---------------- 4: the zero wall ---------------- */
function better(place) {
  island(place, 5.4, { squash: 0.62 });
  const X = (d) => (d - 0.03) * 38;                       // change in score → place on the floor
  const wall = new THREE.Mesh(new THREE.BoxGeometry(0.1, 3.5, 4.2), flat('#ffffff', { transparent: true, opacity: 0.55, depthWrite: false }));
  wall.position.set(X(0), 1.8, 0); wall.renderOrder = 2; place.add(wall);
  for (const z of [-2.1, 2.1]) piece(place, pill(0.07, 3.5), HUE.white, [X(0), 1.8, z], { line: 0.045 });
  piece(place, pill(0.07, 4.2), HUE.white, [X(0), 3.55, 0], { rot: [Math.PI / 2, 0, 0], line: 0.045 });
  word(place, 'no change', 0.38, [X(0), 4.3, 0], { face: true });
  word(place, 'worse', 0.3, [-3.6, 0.28, 2.6], { color: '#7d6857' }); word(place, 'better', 0.3, [3.4, 0.28, 2.6], { color: '#7d6857' });
  for (let i = -1; i <= 3; i += 1) if (i) piece(place, roundBox(0.05, 0.05, 4.1, 0.02, 1), '#e2d6c6', [X(i * 0.05), 0.02, 0], { line: 0, shadow: false });
  const NAME = { bootstrap: '+ 2 examples', mipro: 'Rewritten' };
  const rows = ['bootstrap', 'mipro'].map((setup, r) => {
    const z = r ? -1.05 : 1.05; const y = r ? 2.35 : 1.05; const col = r ? HUE.mango : HUE.sky;
    const bar = piece(place, pill(0.25, 1), col, [0, y, z], { line: 0.05, own: true, rot: [0, 0, Math.PI / 2] }); bar.len = { v: 0.1 };
    bar.fit = () => { const g = pill(0.25, Math.max(0.05, bar.len.v - 0.5)); bar.geometry.dispose(); bar.geometry = g; bar.children[0].geometry = g; }; bar.fit();
    const mid = piece(place, ball(0.3), HUE.white, [0, y, z + 0.1], { line: 0.05 });
    const tag = word(place, NAME[setup], 0.34, [0, y + 0.6, z + 0.1], { face: true });
    const dots = [0, 1, 2, 3, 4].map((i) => piece(place, ball(0.13, 16, 12), col, [0, y - 0.5, z + 0.2 + i * 0.02], { line: 0.035, own: true }));
    const o = { setup, bar, mid, tag, dots, d: null };
    place.pick(bar, () => `${NAME[setup]}: ${o.d.d >= 0 ? '+' : ''}${o.d.d.toFixed(2)}\nCould really be anywhere from ${o.d.lo.toFixed(2)} to +${o.d.hi.toFixed(2)}`);
    dots.forEach((b, i) => place.pick(b, () => { const s = data.seeds.find((x) => x.setup === setup && x.seed === i + 1); return `Run ${i + 1} of 5\nScore ${(o.metric === 'gold_similarity' ? s.like : s.right).toFixed(2)}`; }));
    return o;
  });
  const base = data.seeds.find((s) => s.setup === 'baseline');
  const SAY = {
    gold_similarity: 'Closer to the model answer: both bars clear the wall. That’s the score the tools were chasing, and it mostly rewards longer answers.',
    correctness_reviewed: 'Actually correct: it went from 83% to 87% and 88%, but both bars poke through the wall. That could be luck.',
  };
  function choose(metric) {
    for (const o of rows) {
      o.metric = metric; o.d = data.deltas.find((x) => x.setup === o.setup && x.metric === metric);
      const w = X(o.d.hi) - X(o.d.lo); const cx = (X(o.d.hi) + X(o.d.lo)) / 2;
      go(o.bar.len, { v: w, duration: 0.7, ease: 'power3.out', onUpdate: o.bar.fit }); go(o.bar.position, { x: cx, duration: 0.7, ease: 'power3.out' });
      go(o.mid.position, { x: X(o.d.d), duration: 0.7, ease: 'power3.out' }); go(o.tag.position, { x: Math.max(X(o.d.d), X(0) + 1.3), duration: 0.7 });
      const c = new THREE.Color(o.d.lo > 0 ? (o.setup === 'mipro' ? HUE.mango : HUE.sky) : HUE.grey); go(o.bar.material.color, { r: c.r, g: c.g, b: c.b, duration: 0.5 });
      o.dots.forEach((b, i) => { const s = data.seeds.find((x) => x.setup === o.setup && x.seed === i + 1); const d = metric === 'gold_similarity' ? s.like - base.like : s.right - base.right; go(b.position, { x: X(d), duration: 0.6, delay: 0.2 + i * 0.07, ease: 'back.out(1.6)' }); });
    }
    $('#metric-say').textContent = SAY[metric];
  }
  const ui = choices($('#metric'), choose); let begun = false;
  return { enter() { if (!begun) { begun = true; ui.start('gold_similarity'); if (!still) later(3.8, () => { if (ui.value() === 'gold_similarity') ui.pick('correctness_reviewed'); }); } } };
}

/* ---------------- 5: 244 marks, checked ---------------- */
function grader(place) {
  island(place, 5.2, { squash: 0.5 });
  const COLS = 20; const step = 0.42; const N = data.review.length;
  const wall = group(place, [0, 0.55, 0]);
  piece(wall, roundBox(COLS * step + 0.5, 13 * step + 0.5, 0.3, 0.14, 4), '#d3c8ea', [0, (13 * step) / 2, -0.24], { line: 0.06 });
  const geo = roundBox(0.34, 0.34, 0.16, 0.07, 2);
  const tiles = new THREE.InstancedMesh(geo, toon('#ffffff', { own: true }), N); tiles.castShadow = true;
  const edge = new THREE.InstancedMesh(geo, inkMat(0.026), N); edge.raycast = () => {};
  wall.add(tiles, edge); edge.instanceMatrix = tiles.instanceMatrix;
  // agreements first, so the red ones gather where they can be counted
  const order = data.review.map((r, i) => i).sort((a, b) => (data.review[a].judge === data.review[a].review ? 0 : 1) - (data.review[b].judge === data.review[b].review ? 0 : 1) || a - b);
  const st = order.map((i, k) => ({ r: data.review[i], x: (k % COLS - (COLS - 1) / 2) * step, y: (12 - Math.floor(k / COLS)) * step + 0.22, z: 0, goal: 0, s: 1, sg: 1, turn: still ? 1 : 0 }));
  const cOK = new THREE.Color(HUE.mint); const cNo = new THREE.Color(HUE.punch); const cBlank = new THREE.Color('#ffffff'); const c = new THREE.Color();
  const m = new THREE.Matrix4(); const qn = new THREE.Quaternion(); const e = new THREE.Euler(); const p = new THREE.Vector3(); const s3 = new THREE.Vector3();
  let clock = still ? 99 : -1;
  function write(dt) {
    st.forEach((t, k) => {
      const at = clock - 0.2 - k * 0.006;
      t.turn = Math.max(0, Math.min(1, at * 3.2)); t.s += (t.sg - t.s) * Math.min(1, still ? 1 : dt * 8); t.z += (t.goal - t.z) * Math.min(1, still ? 1 : dt * 8);
      e.set(0, t.turn * Math.PI, 0); qn.setFromEuler(e); p.set(t.x, t.y, t.z + Math.sin(t.turn * Math.PI) * 0.35); s3.setScalar(t.s);
      m.compose(p, qn, s3); tiles.setMatrixAt(k, m);
      tiles.setColorAt(k, t.turn > 0.5 ? c.copy(t.r.judge === t.r.review ? cOK : cNo) : c.copy(cBlank));
    });
    tiles.instanceMatrix.needsUpdate = true; tiles.instanceColor.needsUpdate = true; tiles.computeBoundingSphere();
  }
  write(0);
  const grade = (g) => (g === 1 ? 'right' : g === 0 ? 'wrong' : 'half right');
  place.pick(tiles, (id) => { const t = st[id]; if (!t) return ''; const q = data.questions.find((x) => x.id === t.r.q); return `Small judge: ${grade(t.r.judge)}. Second review: ${grade(t.r.review)}\n“${cut(q.q, 90)}” → ${cut(t.r.a, 110)}`; });
  const judge = robot(place, [-4.75, 0, 1.5], { scale: 1.0, body: '#e9e2f4', knob: HUE.violet });
  place.pick(judge, 'The small judge\nQwen 2.5 7B', () => judge.hop());
  const share = (k) => { const l = data.review.filter((r) => k === 'all' || r.t === k); return l.filter((r) => r.judge === r.review).length / l.length; };
  const SAY = { all: 'of its marks held up', s: 'when the answer was one fact', m: 'when it had to combine facts' };
  function choose(k) {
    st.forEach((t) => { const on = k === 'all' || t.r.t === k; t.sg = on ? 1 : 0.42; t.goal = on && k !== 'all' ? 0.18 : 0; });
    $('#agree').textContent = pct(share(k)); $('#agree-say').textContent = SAY[k];
    judge.mood(k === 'm' ? 'sad' : k === 's' ? 'smile' : 'oh');
    if (still) write(0);
  }
  const ui = choices($('#kind'), choose); let begun = false;
  return { enter() { if (!begun) { begun = true; ui.start('all'); clock = still ? 99 : 0; } }, tick(dt, time, on) { judge.tick(dt); if (on && clock >= 0) { clock += dt; write(dt); } } };
}

/* ---------------- 6: dominoes ---------------- */
function flipSide(place) {
  island(place, 6.3, { squash: 0.72 });
  const share = (bits, v) => { const l = v === 'baseline' ? bits.slice(0, 1) : v === 'bootstrap' ? bits.slice(1, 6) : bits.slice(6, 11); return [...l].filter((b) => b === '0').length / l.length; };
  const make = (d, i, n, z, kind) => {
    const g = group(place, [(i - (n - 1) / 2) * (kind === 'flip' ? 0.62 : 0.72), 0, z]);
    const body = piece(g, roundBox(0.46, 1.5, 0.24, 0.1, 4), HUE.mint, [0, 0.75, 0], { line: 0.045, own: true });
    board(g, 0.4, 0.9, (c, w, h) => { c.fillStyle = '#fff'; c.font = font(34); c.textAlign = 'center'; c.fillText(kind === 'flip' ? '⇄' : '?', w / 2, h / 2); }, [0, 0.85, 0.135]);
    const o = { d, g, body, kind, fail: 0 };
    place.pick(g, () => (kind === 'flip'
      ? `“${d.flip}”\nShould be ${d.want}. My note gave: ${cut(d.saidFlip, 120)}`
      : `“${d.ask}”\nThe policies don’t say. My note gave: ${cut(d.said, 110)}`), () => { if (!still) go(g.position, { y: 0.35, duration: 0.14, yoyo: true, repeat: 1 }); });
    return o;
  };
  const flips = data.negation.map((d, i) => make(d, i, 16, 1.75, 'flip'));
  const near = data.nearmiss.map((d, i) => make(d, i, 12, -1.75, 'near'));
  word(place, 'asked backwards', 0.42, [0, 0.25, 3.95], { face: true }); word(place, 'not in the policies', 0.42, [0, 2.15, -1.75], { face: true });
  const cUp = new THREE.Color(HUE.mint); const cMid = new THREE.Color(HUE.mango); const cDn = new THREE.Color(HUE.punch);
  function choose(v) {
    for (const o of [...flips, ...near]) {
      const f = share(o.d.pass, v); const col = f === 0 ? cUp : f <= 0.6 ? cMid : cDn; const i = (o.kind === 'flip' ? flips : near).indexOf(o);
      go(o.g.rotation, { x: f * 1.42, duration: 0.55, delay: i * 0.045, ease: f ? 'bounce.out' : 'back.out(1.5)' });
      go(o.body.material.color, { r: col.r, g: col.g, b: col.b, duration: 0.4, delay: i * 0.045 });
    }
    const mean = (l) => l.reduce((a, o) => a + share(o.d.pass, v), 0) / l.length;
    const A = pct(mean(flips)); const B = pct(mean(near));
    $('#flip-say').textContent = v === 'baseline' ? `${A} fell when asked backwards. ${B} made something up.`
      : `Backwards questions: only ${A} fell now. Making things up: ${B}, so no better${v === 'mipro' ? ', maybe worse' : ''}. Leaning means some of the five runs got it wrong.`;
  }
  const ui = choices($('#setup'), choose); let begun = false;
  return { enter() { if (!begun) { begun = true; ui.start('baseline'); } } };
}

/* ---------------- 7: the honest answer ---------------- */
function end(place) {
  island(place, 4.9, { squash: 0.55 });
  const judge = robot(place, [-3.0, 0, 0.1], { scale: 1.05, body: '#e9e2f4', knob: HUE.violet }); const checker = robot(place, [3.0, 0, 0.1], { scale: 1.05, body: '#dcecf4', knob: HUE.sky });
  const sign = group(place, [0, 0, -0.9]);
  for (const x of [-1.9, 1.9]) piece(sign, pill(0.12, 2.0), '#cda276', [x, 1.0, -0.06], { line: 0.045 });
  piece(sign, roundBox(5.4, 2.0, 0.26, 0.2, 4), '#fbefcb', [0, 3.15, 0], { line: 0.06 });
  board(sign, 5.0, 1.7, (c, w, h) => { c.fillStyle = INK; c.textAlign = 'center'; c.font = font(70); c.fillText('“I don’t know.”', w / 2, h * 0.42); c.font = font(27, { weight: 500 }); c.fillStyle = '#7d6857'; c.fillText('still its best answer, when it doesn’t', w / 2, h * 0.82); }, [0, 3.15, 0.15]);
  const bits = still ? [] : Array.from({ length: 34 }, (_, i) => { const m = piece(place, roundBox(0.16, 0.26, 0.05, 0.02, 1), [HUE.mint, HUE.punch, HUE.mango, HUE.sky, HUE.violet][i % 5], [0, -9, 0], { line: 0.02, shadow: false }); m.v = new THREE.Vector3(); return m; });
  const pop = () => bits.forEach((b, i) => { b.position.set((i % 2 ? 1 : -1) * 2.6, 2.4, 0.4); b.v.set((Math.random() - 0.5) * 5, 5 + Math.random() * 4, (Math.random() - 0.3) * 3); });
  place.pick(sign, 'Press for a small celebration', () => { pop(); judge.hop(); checker.hop(); });
  place.pick(judge, 'The judge\nRight 72% of the time', () => judge.hop()); place.pick(checker, 'The check\nWhich is how I know that', () => checker.hop());
  return {
    enter(first) { if (first) later(0.7, () => { pop(); judge.hop(); checker.hop(); }); },
    tick(dt, time) { judge.tick(dt); checker.tick(dt); for (const b of bits) { if (b.position.y < -3) continue; b.v.y -= dt * 11; b.position.addScaledVector(b.v, dt); b.rotation.x += dt * 6; b.rotation.z += dt * 4; } },
  };
}

const D = 27;
await createWorld({
  robot: {},
  stops: [
    { at: [0, 0, 0], size: [12.4, 6.6], aim: [0, 1.75, 0], pitch: 22, robot: [-3.6, 0.7, -1.35, 0.1], build: question },
    { at: [D, 1, -3], size: [9.6, 8.4], aim: [0, 3.0, 0], pitch: 10, robot: [-3.2, -0.4, 1.3, 0.4], build: look },
    { at: [D * 2, 0, 2], size: [10.4, 6.9], aim: [0.15, 2.75, 0], pitch: 7, robot: [-2.5, 0, -0.75, 0.15], build: tune },
    { at: [D * 3, 1, -2], size: [10.6, 6.6], aim: [0.2, 1.75, 0], pitch: 19, yaw: -16, robot: [-3.9, 0, 1.4, 0.7], build: better },
    { at: [D * 4, 0, 2], size: [11.8, 7.4], aim: [0, 3.0, 0], pitch: 8, robot: [4.7, 0, 1.5, -0.5], build: grader },
    { at: [D * 5, 1, -2], size: [12.4, 7.6], aim: [0, 0.6, 0.2], pitch: 34, robot: [-5.0, 0, -1.2, 0.7], build: flipSide },
    { at: [D * 6, 0, 0], size: [9.6, 6.0], aim: [0, 2.0, 0], pitch: 9, robot: [0, 0, 0.9, 0], build: end },
  ],
});
