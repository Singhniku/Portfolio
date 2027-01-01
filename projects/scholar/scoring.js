/* A hundred holes, one marble for every point. The sum is the project's own (match-rules.js). */
import { h, icon, chips, STILL } from '../kit/dom.js';
import { toon, inkMat } from '../kit/toy.js';
import { recipe } from '../js/match-rules.js';
import { stage } from './stage.js';
import { ASKS, SKILLS } from './data.js';
import { HUE, WOOD, piece, roundBox, ball, group, THREE } from './toys.js';

const PARTS = [['must', 'Required skills', 70, HUE.punch], ['nice', 'Preferred skills', 20, HUE.mango], ['keys', 'Keywords', 10, HUE.sky], ['years', 'Years of experience', 10, HUE.mint]];
const C = 0.47; const R = 0.2;

export function scoring(root) {
  let job = ASKS[0]; let years = 8; const mine = new Set(SKILLS);
  const box = h('div', { class: 'board' }); const view = h('div'); const side = h('div'); const asks = h('div');
  const big = h('b', null, '0'); const note = h('span', null, 'out of 100');
  box.append(chips(ASKS.map((a, i) => [i, a.title]), 0, (i) => { job = ASKS[i]; list(); count(); }, 'Choose a job'), h('div', { class: 's-split' }, view, side));
  side.append(h('div', { class: 's-score', 'aria-live': 'polite' }, big, note), asks); root.append(box);

  const { world, label, tick, refresh } = stage(view, { alt: 'A wooden frame with a hundred holes, filled with one colored marble for each point of the score.', height: 470, full: 6.4, wide: 6.4, high: 6.7, look: [0, 2.6, 0], from: [1.6, 4.2, 15], turn: 0.5, shadow: 6, floor: true });
  const W = C * 10;
  piece(world, roundBox(W + 0.16, W + 0.16, 0.1, 0.05, 3), '#f4e8d8', [0, W / 2 + 0.42, -0.3], { line: 0.03 });
  for (const x of [-1, 1]) piece(world, roundBox(0.24, W + 0.5, 0.72, 0.1, 4), WOOD, [x * (W / 2 + 0.14), W / 2 + 0.42, 0], { line: 0.05 });
  piece(world, roundBox(W + 0.75, 0.28, 0.95, 0.12, 4), WOOD, [0, 0.27, 0], { line: 0.05 });
  for (const x of [-1, 1]) piece(world, roundBox(0.5, 0.2, 1.5, 0.09, 4), WOOD, [x * (W / 2 - 0.1), 0.06, 0], { line: 0.045 });
  const hole = new THREE.InstancedMesh(new THREE.CircleGeometry(R * 0.92, 24), new THREE.MeshBasicMaterial({ color: '#e3d2bd' }), 100); const M = new THREE.Matrix4();
  const spot = (i) => { const r = Math.floor(i / 10); const c = i % 10; return [(c - 4.5) * C, 0.42 + C / 2 + r * C]; };
  for (let i = 0; i < 100; i += 1) { const [x, y] = spot(i); hole.setMatrixAt(i, M.makeTranslation(x, y, -0.24)); } world.add(hole);
  for (const [n, y] of [[0, 0.5], [50, 0.42 + C * 5], [100, 0.42 + C * 10]]) { const o = group(world, [-W / 2 - 0.32, y, 0.3]); label(o, String(n), { up: 0, right: -0.2 }); }

  const MAX = 220; const geo = ball(R, 20, 14); const body = new THREE.InstancedMesh(geo, toon('#ffffff', { own: true }), MAX); const rim = new THREE.InstancedMesh(geo, inkMat(0.045), MAX);
  for (const m of [body, rim]) { m.frustumCulled = false; m.castShadow = m === body; world.add(m); }
  let inFrame = []; let leaving = []; const colour = new THREE.Color();

  /** Whole marbles for each part, so that they add up to the rounded total. */
  function marbles(p) {
    const raw = PARTS.map(([k]) => p[k]); const n = raw.map(Math.floor); let rest = Math.round(raw.reduce((a, b) => a + b, 0)) - n.reduce((a, b) => a + b, 0);
    raw.map((v, i) => [v - n[i], i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (rest > 0) { n[i] += 1; rest -= 1; } }); return n;
  }
  const has = (s) => mine.has(s.toLowerCase());
  function count() {
    const hit = (a) => a.filter(has).length;
    const p = recipe({ must: job.must.length, mustHit: hit(job.must), nice: job.nice.length, niceHit: hit(job.nice), keys: job.keys.length, keysHit: hit(job.keys), years, asked: job.years });
    const n = marbles(p); const sum = n.reduce((a, b) => a + b, 0); const next = [];
    PARTS.forEach((_, k) => { const old = inFrame.filter((m) => m.k === k); old.slice(n[k]).forEach((m) => { m.vx = (Math.random() - 0.5) * 2; m.vz = 3 + Math.random() * 2; m.vy = 2; leaving.push(m); }); const keep = old.slice(0, n[k]); for (let i = keep.length; i < n[k]; i += 1) keep.push({ k, x: (Math.random() - 0.5) * W * 0.9, y: W + 1 + i * 0.16 + Math.random() * 0.3, z: 0, vy: 0, fresh: true }); next.push(...keep); });
    inFrame = next;
    inFrame.forEach((m, i) => { if (i < 100) { const [x, y] = spot(i); m.tx = x; m.ty = y; m.tz = 0; } else { m.tx = -1.55 + (i - 100) * 0.42; m.ty = R; m.tz = 1.25; } if (m.fresh) { m.x = i < 100 ? m.tx : m.tx; m.fresh = false; } });
    if (STILL) { inFrame.forEach((m) => { m.x = m.tx; m.y = m.ty; m.z = m.tz; }); leaving = []; }
    const total = Math.round(p.total * 10) / 10; big.textContent = String(total); note.textContent = sum > 100 ? `out of 100, with ${sum - 100} that didn’t fit` : 'out of 100';
    PARTS.forEach(([k, , most], i) => { side.querySelector(`[data-k="${k}"]`).textContent = `${n[i]} of ${most}`; });
    refresh();
  }
  function list() {
    const skill = (s) => h('button', { class: 's-skill', type: 'button', 'aria-pressed': String(has(s)), 'aria-label': `${s}, on the résumé`, onclick: (e) => { const k = s.toLowerCase(); if (mine.has(k)) mine.delete(k); else mine.add(k); e.currentTarget.setAttribute('aria-pressed', String(mine.has(k))); count(); } }, icon('check'), s);
    const head = ([k, name, , col]) => h('div', null, h('i', { class: 's-dot', style: `background:${col}` }), h('b', null, name), h('span', { 'data-k': k }));
    const own = h('b', null, String(years)); const slide = h('input', { type: 'range', min: 0, max: 10, value: years, 'aria-label': 'Years of experience on the résumé', oninput: (e) => { years = +e.target.value; own.textContent = e.target.value; count(); } });
    asks.replaceChildren(...PARTS.slice(0, 3).map((p) => h('div', { class: 's-part' }, head(p), h('div', { class: 's-skills' }, job[p[0]].map(skill)))), h('div', { class: 's-part' }, head(PARTS[3]), h('div', { class: 'row' }, h('span', null, 'The résumé shows ', own, `, and the job asks for ${job.years}.`)), slide));
  }

  tick((dt) => {
    let i = 0; const put = (m) => { M.makeTranslation(m.x, m.y, m.z); body.setMatrixAt(i, M); rim.setMatrixAt(i, M); body.setColorAt(i, colour.set(PARTS[m.k][3])); i += 1; };
    for (const m of inFrame) {
      if (dt) { const q = Math.min(1, dt * 9); m.x += (m.tx - m.x) * q; m.z += (m.tz - m.z) * Math.min(1, dt * (m.tz ? 4 : 9)); if (m.y > m.ty + 0.004 || m.vy > 0) { m.vy -= 22 * dt; m.y += m.vy * dt; if (m.y < m.ty) { m.y = m.ty; m.vy = m.vy < -3 ? -m.vy * 0.22 : 0; } } else { m.y += (m.ty - m.y) * q; m.vy = 0; } }
      put(m);
    }
    leaving = leaving.filter((m) => m.y > -2.5); for (const m of leaving) { m.vy -= 22 * dt; m.y += m.vy * dt; m.x += m.vx * dt; m.z += m.vz * dt; if (i < MAX) put(m); }
    body.count = rim.count = i; body.instanceMatrix.needsUpdate = rim.instanceMatrix.needsUpdate = true; if (body.instanceColor) body.instanceColor.needsUpdate = true;
  });
  list(); count();
}
