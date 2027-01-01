/* How the speech-to-sign project is built. The rules run live from sign-rules.js, checked
   against the Python; everything else was recorded from it by tools/build_guide_data.py. */

import * as THREE from 'three';
import { createWorld, choices, go, later, still } from './world.js';
import { HUE, INK, piece, group, glass, island, sheet, board, roundBox, ball, pill, disc, font, wrap, tick, cross, flat } from './kit.js';
import { $, label, belt, sign, arch, crowd, walker, map, icons, laptop, COLOURS } from './guide.js';
import { building, flowBoard, stands, tubes, fixes, ending, icons as more } from './docs.js';
import { word } from './kit.js';
import { translate, listen, caption, CLIPS } from './sign-rules.js';
import { makeHand } from './hand.js';

const D = await (await fetch('data/sign-guide.json')).json();
const mood = (m) => window.__world?.bot.mood(m);
const width = (text, px) => { const c = document.createElement('canvas').getContext('2d'); c.font = font(px); return c.measureText(text).width / 100; };
/** A block with a word on it. */
const chip = (parent, text, color, { h = 0.72, px = 36, d = 0.5, ink = INK } = {}) => { const w = Math.max(0.7, width(text, px) + 0.42); const g = group(parent); g.w = w; g.body = piece(g, roundBox(w, h, d, 0.15, 4), color, [0, 0, 0], { line: 0.045, own: true }); label(g, text, w - 0.08, h - 0.06, [0, 0, d / 2 + 0.012], { size: px, color: ink }); return g; };
const clear = (g) => { for (const c of [...g.children]) { window.gsap.killTweensOf([c.position, c.rotation, c.scale]); g.remove(c); } };

const PARTS = [
  { name: 'Slice', title: 'It slices the sound', does: '50 thin slices for every second.', icon: icons.sound, to: 'hear' },
  { name: 'Listen', title: 'It finds the sentences', does: 'Loud enough and long enough counts as talking.', icon: icons.find, to: 'hear' },
  { name: 'Write', title: 'It writes down the words', does: 'A cartridge you can swap.', icon: icons.words, to: 'write' },
  { name: 'Tidy', title: 'It tidies up', does: 'Out go “um” and words said twice.', icon: icons.broom, to: 'tidy' },
  { name: 'Reorder', title: 'It changes the grammar', does: 'English word order in. Sign order out.', icon: icons.swap, to: 'order' },
  { name: 'Show', title: 'It picks how to show it', does: 'A clip, a spelled word, or plain words.', icon: icons.film, to: 'show' },
  { name: 'Send', title: 'It draws and sends', does: 'Sound goes up. Signs come back.', icon: icons.send, to: 'send' },
  { name: 'Check', title: 'It is checked', does: '16 sentences and 31 tests, on every change.', icon: icons.check, to: 'check' },
  { name: 'Run', title: 'Watch it run', does: 'Three commands, with what they really print.', icon: icons.laptop, to: 'run' },
];

/* ---------------- 1 and 2: slices, and what counts as talking ---------------- */
function hear(place) {
  island(place, 6.6, { squash: 0.46 }); const N = 168; const STEP = 0.071; const X0 = -(N * STEP) / 2;
  // a made-up recording: a sentence, a cough, then a sentence with a pause in the middle
  const wave = (i) => { const talk = (a, b) => (i >= a && i < b ? 0.02 + 0.03 * Math.abs(Math.sin((i - a) * 0.43)) * (0.55 + 0.45 * Math.sin((i - a) * 0.17 + 1)) : 0); const hush = 0.002 + 0.002 * Math.abs(Math.sin(i * 1.7)); if (i >= 26 && i < 31) return hush; if (i >= 80 && i < 86) return 0.046; if (i >= 126 && i < 137) return hush; return Math.max(hush, talk(8, 58), talk(108, 152)); };
  const levels = Array.from({ length: N }, (_, i) => wave(i)); const tall = (v) => 0.1 + v * 52;
  const bars = crowd(place, roundBox(0.055, 1, 0.5, 0.02, 1), N, { line: 0.014 }); const gate = group(place); const pane = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.04, 1.2), new THREE.MeshBasicMaterial({ color: HUE.punch, transparent: true, opacity: 0.32, depthWrite: false })); gate.add(pane); pane.raycast = () => {};
  const boxes = group(place); const head = group(place, [X0, 0, 0]); piece(head, pill(0.045, 3.2), INK, [0, 1.75, 0.45], { line: 0 }); piece(head, ball(0.16), HUE.punch, [0, 3.5, 0.45], { line: 0.04 });
  const wall = new THREE.Mesh(new THREE.BoxGeometry(12.2, 3.2, 0.7), flat('#fff', { visible: false })); wall.position.y = 1.6; place.add(wall); place.pick(wall, 'Synthetic recording\nEach bar is one 20-millisecond slice');
  const loud = $('#loud'); const quiet = $('#quiet'); let found = []; let play = 0;
  const paint = () => { for (let i = 0; i < N; i += 1) { const t = i * 20; const s = found.find((x) => t >= x.start && t < x.end); const h = tall(levels[i]); const near = Math.abs(X0 + (i + 0.5) * STEP - head.position.x) < 0.12; bars.set(i, X0 + (i + 0.5) * STEP, h / 2, 0, { sy: h, color: near ? HUE.mango : s ? (s.kept ? COLOURS[[2, 0, 4, 1, 3][s.n % 5]] : '#cbbfb0') : '#e6d9c8' }); } bars.done(); };
  const set = () => {
    const g = Number(loud.value) / 1000; const hold = Number(quiet.value); found = listen(levels, { gate: g, hold }); let n = 0; found.forEach((s) => { if (s.kept) { s.n = n; n += 1; } });
    $('#loud-n').textContent = g.toFixed(3); $('#quiet-n').textContent = `${hold / 1000} s`; go(gate.position, { y: tall(g), duration: 0.3 }); clear(boxes);
    found.forEach((s) => { const w = (Math.min(s.end, N * 20) - s.start) / 20 * STEP; const x = X0 + (s.start / 20) * STEP + w / 2; if (!s.kept) { const c = chip(boxes, 'too short', '#ece4d9', { h: 0.44, px: 23, d: 0.2 }); c.position.set(x, 2.95, 0.4); return; } const b = group(boxes, [x, 0, 0]); const f = new THREE.Mesh(roundBox(w, 3.0, 0.95, 0.12, 3), new THREE.MeshBasicMaterial({ color: COLOURS[[2, 0, 4, 1, 3][s.n % 5]], transparent: true, opacity: 0.2, depthWrite: false })); f.position.y = 1.52; f.raycast = () => {}; b.add(f); const e = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(w, 3.0, 0.95)), new THREE.LineBasicMaterial({ color: INK })); e.position.y = 1.52; e.raycast = () => {}; b.add(e); const tag = chip(b, w > 1.7 ? `Sentence ${s.n + 1}` : String(s.n + 1), '#ffffff', { h: 0.5, px: 26, d: 0.2 }); tag.position.set(0, 3.32, 0.4); });
    const off = found.length - n; $('#hear-say').textContent = `${['No sentences', 'One sentence', 'Two sentences', 'Three sentences', 'Four sentences', 'Five sentences', 'Six sentences'][n] || `${n} sentences`} detected.${off ? ` ${off === 1 ? 'One burst was' : `${off} bursts were`} too short and discarded as noise.` : ''} ${hold < 200 ? 'A short gap splits sentences mid-thought.' : hold > 460 ? 'A long gap merges separate sentences.' : ''}`.trim(); paint();
  };
  loud.addEventListener('input', set); quiet.addEventListener('input', set); set();
  return { tick(dt, t, on) { if (!on || still) return; play = (play + dt * 0.55) % 3.7; head.position.x = X0 + Math.min(1, play / 3.36) * N * STEP; paint(); } };
}

/* ---------------- 3: a cartridge you can swap ---------------- */
function write(place) {
  island(place, 6.2, { squash: 0.5 }); const box = group(place, [-0.6, 0, -0.3]); piece(box, roundBox(4.2, 2.7, 2.0, 0.3, 5), HUE.white, [0, 1.4, 0], { line: 0.065 }); piece(box, roundBox(1.35, 0.16, 0.7, 0.06, 3), INK, [0, 2.76, 0], { line: 0 });
  const screen = sheet(box, 3.4, 1.3, () => {}, [0, 1.65, 1.02], { color: '#4a3b30', res: 2.4, line: 0.045 }); const lamps = [0, 1, 2].map((i) => piece(box, ball(0.11), HUE.mint, [-1.4 + i * 0.36, 0.55, 1.02], { line: 0.03, own: true }));
  const K = { script: ['Script', HUE.mint, 0], whisper: ['Whisper', HUE.sky, 1], blank: ['Blank', '#cbbfb0', 2] }; const carts = {};
  const shelf = piece(place, roundBox(3.5, 0.3, 1.2, 0.12, 4), HUE.mango, [4.1, 0.16, 0.9], { line: 0.05 }); void shelf;
  for (const [k, [name, col, i]] of Object.entries(K)) { const g = group(place); piece(g, roundBox(0.98, 1.25, 0.44, 0.12, 4), col, [0, 0, 0], { line: 0.05 }); const l = sheet(g, 0.84, 0.5, () => {}, [0, 0.16, 0.22], { line: 0.025, thick: 0.05, r: 0.05 }); label(l, name, 0.8, 0.46, [0, 0, 0.05], { size: 24 }); for (let j = 0; j < 4; j += 1) piece(g, roundBox(0.1, 0.16, 0.1, 0.02, 2), HUE.mango, [-0.27 + j * 0.18, -0.6, 0.18], { line: 0.015 }); g.home = [3.0 + i * 1.1, 0.98, 0.9]; g.position.set(...g.home); carts[k] = g; place.pick(g, `${name}\nSelect to use this backend`, () => ui.pick(k)); }
  const blobs = Array.from({ length: 5 }, (_, i) => { const b = piece(place, ball(0.17 + (i % 2) * 0.06), [HUE.punch, HUE.mango, HUE.sky][i % 3], [-6, 1.2, 0.2], { line: 0.035 }); return b; }); sign(place, 'Sound', [-4.9, 0, 1.7], { color: '#fbefcb' });
  const say = $('#write-say'); const draw = (lines, dim) => screen.face.redraw((c, w, h) => { c.textAlign = 'center'; lines.forEach((l, i) => { let px = i ? 21 : 31; do { c.font = font(px); px -= 1; } while (c.measureText(l).width > w - 14); c.fillStyle = dim ? '#cbb9a6' : i ? '#a9dcc0' : '#fff3df'; c.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * 42); }); });
  const asr = D.steps.find((s) => s[0] === 'asr')[2];
  const ui = choices($('#cart'), (k) => {
    for (const [n, g] of Object.entries(carts)) { window.gsap.killTweensOf([g.position, g.rotation]); if (n === k) { go(g.position, { x: -0.6, y: 4.5, z: -0.3, duration: 0.45, ease: 'power2.out', onComplete: () => go(g.position, { y: 3.18, duration: 0.3, ease: 'bounce.out' }) }); } else go(g.position, { x: g.home[0], y: g.home[1], z: g.home[2], duration: 0.45, ease: 'power2.inOut' }); }
    draw(k === 'script' ? [asr.text, `${Math.round(asr.confidence * 100)}% sure`] : k === 'whisper' ? ['whatever you say', 'needs an extra install'] : ['…', 'nothing to write'], k === 'blank'); lamps.forEach((l) => l.material.color.set(k === 'blank' ? '#cbbfb0' : HUE.mint));
    say.textContent = { script: 'Replays known sentences, so every later stage can be tested without a microphone. Used by the demo and the tests.', whisper: 'A real speech model that runs locally. Optional and installed separately; the automated tests do not cover it.', blank: 'Returns no text, to check that every later stage handles an empty result.' }[k]; mood(k === 'blank' ? 'oh' : 'smile');
  });
  return { enter(first) { if (first) ui.start('script'); }, leave() { mood('smile'); }, tick(dt, t, on) { if (on) blobs.forEach((b, i) => { const u = (t * 0.32 + i / 5) % 1; b.position.set(-5.6 + u * 3.0, 1.35 + Math.sin(u * 9 + i) * 0.35, 0.3); b.scale.setScalar(Math.min(1, u * 6) * Math.min(1, (1 - u) * 6) + 0.001); }); } };
}

/* ---------------- 4: out with the ums, on with the tags ---------------- */
function tidy(place) {
  island(place, 6.4, { squash: 0.5 }); const road = belt(place, 11.4, [0, 0.35, 0.2], { d: 1.4 }); const A = arch(place, 'Normalizer', [-1.4, 0.5, 0.2], { w: 1.6, h: 1.75, color: HUE.mint }); const bin = group(place, [-1.4, 0, 2.3]); piece(bin, roundBox(2.4, 0.7, 0.9, 0.2, 4), HUE.slate, [0, 0.36, 0], { line: 0.05 }); label(bin, 'Out', 1.6, 0.46, [0, 0.36, 0.46], { size: 32, color: '#fff' });
  const TAG = { name: ['Name', HUE.mint, 'Will be fingerspelled'], acronym: ['Initials', HUE.sky, 'Will be fingerspelled'], number: ['Number', HUE.mango, 'Tagged for a future number-signing model'] }; const run = group(place); let id = 0; const w = $('#clean'); const say = $('#tidy-say'); let text = '';
  const play = () => {
    clear(run); place.list.length = fixed; const on = w.getAttribute('aria-pressed') === 'true'; id += 1; const me = id; const r = translate(text, { strip: on }); const kept = r.words.filter((x) => !x.gone); const px = 34; const made = r.words.map((x) => { const c = chip(run, x.t, '#ffffff', { px, h: 0.74 }); c.x = x; return c; });
    const total = made.filter((c) => !c.x.gone).reduce((a, c) => a + c.w + 0.16, -0.16); let at = Math.min(5.4 - total, 0.9 - total / 2 + 1.1); const goal = new Map(); made.filter((c) => !c.x.gone).forEach((c) => { goal.set(c, at + c.w / 2); at += c.w + 0.16; });
    let gone = 0; made.forEach((c, i) => {
      const { x } = c; place.pick(c, () => (x.gone === 'filler' ? `“${x.t}”\nFiller word: removed` : x.gone ? `“${x.t}”\nRepeated word: removed` : x.span ? `“${x.t}”\n${TAG[x.span][2]}` : `“${x.t}”\nKept`));
      const flag = () => { if (!x.span || me !== id) return; const f = chip(c, TAG[x.span][0], TAG[x.span][1], { px: 25, h: 0.46, d: 0.26 }); f.position.set(0, 0.86, 0); if (!still) { f.scale.setScalar(0.01); go(f.scale, { x: 1, y: 1, z: 1, duration: 0.3, ease: 'back.out(2)' }); } };
      const drop = x.gone ? gone++ : 0; const spot = [-2.05 + drop * 0.95, 0.95, 2.3];
      if (still) { if (x.gone) { c.position.set(...spot); c.scale.setScalar(0.72); } else { c.position.set(goal.get(c), 0.92, 0.2); flag(); } return; }
      c.position.set(-6.6, 0.92, 0.2); c.visible = false; const d = i * 0.42; window.gsap.delayedCall(d, () => { if (me === id) c.visible = true; });
      if (x.gone) go(c.position, { x: -1.4, duration: 0.95, delay: d, ease: 'none', onComplete: () => { if (me !== id) return; A.flash(); c.body.material.color.set('#f3cbc4'); go(c.scale, { x: 0.72, y: 0.72, z: 0.72, duration: 0.3 }); go(c.position, { x: spot[0], z: spot[2], duration: 0.45, ease: 'power1.out' }); window.gsap.to(c.position, { keyframes: [{ y: 1.9, duration: 0.2, ease: 'power2.out' }, { y: spot[1], duration: 0.3, ease: 'bounce.out' }] }); } });
      else go(c.position, { x: goal.get(c), duration: 0.95 + (goal.get(c) + 1.4) * 0.16, delay: d, ease: 'none', onComplete: flag });
    });
    const tags = kept.filter((x) => x.span); say.textContent = `${r.words.length - kept.length ? `Removed: ${r.words.filter((x) => x.gone).map((x) => `“${x.t}”`).join(', ')}.` : on ? 'Nothing to remove.' : 'Normalization is off, so fillers pass through to translation.'}${tags.length ? ` Tagged for fingerspelling: ${tags.map((x) => x.t).join(', ')}.` : ''}`;
  };
  const fixed = 0; const ui = choices($('#said'), (v) => { text = v; play(); }); w.addEventListener('click', () => { w.setAttribute('aria-pressed', String(w.getAttribute('aria-pressed') !== 'true')); play(); });
  return { enter(first) { if (first) ui.start('um call call Sarah at NASA'); }, tick(dt) { road.tick(dt); } };
}

/* ---------------- 5: a new order, and how sure it is ---------------- */
function order(place) {
  island(place, 6.4, { squash: 0.52 }); const TEXT = 'I want coffee with Nikita tomorrow'; const now = translate(TEXT); const top = group(place); const low = group(place); const lines = group(place);
  const words = now.words.map((x) => { const c = chip(top, x.t, now.dropped.includes(x.id) ? '#ece4d9' : '#fff8e2', { px: 32, h: 0.66 }); c.wid = x.id; return c; }); let x = -words.reduce((a, c) => a + c.w + 0.18, -0.18) / 2; for (const c of words) { c.position.set(x + c.w / 2, 5.0, -0.9); x += c.w + 0.18; place.pick(c, now.dropped.includes(c.wid) ? 'Function word\nHas no sign of its own: dropped' : 'English word'); }
  chip(place, 'English', '#ffffff', { px: 28, h: 0.56, d: 0.2 }).position.set(-5.4, 5.0, -0.9); chip(place, 'Signs', '#ffffff', { px: 28, h: 0.56, d: 0.2 }).position.set(-5.95, 0.9, 0.9);
  const H = 2.6; const GAP = 2.05; const pillars = now.glosses.map((g, i) => { const c = group(low, [(i - (now.glosses.length - 1) / 2) * GAP - 0.25, 0, 0.3]); const h = g.conf * H; c.body = piece(c, roundBox(1.8, h, 1.0, 0.14, 4), HUE.mint, [0, h / 2, 0], { line: 0.05, own: true }); c.plate = label(c, g.gloss, 1.7, 0.5, [0, 0.36, 0.515], { size: 29, color: '#fff' }); label(c, `${Math.round(g.conf * 100)}%`, 1.4, 0.5, [0, h - 0.3, 0.515], { size: 30, color: '#fff' }); c.g = g; c.h = h; place.pick(c, () => `${g.gloss}\n${g.spell ? 'A name: always fingerspelled' : CLIPS.has(g.gloss) ? (c.how === 'clip' ? 'In the dictionary and above the threshold: clip' : 'In the dictionary, below the threshold: fingerspelled') : 'Not in the dictionary: fingerspelled'}`); return c; });
  pillars.forEach((p) => { const w = words.find((c) => c.wid === p.g.id); const a = new THREE.Vector3(w.position.x, 4.66, -0.9); const b = new THREE.Vector3(p.position.x, p.h + 0.05, 0.3); const m = piece(lines, new THREE.TubeGeometry(new THREE.CubicBezierCurve3(a, a.clone().add(new THREE.Vector3(0, -0.8, 0)), b.clone().add(new THREE.Vector3(0, 0.8, 0)), b), 40, 0.05, 8), p.g.moved ? HUE.punch : '#cdb9a3', [0, 0, 0], { line: 0, shadow: false }); m.raycast = () => {}; });
  const pane = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.045, 1.7), new THREE.MeshBasicMaterial({ color: HUE.punch, transparent: true, opacity: 0.38, depthWrite: false })); pane.position.set(-0.2, 0, 0.3); pane.raycast = () => {}; place.add(pane); const input = $('#sure'); const say = $('#order-say');
  const set = () => { const floor = Number(input.value) / 100; $('#sure-n').textContent = `${input.value}%`; const r = translate(TEXT, { floor }); go(pane.position, { y: floor * H, duration: 0.25 }); let spelled = 0; r.glosses.forEach((g, i) => { pillars[i].how = g.how; if (g.how !== 'clip') spelled += 1; pillars[i].body.material.color.set(g.how === 'clip' ? HUE.mint : HUE.mango); }); say.textContent = floor > 0.95 ? 'No sign meets the threshold, so every word is fingerspelled.' : `Green signs use a clip; yellow ones are fingerspelled. COFFEE is not in the dictionary and NIKITA is a name, so ${floor <= 0.5 ? 'both are fingerspelled at any threshold' : 'both are fingerspelled'}.`; void spelled; };
  input.addEventListener('input', set); set();
  return { enter(first) { if (first && !still) pillars.forEach((p, i) => { p.scale.y = 0.01; go(p.scale, { y: 1, duration: 0.6, delay: i * 0.12, ease: 'back.out(1.5)' }); }); } };
}

/* ---------------- 6: clip, letters or plain words ---------------- */
function show(place) {
  island(place, 6.4, { squash: 0.52 }); const RUNG = [['Sign clip', 2.7, HUE.mint, -1.5], ['Fingerspelling', 1.65, HUE.mango, -0.35], ['Caption', 0.6, HUE.punch, 0.8]]; const X0 = -5.2; const L = 7.6;
  RUNG.forEach(([t, y, col, z], i) => { piece(place, roundBox(L + 0.5, y, 1.1, 0.12, 4), ['#eef6f0', '#fdf3dd', '#fbe8e4'][i], [X0 + L / 2, y / 2, z], { line: 0.05 }); label(place, t, 2.2, 0.36, [X0 + 1.1, y - 0.33, z + 0.565], { size: 26 }); void col; });
  const strip = group(place); const head = group(place); piece(head, pill(0.04, 3.6), INK, [0, 2.0, 0.9], { line: 0 }); piece(head, ball(0.15), HUE.punch, [0, 3.95, 0.9], { line: 0.035 }); const hand = makeHand(place, [4.55, 2.35, 0.3], { scale: 1.12 }); const plate = sheet(place, 2.7, 0.72, () => {}, [4.55, 0.42, 1.55], { res: 2.4, r: 0.14 }); place.pick(hand, 'Fingerspelling hand\nWord signs would need recorded clips of a signer');
  const tell = (t) => plate.face.redraw((c, w, h) => { let px = 36; do { c.font = font(px); px -= 1; } while (c.measureText(t).width > w - 10); c.fillStyle = INK; c.textAlign = 'center'; c.fillText(t, w / 2, h / 2 + 2); });
  let r = null; let units = []; let clock = 0; let last = -2; let text = ''; const left = $('#left'); const say = $('#show-say');
  const set = () => {
    const ms = Number(left.value); $('#left-n').textContent = `${(ms / 1000).toFixed(ms < 100 && ms ? 2 : 1)} s`; r = translate(text, { left: ms }); clear(strip); place.list.length = 1; const total = Math.max(r.total, 1); let x = X0; units = [];
    r.units.forEach((u) => { const len = u.kind === 'caption' ? L : ((u.ms + u.gap) / total) * L; const i = { clip: 0, letter: 1, caption: 2 }[u.kind]; const w = Math.max(0.16, len - 0.07); const g = group(strip, [x + len / 2, RUNG[i][1] + 0.34, RUNG[i][3]]); piece(g, roundBox(w, 0.62, 0.7, 0.1, 3), RUNG[i][2], [0, 0, 0], { line: 0.04 }); label(g, u.letter || u.gloss, w - 0.04, 0.56, [0, 0, 0.36], { size: 30, color: '#fff' }); place.pick(g, u.kind === 'caption' ? 'Caption\nShown when no time is left for signs' : `${u.letter ? `The letter ${u.letter}` : u.gloss}\n${(u.ms / 1000).toFixed(2)} seconds`); units.push({ ...u, x, len, t0: units.length ? units.at(-1).t1 : 0, t1: (units.length ? units.at(-1).t1 : 0) + u.ms + u.gap }); x += len; });
    clock = 0; last = -2; say.textContent = r.units[0].kind === 'caption' ? 'Too little time remains, so the planner falls back to a caption.' : `${(r.total / 1000).toFixed(1)} seconds of signing: clips where the dictionary has one, fingerspelling for the rest.`; mood(r.units[0].kind === 'caption' ? 'oh' : 'smile'); if (still) { const u = units.find((k) => k.letter) || units[0]; tell(u.letter || u.gloss); if (u.letter) hand.pose(u.letter, true); }
  };
  const ui = choices($('#show-text'), (v) => { text = v; set(); }); left.addEventListener('input', set);
  return { enter(first) { if (first) ui.start('hello my name is Nikita'); }, leave() { mood('smile'); }, tick(dt, t, on) {
    if (!r || still) return; hand.tick(dt); if (!on) return; clock += dt * 1000; const end = units.at(-1).t1 || 1500; if (clock > end + 900) { clock = 0; last = -2; } const i = units.findIndex((u) => clock < u.t1); const u = i < 0 ? null : units[i];
    head.position.x = u ? u.x + ((clock - u.t0) / Math.max(1, u.t1 - u.t0)) * u.len : X0 + L; head.visible = units[0].kind !== 'caption';
    if (i !== last) { last = i; if (units[0].kind === 'caption') { tell('no hands, just words'); hand.pose('rest'); } else if (u?.letter) { hand.pose(LETTER.has(u.letter) ? u.letter : 'rest'); tell(u.letter); } else { hand.pose(u ? 'ily' : 'rest'); tell(u ? `clip: ${u.gloss}` : '…'); if (u) hand.pose('rest'); } }
  } };
}
const LETTER = new Set('ABCDEFGHIJKLMNOPQRSTUVWXYZ');

/* ---------------- 7: two lanes ---------------- */
function send(place) {
  island(place, 6.5, { squash: 0.5 }); const phone = group(place, [-4.7, 0, 0.2]); piece(phone, roundBox(1.9, 3.6, 0.34, 0.26, 5), INK, [0, 1.95, 0], { line: 0 }); const scr = board(phone, 1.62, 3.1, () => {}, [0, 1.97, 0.185], { res: 2.2 }); const pc = group(place, [4.6, 0, 0]); piece(pc, roundBox(2.2, 3.3, 1.7, 0.24, 5), HUE.white, [0, 1.68, 0], { line: 0.06 }); [2.6, 1.9, 1.2].forEach((y, i) => { piece(pc, roundBox(1.7, 0.48, 0.12, 0.09, 3), COLOURS[i], [0, y, 0.86], { line: 0.035 }); piece(pc, ball(0.07), '#fff', [0.62, y, 0.94], { line: 0 }); }); label(pc, 'Pipeline', 2.0, 0.4, [0, 0.6, 0.87], { size: 23 });
  const pipe = (y, r, col) => { const m = piece(place, new THREE.CylinderGeometry(r, r, 6.4, 30, 1, true), '#fff', [0, y, 0], { rot: [0, 0, Math.PI / 2], line: 0, shadow: false, mat: new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false }) }); for (const x of [-3.2, 3.2]) piece(place, new THREE.TorusGeometry(r, 0.07, 10, 36), INK, [x, y, 0], { rot: [0, Math.PI / 2, 0], line: 0 }); return m; }; const fat = pipe(2.75, 0.62, HUE.sky); const thin = pipe(1.1, 0.36, HUE.mango);
  const blobs = Array.from({ length: 9 }, (_, i) => piece(place, ball(0.2 + (i % 3) * 0.06), [HUE.punch, HUE.mango, HUE.mint][i % 3], [0, 2.75, 0], { line: 0.035 })); const notes = Array.from({ length: 2 }, () => { const g = group(place); piece(g, roundBox(0.62, 0.42, 0.08, 0.05, 2), '#fff', [0, 0, 0], { line: 0.035 }); board(g, 0.56, 0.36, (c, w, h) => { c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.moveTo(2, 4); c.lineTo(w / 2, h * 0.6); c.lineTo(w - 2, 4); c.stroke(); }, [0, 0, 0.05]); return g; });
  const paper = sheet(place, 5.6, 3.1, () => {}, [0, 5.35, -0.8], { res: 2.6, color: '#4a3b30', line: 0.055 }); const wire = D.wire; const NOTE = {
    sound: [['640 raw bytes', '#ffe3a1'], ['one slice of sound,', '#fff3df'], ['50 of them every second', '#fff3df'], ['no words, no labels', '#cbb9a6']],
    typed: [['{ "type": "text",', '#ffe3a1'], ['  "text": "hello my name is Nikita" }', '#fff3df'], ['', ''], ['skips the listening, goes straight to tidying', '#cbb9a6']],
    reply: [['{ "type": "render",', '#ffe3a1'], [`  "caption": "${wire.caption}",`, '#fff3df'], [`  "modality": "${wire.modality}",`, '#fff3df'], [`  "units": [ ${wire.units.length} pieces ] }`, '#fff3df']] };
  const say = $('#send-say'); let mode = 'sound';
  const ui = choices($('#lane'), (k) => { mode = k; paper.face.redraw((c, w, h) => { c.textAlign = 'left'; let px = 25; const face = () => { c.font = `600 ${px}px ui-monospace, "SF Mono", Menlo, monospace`; }; do { px -= 0.5; face(); } while (NOTE[k].some(([t]) => c.measureText(t).width > w - 20)); NOTE[k].forEach(([t, col], i) => { c.fillStyle = col; c.fillText(t, 10, 38 + i * ((h - 40) / 3.4)); }); }); if (!still) { paper.rotation.x = -1.2; go(paper.rotation, { x: 0, duration: 0.5, ease: 'back.out(1.6)' }); } fat.material.opacity = k === 'sound' ? 0.42 : 0.18; thin.material.opacity = k === 'sound' ? 0.18 : 0.48; say.textContent = { sound: 'Audio is continuous, so it travels as raw binary frames on the wide lane.', typed: 'Typed text travels as a small JSON message on the narrow lane.', reply: 'The sign plan: which clips to play, which letters to spell, and for how long.' }[k]; });
  scr.redraw((c, w, h) => { c.fillStyle = '#e9f4f8'; c.beginPath(); c.roundRect(0, 0, w, h, 18); c.fill(); const row = (y, t, col, right) => { c.font = font(16); const W = Math.min(w - 26, c.measureText(t).width + 20); c.fillStyle = col; c.beginPath(); c.roundRect(right ? w - W - 10 : 10, y, W, 34, 12); c.fill(); c.fillStyle = INK; c.textAlign = 'left'; c.fillText(t, (right ? w - W - 10 : 10) + 10, y + 18); }; row(24, 'hello my…', '#fff', true); row(78, 'HELLO', HUE.mint); row(120, 'POSS-ME', HUE.mint); row(162, 'NAME', HUE.mint); row(204, 'N·I·K·I·T·A', HUE.mango); c.fillStyle = HUE.punch; c.beginPath(); c.arc(w / 2, h - 28, 17, 0, 7); c.fill(); });
  place.pick(phone, 'Client\nOne connection for the whole session'); place.pick(pc, 'Server\nAll pipeline stages run here'); place.pick(paper, 'Message contents\nRecorded from a real run');
  return { enter(first) { if (first) ui.start('sound'); }, tick(dt, t, on) { if (!on) return; blobs.forEach((b, i) => { const u = (t * 0.3 + i / 9) % 1; b.visible = mode === 'sound' || i % 4 === 0; b.position.set(-3.2 + u * 6.4, 2.75 + Math.sin(u * 14 + i * 2) * 0.26, Math.cos(u * 11 + i) * 0.2); }); notes.forEach((n, i) => { const u = (t * 0.22 + i / 2) % 1; const d = mode === 'typed' ? 1 : -1; n.position.set(d * (-3.0 + u * 6.0), 1.1, 0); n.rotation.z = Math.sin(t * 3 + i) * 0.08; n.visible = mode !== 'sound' || i === 0; }); } };
}

/* ---------------- 8: a gate that shuts by itself ---------------- */
function check(place) {
  island(place, 6.5, { squash: 0.5 }); const G = [['clean', 'Clear', 7], ['noisy', 'With ums', 4], ['oov', 'New words', 5]]; const tiles = []; let x = -6.15;
  G.forEach(([k, name, n], gi) => { const cols = Math.ceil(n / 2); const w = cols * 0.94 + 0.16; const b = group(place, [x + w / 2, 0, -0.4]); piece(b, roundBox(w + 0.1, 2.9, 0.26, 0.14, 4), '#fff8ec', [0, 1.75, -0.2], { line: 0.05 }); label(b, name, w, 0.44, [0, 3.0, -0.05], { size: 28 }); D.whole.rows.filter((r) => r[0] === k).forEach((r, i) => { const t = group(b, [(i % cols - (cols - 1) / 2) * 0.94, 2.2 - Math.floor(i / cols) * 1.1, 0.05]); t.body = piece(t, roundBox(0.84, 0.92, 0.26, 0.13, 4), HUE.mint, [0, 0, 0], { line: 0.045, own: true }); t.face = board(t, 0.62, 0.62, () => {}, [0, 0, 0.145]); t.text = r[1]; place.pick(t, () => `“${t.text}”\n${t.ok ? `Right: ${t.got}` : `Expected ${t.want}. Got ${t.got}`}`); tiles.push(t); }); void gi; x += w + 0.26; });
  const wall = group(place, [4.95, 0, 0]); for (const s of [-1, 1]) piece(wall, roundBox(0.44, 3.4, 0.7, 0.14, 4), '#b7a9da', [s * 1.2, 1.7, 0], { line: 0.055 }); piece(wall, roundBox(3.0, 0.5, 0.8, 0.16, 4), '#b7a9da', [0, 3.55, 0], { line: 0.055 }); const door = group(wall, [0, 3.3, 0]); for (let i = 0; i < 5; i += 1) piece(door, roundBox(0.22, 2.8, 0.18, 0.07, 3), HUE.punch, [-0.8 + i * 0.4, -1.75, 0], { line: 0.035 }); const flag = sheet(place, 2.6, 0.8, () => {}, [4.95, 4.45, 0.3], { res: 2.4 }); const car = group(place, [4.95, 0.55, 2.2]); piece(car, roundBox(1.0, 0.8, 0.9, 0.16, 4), HUE.mango, [0, 0, 0], { line: 0.05 }); label(car, 'a change', 0.94, 0.4, [0, 0, 0.46], { size: 22, color: '#fff' }); place.pick(car, 'A code change\nRejected while the gate is closed'); place.pick(wall, 'Evaluation gate\nCloses if any score drops by more than 0.02');
  const n = $('#right'); const say = $('#check-say');
  const ui = choices($('#rule'), (v) => { const run = v === 'off' ? D.broken : D.whole; const rows = run.rows; let ok = 0; tiles.forEach((t) => { const r = rows.find((q) => q[1] === t.text); t.want = r[2]; t.got = r[3] || 'nothing'; const was = t.ok; t.ok = r[2] === r[3]; ok += t.ok; if (was !== t.ok) { if (!still && was !== undefined) go(t.rotation, { y: t.rotation.y + Math.PI * 2, duration: 0.6 }); t.body.material.color.set(t.ok ? HUE.mint : HUE.punch); t.face.redraw((c, w, h) => (t.ok ? tick : cross)(c, w / 2, h / 2, w * 0.6)); } }); n.textContent = ok; const shut = run.blocked.length > 0; go(door.scale, { y: shut ? 1 : 0.05, duration: 0.5, ease: shut ? 'bounce.out' : 'power2.inOut' }); go(car.position, { z: shut ? 2.2 : -2.2, duration: 0.9, delay: shut ? 0 : 0.45, ease: 'power1.inOut' }); flag.body.material.color.set(shut ? '#fbe0db' : '#e3f1e6'); flag.face.redraw((c, w, h) => { c.fillStyle = INK; c.textAlign = 'center'; c.font = font(33); c.fillText(shut ? 'Blocked' : 'Accepted', w / 2, h / 2 + 2); }); mood(shut ? 'sad' : 'smile'); say.textContent = shut ? 'Every sentence with a filler now fails. The gate detects the score drop and rejects the change.' : 'The two misses involve “going” and “coffee”, words the rules do not handle yet. This score is the baseline.'; });
  return { enter(first) { if (first) ui.start('on'); }, leave() { mood('smile'); } };
}

/* ---------------- 9 ---------------- */
function run(place) {
  island(place, 6.0, { squash: 0.56 }); const pc = laptop(place, [-0.5, 0, -0.6], { rows: 13, h: 4.2 }); const T = D.typed;
  const feed = { demo: [['make demo', 'in'], ...T.demo.filter((l) => l.trim()).slice(0, 12).map((l) => [l.trim(), l.includes('gloss') ? 'good' : l.includes('render') ? 'dim' : ''])], test: [['make test', 'in'], ...T.test.map((l) => [l, l.includes('passed') ? 'good' : ''])], eval: [['make eval', 'in'], ...T.eval.map((l) => [l, l.startsWith('OK') ? 'good' : l.startsWith('oov') ? 'bad' : ''])] };
  const say = $('#run-say'); const ui = choices($('#cmds'), (k) => { pc.run(feed[k]); say.textContent = { demo: 'Four sentences translated to gloss. “fs:” marks fingerspelling.', test: '54 automated tests, each checking one behavior.', eval: 'The 16 evaluation sentences, scored by category. Unknown words are the weak spot.' }[k]; });
  return { enter(first) { if (first) ui.start('demo'); }, tick(dt) { pc.tick(dt); } };
}

/* ================= the documentation around the parts ================= */

/* What each gloss means, in plain English. IX- is pointing, POSS- is "belonging to". */
const MEANS = { HELLO: 'hello', 'THANK-YOU': 'thank you', PLEASE: 'please', SORRY: 'sorry', NAME: 'name', GOOD: 'good', BAD: 'bad', MORNING: 'morning', WANT: 'want', NEED: 'need', HELP: 'help', UNDERSTAND: 'understand', KNOW: 'know', LEARN: 'learn', SIGN: 'sign', LANGUAGE: 'language', YES: 'yes', NO: 'no', NOT: 'not', TODAY: 'today', TOMORROW: 'tomorrow', YESTERDAY: 'yesterday', NOW: 'now', LATER: 'later', WEEK: 'week', 'IX-ME': 'I, me (point to yourself)', 'IX-YOU': 'you (point to them)', 'IX-HE': 'he (point to him)', 'IX-SHE': 'she (point to her)', 'IX-WE': 'we', 'IX-THEY': 'they', 'POSS-ME': 'my', 'POSS-YOU': 'your', WHO: 'who', WHAT: 'what', WHEN: 'when', WHERE: 'where', WHY: 'why', HOW: 'how' };
const meaning = (g) => (g.how === 'spell' ? (/^\d[\d,.]*$/.test(g.gloss) ? `the number ${g.gloss}` : `spelled ${[...g.gloss].join('-')}`) : MEANS[g.gloss] || g.gloss.toLowerCase());

/* ---------------- what it is ---------------- */
function about(place) {
  island(place, 6.6, { squash: 0.5 });
  const bubble = group(place, [-4.2, 2.3, 0]);
  sheet(bubble, 3.0, 1.0, (c, W, H) => { c.fillStyle = INK; c.textAlign = 'center'; c.font = font(25); c.fillText('“hello my name is Nikita”', W / 2, H / 2); }, [0, 0, 0], { r: 0.4, line: 0.045 });
  piece(bubble, new THREE.ConeGeometry(0.2, 0.5, 3), '#ffffff', [0.6, -0.6, 0], { rot: [0, 0, Math.PI], line: 0.03 });
  const mic = group(place, [-4.2, 0, 0.4]); more.mic(mic); mic.scale.setScalar(1.7);
  place.pick(bubble, 'Input: speech\nStreamed in 20-millisecond frames');
  const out = translate('hello my name is Nikita');
  const row = group(place, [1.3, 2.75, -0.2]);
  let x = 0; const chips = out.glosses.map((g, i) => { const c = chip(row, g.gloss, g.how === 'spell' ? HUE.mango : HUE.mint, { h: 0.62, px: 30 }); c.position.x = x + c.w / 2; x += c.w + 0.16; place.pick(c, `${g.gloss}\nMeans “${meaning(g)}”`); void i; return c; });
  row.position.x -= x / 2 - 1.3;
  const hand = makeHand(place, [2.6, 0.55, 0.5], { scale: 0.62 }); place.pick(hand, 'Fingerspelling\nThe hand spells names letter by letter');
  word(place, 'ASL word order', 0.3, [2.6, 3.55, -0.2], { edge: '#fffaf2' });
  let t = 0; const letters = [...'NIKITA'];
  return { tick(dt, time, on) { chips.forEach((c, i) => { c.position.y = Math.sin(time * 1.6 + i) * 0.06; }); if (!on || still) { hand.tick(dt); return; } t += dt; const k = Math.floor(t / 0.55) % (letters.length + 2); hand.pose(k < letters.length ? letters[k] : 'rest'); hand.tick(dt); } };
}

/* ---------------- why: English order against ASL order ---------------- */
function why(place) {
  island(place, 6.6, { squash: 0.5 });
  const r = translate('I want to learn sign language tomorrow');
  const lineUp = (list, y) => { let x = 0; list.forEach((c) => { c.home = [x + c.w / 2, y]; x += c.w + 0.18; }); list.forEach((c) => { c.home[0] -= x / 2; c.position.set(c.home[0], c.home[1], 0); }); };
  const eng = r.words.map((w) => { const c = chip(place, w.t, '#ffffff', { h: 0.66, px: 32 }); c.w0 = w; return c; });
  const asl = r.glosses.map((g) => { const c = chip(place, g.gloss, g.moved ? HUE.sky : HUE.mint, { h: 0.66, px: 32 }); c.g = g; return c; });
  lineUp(eng, 2.2); lineUp(asl, 2.2);
  eng.forEach((c) => place.pick(c, `${c.w0.t}\n${r.dropped.includes(c.w0.id) ? 'Dropped in ASL' : 'English word order'}`));
  asl.forEach((c) => place.pick(c, `${c.g.gloss}\nMeans “${meaning(c.g)}”${c.g.moved ? '. Moved to the front' : ''}`));
  const tag = word(place, 'English caption', 0.34, [0, 3.4, 0], { edge: '#fffaf2' }); const say = $('#why-say');
  const set = (m) => {
    const toAsl = m === 'asl';
    [...eng, ...asl].forEach((c) => window.gsap.killTweensOf([c.position, c.scale]));
    if (toAsl) {
      eng.forEach((c) => { const g = asl.find((x) => x.g.id === c.w0.id); if (g) go(c.position, { x: g.home[0], duration: 0.7, ease: 'power2.inOut' }); else go(c.position, { y: 0.4, z: 1.2, duration: 0.6, ease: 'power2.in' }); go(c.scale, { x: 0.001, y: 0.001, z: 0.001, duration: 0.3, delay: 0.65 }); });
      asl.forEach((c, i) => { c.scale.setScalar(0.001); go(c.scale, { x: 1, y: 1, z: 1, duration: 0.4, delay: 0.75 + i * 0.05, ease: 'back.out(1.8)' }); });
    } else {
      asl.forEach((c) => go(c.scale, { x: 0.001, y: 0.001, z: 0.001, duration: 0.25 }));
      eng.forEach((c, i) => { c.position.set(c.home[0], c.home[1], 0); c.scale.setScalar(0.001); go(c.scale, { x: 1, y: 1, z: 1, duration: 0.4, delay: 0.25 + i * 0.04, ease: 'back.out(1.8)' }); });
    }
    tag.say(toAsl ? 'ASL gloss' : 'English caption');
    say.textContent = toAsl ? '“Tomorrow” moves to the front, “to” is dropped, and “I” becomes IX-ME, a point to oneself. This written form of signs is called gloss.' : 'A caption keeps English word order, which is not the order a signer uses.';
  };
  asl.forEach((c) => c.scale.setScalar(0.001));
  const ui = choices($('#order-view'), set);
  return { enter(first) { if (first) ui.start('english'); } };
}

/* ---------------- objectives ---------------- */
const GOALS = [
  { title: 'Real time', icon: 'clock', color: HUE.sky, tip: 'Real time\nEach sentence planned within a two-second budget' },
  { title: 'Never blank', icon: 'film', color: HUE.mango, tip: 'Never blank\nA sign clip, else fingerspelling, else a caption' },
  { title: 'Swappable stages', icon: 'plug', color: HUE.mint, tip: 'Swappable stages\nEach rule-based stage can be replaced by a trained model' },
];
function goal(place) { const list = [...document.querySelectorAll('#goals li')]; return stands(place, GOALS, { pick: (i) => list.forEach((li, k) => li.classList.toggle('on', k === i)) }); }

/* ---------------- architecture ---------------- */
const ARCH = {
  kinds: { audio: { color: HUE.punch }, text: { color: HUE.mango }, plan: { color: HUE.violet }, ctl: { color: HUE.sky } },
  floors: [
    { name: 'Client', color: '#fbe3dc', depth: 2.3, nodes: [
      { id: 'mic', name: 'Microphone', icon: 'mic', at: [-3.6, 0.1], role: 'Streams sound in 20-millisecond frames.', file: 'clients/' },
      { id: 'typed', name: 'Text input', icon: 'words', at: [0, 0.1], role: 'Sends typed sentences instead of sound.', file: 'clients/' },
      { id: 'view', name: 'Display', icon: 'browser', at: [3.6, 0.1], role: 'Receives the sign plan and caption.', file: 'clients/' },
    ] },
    { name: 'Gateway', color: '#fdf0d8', depth: 2.3, nodes: [
      { id: 'ws', name: 'WebSocket server', icon: 'send', at: [-3.6, 0], role: 'One connection: a binary lane for audio and a JSON lane for control.', file: 'gateway/server.py' },
      { id: 'health', name: 'Health check', icon: 'check', at: [0, 0], role: 'GET /healthz answers 200 for containers and monitors.', file: 'gateway/server.py' },
      { id: 'config', name: 'Settings', icon: 'gear', at: [3.6, 0], role: 'Defaults, then config file, .env, environment and flags.', file: 'core/config.py' },
    ] },
    { name: 'Pipeline', color: '#e7f1ea', depth: 4.0, nodes: [
      { id: 'vad', name: 'Voice detection', icon: 'sound', at: [-4.35, -0.85], role: 'Finds where speech starts and ends.', file: 'stages/vad.py' },
      { id: 'asr', name: 'Recognition', icon: 'words', at: [-1.45, -0.85], role: 'Speech to text: scripted, or Whisper.', file: 'stages/asr.py' },
      { id: 'nlu', name: 'Normalizer', icon: 'broom', at: [1.45, -0.85], role: 'Removes fillers and repeats; tags names.', file: 'stages/nlu.py' },
      { id: 'trans', name: 'Translator', icon: 'swap', at: [4.35, -0.85], role: 'English to ASL gloss, with a confidence per sign.', file: 'stages/translation.py' },
      { id: 'dict', name: 'Sign dictionary', icon: 'drawers', at: [-4.35, 0.95], role: '39 signs with clip ids and lengths. No clips recorded yet.', file: 'data/sign_dictionary.py' },
      { id: 'fs', name: 'Fingerspelling', icon: 'hand', at: [-1.45, 0.95], role: 'Letter-by-letter timing for names and unknown words.', file: 'stages/fingerspell.py' },
      { id: 'prod', name: 'Planner', icon: 'film', at: [1.45, 0.95], role: 'Clip, fingerspelling or caption, within the time budget.', file: 'stages/production.py' },
      { id: 'render', name: 'Renderer', icon: 'printer', at: [4.35, 0.95], role: 'Packs the timed units and a gloss caption.', file: 'stages/rendering.py' },
    ] },
    { name: 'Quality', color: '#e3eef6', depth: 2.3, nodes: [
      { id: 'whisper', name: 'Whisper model', icon: 'cloud', at: [-4.35, 0], role: 'Optional speech model, run locally, downloaded once.' },
      { id: 'eval', name: 'Evaluation gate', icon: 'score', at: [-1.45, 0], role: '16 test sentences; a drop in score fails the build.', file: 'eval/harness.py' },
      { id: 'tests', name: 'Tests', icon: 'check', at: [1.45, 0], role: '54 automated tests.', file: 'tests/' },
      { id: 'ci', name: 'CI', icon: 'gear', at: [4.35, 0], role: 'GitHub Actions on Python 3.10, 3.11 and 3.12.', file: '.github/workflows/' },
    ] },
  ],
  links: [
    { from: 'mic', to: 'ws', kind: 'audio' }, { from: 'typed', to: 'ws', kind: 'text' }, { from: 'ws', to: 'view', kind: 'plan' },
    { from: 'config', to: 'ws', kind: 'ctl' }, { from: 'ws', to: 'vad', kind: 'audio' }, { from: 'vad', to: 'asr', kind: 'audio' }, { from: 'asr', to: 'whisper', kind: 'ctl', note: 'optional, local' },
    { from: 'asr', to: 'nlu', kind: 'text' }, { from: 'nlu', to: 'trans', kind: 'text' }, { from: 'trans', to: 'prod', kind: 'plan' }, { from: 'dict', to: 'prod', kind: 'plan' }, { from: 'fs', to: 'prod', kind: 'plan' },
    { from: 'prod', to: 'render', kind: 'plan' }, { from: 'render', to: 'ws', kind: 'plan' }, { from: 'eval', to: 'trans', kind: 'ctl' }, { from: 'ci', to: 'tests', kind: 'ctl' }, { from: 'ci', to: 'eval', kind: 'ctl' },
  ],
  views: {
    all: { say: 'All connections. Color shows what travels: audio, text, the sign plan, or control and checks.' },
    path: { path: ['mic', 'ws', 'vad', 'asr', 'nlu', 'trans', 'prod', 'render', 'ws', 'view'], say: 'The main path: sound enters at the gateway, passes through each stage and returns to the display as a timed sign plan.' },
    plan: { links: (l) => l.to === 'prod' || l.from === 'prod', nodes: ['trans', 'dict', 'fs', 'prod', 'render'], say: 'The planner picks, for each sign, a recorded clip if one exists and time allows, otherwise fingerspelling, and a caption when time runs out.' },
    quality: { links: (l) => ['eval', 'ci', 'tests'].includes(l.from), nodes: ['eval', 'tests', 'ci', 'trans'], say: 'Every push runs 54 tests and the evaluation gate on three Python versions. A rule change that lowers the score fails the build.' },
  },
};
function architecture(place) { const b = building(place, ARCH, { say: $('#arch-say') }); const ui = choices($('#views'), (v) => b.show(v)); return { spin: b.rig, enter(first) { if (first) ui.start('all'); }, tick: b.tick }; }

/* ---------------- workflow ---------------- */
const C = [-4.1, 0, 4.1]; const R = [-5.4, -3.6, -1.8, 0, 1.8, 3.6, 5.4];
const FLOW = {
  nodes: {
    up: { kind: 'start', text: 'Audio frames', at: [C[1], R[0]], say: 'The client streams sound in 20-millisecond frames.' },
    talk: { kind: 'ask', text: 'Speech?', at: [C[1], R[1]], say: 'Is it loud enough, for long enough, to count as speech?' },
    noise: { kind: 'stop', text: 'Ignored', at: [C[0], R[1]], say: 'Too short or too quiet: treated as noise, and nothing is sent.' },
    asr: { kind: 'step', text: 'Transcribe', at: [C[1], R[2]], say: 'Speech recognition turns the sentence into text.' },
    tidy: { kind: 'step', text: 'Normalize', at: [C[1], R[3]], say: 'Fillers and repeated words are removed; names are tagged for spelling.' },
    gloss: { kind: 'step', text: 'Reorder to gloss', at: [C[1], R[4]], say: 'The translator rewrites the sentence in ASL word order.' },
    time: { kind: 'ask', text: 'Time left?', at: [C[1], R[5]], say: 'Is there enough of the two-second budget left to show signs?' },
    cap: { kind: 'you', text: 'Caption only', at: [C[2], R[5]], say: 'Out of time: the gloss is shown as a caption, so the viewer is never left blank.' },
    known: { kind: 'ask', text: 'In dictionary?', at: [C[1], R[6]], say: 'Is the sign one of the 39 in the dictionary?' },
    clip: { kind: 'good', text: 'Sign clip', at: [C[0], R[6]], say: 'A recorded sign clip is scheduled. (The clips themselves are not recorded yet.)' },
    spell: { kind: 'good', text: 'Fingerspell', at: [C[2], R[6]], say: 'Not in the dictionary, such as a name: it is spelled letter by letter.' },
  },
  edges: [
    { from: 'up', to: 'talk' }, { from: 'talk', to: 'noise', when: 'no' }, { from: 'talk', to: 'asr', when: 'yes' },
    { from: 'asr', to: 'tidy' }, { from: 'tidy', to: 'gloss' }, { from: 'gloss', to: 'time' },
    { from: 'time', to: 'cap', when: 'no' }, { from: 'time', to: 'known', when: 'yes' },
    { from: 'known', to: 'clip', when: 'yes' }, { from: 'known', to: 'spell', when: 'no' },
  ],
};
function flow(place) {
  const ask = {}; const rows = [...document.querySelectorAll('#asks [data-ask]')];
  const board = flowBoard(place, { ...FLOW, answer: (id) => ask[id] }, { w: 12.6, d: 12.4, say: $('#flow-say'), token: 'ball' });
  let soon = null;
  rows.forEach((row) => { const c = choices(row, (v) => { ask[row.dataset.ask] = v; soon?.kill?.(); soon = later(0.05, () => board.play()); }); c.start(row.querySelector('[aria-pressed="true"]')?.value || row.querySelector('button').value); });
  $('#replay').addEventListener('click', () => board.play());
  return { enter() { board.play(); }, tick: board.tick };
}

/* ---------------- results ---------------- */
const RES = await (await fetch('data/sign-results.json')).json();
function results(place) { const t = tubes(place, RES.bars, { at: [0, 0, -1.0] }); const f = fixes(place, RES.fixes, { at: [0, 0, 2.6], w: 2.15 }); return { enter() { t.rise(); f.flip(); }, tick: t.tick }; }

/* ---------------- conclusion ---------------- */
function end(place) {
  return ending(place, [
    { title: 'Streaming', icon: 'send', color: HUE.sky, tip: 'Streaming end to end\nFrom sound frames to a timed sign plan over one connection' },
    { title: 'Never blank', icon: 'film', color: HUE.mango, tip: 'Never blank\nClip, fingerspelling or caption, whatever time allows' },
    { title: 'Measured', icon: 'score', color: HUE.mint, tip: 'Measured\nAn evaluation gate guards every change' },
    { title: 'Swappable', icon: 'plug', color: HUE.punch, tip: 'Swappable\nEach stage can become a trained model' },
  ]);
}

/* ---------------- live demo: type a sentence, watch the plan play ---------------- */
function live(place) {
  island(place, 6.6, { squash: 0.5 });
  const hand = makeHand(place, [-3.4, 1.55, 0.2], { scale: 0.95 }); place.pick(hand, 'Fingerspelling hand\nShapes of the American manual alphabet');
  const screen = sheet(place, 5.2, 3.0, () => {}, [1.9, 2.25, -0.4], { res: 2.2, line: 0.055 });
  piece(place, roundBox(0.2, 0.8, 0.2, 0.08, 3), HUE.slate, [1.9, 0.4, -0.5], { line: 0.035 });
  place.pick(screen, 'The current sign\nWord signs show their meaning until recorded clips are added');
  const strip = group(place, [0, 0.35, 2.3]); let tiles = []; let head = null;
  const show = (u, g) => screen.face.redraw((c, W, H) => {
    c.fillStyle = '#fffaf2'; c.fillRect(0, 0, W, H); c.textAlign = 'center';
    if (!u) { c.fillStyle = '#9a8471'; c.font = font(30); c.fillText('Type a sentence and press Play', W / 2, H / 2); return; }
    if (u.kind === 'letter') { c.fillStyle = HUE.mango; c.font = font(150); c.fillText(u.letter, W / 2, H * 0.46); c.fillStyle = '#7d6857'; c.font = font(28, { weight: 500 }); c.fillText(`fingerspelling ${g.gloss}`, W / 2, H * 0.84); return; }
    if (u.kind === 'caption') { c.fillStyle = INK; c.font = font(34); c.fillText('Caption only', W / 2, H * 0.3); c.font = font(28, { weight: 500 }); c.fillText(u.gloss, W / 2, H * 0.55); c.fillStyle = '#9a8471'; c.font = font(22, { weight: 500 }); c.fillText('no time left to show signs', W / 2, H * 0.8); return; }
    c.fillStyle = HUE.mint; c.beginPath(); c.roundRect(W * 0.08, H * 0.12, W * 0.84, H * 0.5, 22); c.fill(); c.fillStyle = '#fff'; c.font = font(64); c.fillText(u.gloss, W / 2, H * 0.37);
    c.fillStyle = INK; c.font = font(30, { weight: 500 }); c.fillText(`means “${MEANS[u.gloss] || u.gloss.toLowerCase()}”`, W / 2, H * 0.74); c.fillStyle = '#9a8471'; c.font = font(20, { weight: 500 }); c.fillText(`sign clip ${u.gloss}: not recorded yet (${u.ms} ms)`, W / 2, H * 0.9);
  });
  show(null);
  const input = $('#live-text'); const out = $('#live-out'); const say = $('#live-say');
  let plan = null; let k = -1; let t = 0;
  const build = () => {
    const r = translate(input.value.slice(0, 140)); plan = r;
    for (const o of tiles) strip.remove(o); tiles = []; let x = 0;
    r.glosses.forEach((g) => { const c = chip(strip, g.how === 'spell' ? `fs:${g.gloss}` : g.gloss, g.how === 'spell' ? HUE.mango : HUE.mint, { h: 0.6, px: 28, d: 0.3 }); c.position.x = x + c.w / 2; c.g = g; x += c.w + 0.14; tiles.push(c); place.pick(c, `${c.g.gloss}\nMeans “${meaning(c.g)}”`); });
    tiles.forEach((c) => { c.position.x -= x / 2; });
    if (!head) { head = piece(place, new THREE.ConeGeometry(0.16, 0.34, 18), HUE.punch, [0, 1.25, 2.3], { rot: [Math.PI, 0, 0], line: 0.03 }); }
    out.replaceChildren(...r.glosses.map((g) => { const li = document.createElement('li'); const b = document.createElement('b'); b.textContent = g.how === 'spell' ? `fs:${g.gloss}` : g.gloss; const sp = document.createElement('span'); sp.textContent = meaning(g); li.append(b, sp); return li; }));
    say.textContent = r.glosses.length ? `Gloss: ${caption(r)}. In English: ${r.glosses.map(meaning).join(', ')}.` : 'No words to translate.';
  };
  const play = () => { build(); k = -1; t = 0; if (still && plan.units.length) { k = plan.units.length - 1; step(); } };
  const step = () => { const u = plan.units[k]; const g = u && plan.glosses.find((x) => x.id === u.id); show(u, g || {}); hand.pose(u?.kind === 'letter' ? u.letter : 'rest'); const tile = tiles.find((c) => c.g.id === u?.id); if (tile && head) go(head.position, { x: tile.position.x, duration: 0.25 }); tiles.forEach((c) => go(c.position, { y: c === tile ? 0.25 : 0, duration: 0.2 })); };
  $('#live-play').addEventListener('click', play); input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); play(); } });
  for (const b of document.querySelectorAll('#live-try button')) b.addEventListener('click', () => { input.value = b.value; play(); });
  return { enter(first) { if (first) play(); }, tick(dt, time, on) {
    hand.tick(dt);
    if (!on || still || !plan || !plan.units.length) return;
    t += dt * 1000; const u = plan.units[k];
    if (k < 0 || t > (u ? u.ms + u.gap : 0) * 1.6) { t = 0; k += 1; if (k >= plan.units.length) { k = -2; show(null); hand.pose('rest'); later(1.6, () => { if (k === -2) { k = -1; } }); return; } step(); }
  } };
}

const G = 31;
await createWorld({
  robot: { knob: HUE.sky },
  stops: [
    { at: [0, 0, 0], size: [13.4, 6.6], aim: [0, 1.6, 0], pitch: 14, robot: null, build: about },
    { at: [G, 0, -2], size: [12.2, 7.6], aim: [0, 2.3, 0], pitch: 12, robot: [5.2, 0, 1.6, -0.5], build: goal },
    { at: [G * 2, 1, 2], size: [13.6, 6.0], aim: [0, 1.6, 0], pitch: 14, robot: [-5.6, 0, 1.4, 0.4], build: why },
    { at: [G * 3, 0, -2], size: [16.6, 9.2], aim: [-1.1, 1.9, 0], pitch: 30, yaw: -12, robot: null, build: architecture },
    { at: [G * 4, 0, 2], size: [13.2, 13.0], aim: [0, 0, 0.2], pitch: 62, robot: null, build: flow },
    { at: [G * 5, 0, 0], size: [13.6, 7.6], aim: [0, 0.35, 0], pitch: 38, robot: [1.25, -0.4, -4.1, 0], build: (p) => map(p, PARTS) },
    { at: [G * 6, 0, -3], size: [13.4, 6.2], aim: [0, 1.75, 0], pitch: 14, robot: [-5.6, 0, 1.9, 0.5], build: hear },
    { at: [G * 7, 1, 2], size: [12.8, 6.8], aim: [0, 2.15, 0], pitch: 13, robot: [1.0, 0, 2.3, 0], build: write },
    { at: [G * 8, 0, -2], size: [13.0, 6.2], aim: [0, 1.6, 0], pitch: 17, robot: [-4.7, 0, 2.1, 0.5], build: tidy },
    { at: [G * 9, 1, 2], size: [13.6, 7.6], aim: [0.1, 2.7, 0], pitch: 10, robot: [5.75, 0, 0.7, -0.5], build: order },
    { at: [G * 10, 0, -3], size: [13.0, 6.4], aim: [0, 2.0, 0], pitch: 17, robot: [3.1, 0, -1.7, 0.1], build: show },
    { at: [G * 11, 1, 2], size: [12.8, 8.2], aim: [0, 3.2, 0], pitch: 9, robot: [0, 0, 2.5, 0], build: send },
    { at: [G * 12, 0, -2], size: [13.8, 6.8], aim: [0.1, 2.3, 0], pitch: 12, robot: [2.75, 0, 2.4, 0.2], build: check },
    { at: [G * 13, 1, 2], size: [13.0, 8.4], aim: [0, 2.3, 0.8], pitch: 16, robot: null, build: results },
    { at: [G * 14, 0, -2], size: [12.0, 7.0], aim: [0, 1.9, 0], pitch: 14, robot: [0, 0, 2.1, 0], build: end },
    { at: [G * 15, 1, 2], size: [13.2, 6.8], aim: [0, 1.9, 0.6], pitch: 14, robot: null, build: live },
    { at: [G * 16, 0, 0], size: [10.6, 6.8], aim: [0, 2.35, 0], pitch: 13, robot: [4.1, 0, 1.5, -0.4], build: run },
  ],
});
