/* How scholar-bot is built. Every value shown was recorded from the real code by
   tools/build_guide_data.py; the AI-mode score is match-rules.js, checked against the Python. */

import * as THREE from 'three';
import { createWorld, choices, go, later, still } from './world.js';
import { HUE, INK, piece, group, glass, island, robot, sheet, board, roundBox, ball, pill, disc, font, wrap, flat, word } from './kit.js';
import { $, label, toggles, belt, sign, arch, crowd, walker, map, icons, laptop, copying, COLOURS } from './guide.js';
import { recipe, score, JOBS } from './match-rules.js';
import { building, flowBoard, stands, tubes, fixes, ending, icons as more } from './docs.js';

const D = await (await fetch('data/scholar-guide.json')).json();
const LINES = D.cv.trimEnd().split('\n');
const greek = (c, w, h, col = '#e0d2bf') => { c.fillStyle = col; for (let i = 0; i < 7; i += 1) { c.beginPath(); c.roundRect(w * 0.12, h * (0.12 + i * 0.115), w * [0.5, 0.74, 0.66, 0.74, 0.4, 0.7, 0.56][i], h * 0.05, 6); c.fill(); } };
const mood = (m) => window.__world?.bot.mood(m);

const PARTS = [
  { name: 'Read', title: 'It reads the file', does: 'PDF, photo or drawing in. Plain text out.', icon: icons.paper, to: 'read' },
  { name: 'Sort', title: 'It sorts what it finds', does: 'Loose text in. Neat drawers out.', icon: icons.drawers, to: 'sort' },
  { name: 'Think', title: 'It picks a brain', does: 'An AI if one is free. Plain rules if not.', icon: icons.bulb, to: 'think' },
  { name: 'Look', title: 'It looks for jobs', does: 'A job title in. A pile of adverts out.', icon: icons.find, to: 'look' },
  { name: 'Score', title: 'It scores each job', does: 'Two lists of skills in. One number out.', icon: icons.score, to: 'mark' },
  { name: 'Rewrite', title: 'It rewrites the résumé', does: 'The same facts, in the job’s words.', icon: icons.pencil, to: 'rewrite' },
  { name: 'Print', title: 'It prints a clean page', does: 'Neat drawers in. A PDF out.', icon: icons.printer, to: 'print' },
  { name: 'Ask', title: 'It fills the form, then waits', does: 'Nothing is sent until a person says so.', icon: icons.button, to: 'ask' },
  { name: 'Test', title: 'It is checked', does: 'Small tests with a pretend AI, no internet needed.', icon: icons.check, to: 'test' },
];

/* ---------------- 1: four roads to plain text ---------------- */
function read(place) {
  island(place, 6.4, { squash: 0.56 });
  const high = belt(place, 7.6, [-0.4, 1.75, -1.9], { d: 1.3, color: '#a99a88' }); for (const x of [-3.6, 2.8]) piece(place, roundBox(0.3, 1.7, 0.9, 0.1, 3), HUE.lilac, [x, 0.8, -1.9], { line: 0.045 });
  const low = belt(place, 8.6, [0.1, 0.2, 1.3], { d: 1.4 });
  const A = {
    lift: arch(place, 'Text layer (pdfplumber)', [-0.4, 1.9, -1.9], { w: 2.5, h: 1.55, d: 1.4, color: HUE.mint }),
    pic: arch(place, 'Render at 300 dpi', [-2.0, 0.35, 1.3], { w: 2.35, h: 1.55, color: HUE.sky }),
    clean: arch(place, 'Grayscale, sharpen', [0.55, 0.35, 1.3], { w: 1.75, h: 1.55, color: HUE.mango }),
    eye: arch(place, 'OCR (Tesseract)', [2.95, 0.35, 1.3], { w: 2.2, h: 1.55, color: HUE.punch }),
  };
  place.pick(A.lift, 'pdfplumber\nCopies the words already inside a PDF'); place.pick(A.pic, '300 dots per inch\nSharp enough to read small print'); place.pick(A.clean, 'Gray, sharper, twice the contrast\nThat makes letters easier to tell apart'); place.pick(A.eye, 'Tesseract\nA free tool that reads letters in pictures');
  const doc = group(place, [-5.2, 1.2, 1.3]); const page = sheet(doc, 1.05, 1.35, () => {}, [0, 0, 0], { res: 2.4 }); doc.rotation.x = -0.1;
  const face = (kind) => page.face.redraw((c, w, h) => {
    const bg = { photo: '#ead2b0', scan: '#e7e1d8', svg: '#e4f1f7', gray: '#dcdcdc', clean: '#ffffff', pdf: '#ffffff', text: '#ffffff' }[kind]; c.fillStyle = bg; c.fillRect(0, 0, w, h);
    c.save(); if (kind === 'photo' || kind === 'scan') { c.translate(w / 2, h / 2); c.rotate(0.07); c.translate(-w / 2, -h / 2); } greek(c, w, h, { photo: '#b28e63', scan: '#a99c8d', svg: '#8fc1da', gray: '#a5a5a5', clean: '#3b3b3b', text: INK }[kind] || '#c9b79f'); c.restore();
    const tag = { photo: 'PHOTO', scan: 'SCAN', svg: 'SVG', pdf: 'PDF' }[kind]; if (tag) { c.fillStyle = HUE.punch; c.beginPath(); c.roundRect(w - 62, h - 28, 58, 24, 7); c.fill(); c.fillStyle = '#fff'; c.font = font(16); c.textAlign = 'center'; c.fillText(tag, w - 33, h - 15); }
  });
  const out = sheet(place, 2.1, 2.7, () => {}, [5.5, 1.72, -0.5], { res: 2.6 }); out.rotation.y = -0.18;
  const show = (on) => out.face.redraw((c, w) => { c.textAlign = 'left'; if (!on) { c.fillStyle = '#c3b3a0'; c.font = font(20, { weight: 500 }); c.textAlign = 'center'; c.fillText('plain text', w / 2, 130); return; } LINES.slice(0, 15).forEach((l, i) => { c.fillStyle = INK; c.font = font(i ? 13.5 : 18, { weight: i ? 500 : 600, body: true }); let t = l; while (c.measureText(t).width > w - 12) t = t.slice(0, -2); c.fillText(t === l ? l : `${t}…`, 6, 14 + i * 16.4); }); });
  place.pick(out, 'Plain text\nThe only thing the next step ever sees'); sign(place, 'In', [-5.5, 0, 2.6], { color: '#fbefcb' }); sign(place, 'Out', [5.5, 0, 1.7], { color: '#e3f1e6' });
  const w = walker(doc); const say = $('#read-say');
  const SAY = {
    pdf: 'The text layer is already present, so it is copied out directly.',
    scan: 'No text layer, so each page is rendered as an image, cleaned up and read with OCR. If OCR is unavailable, the app reports it instead of returning blank text.',
    photo: 'The photo is converted to grayscale, sharpened and read with OCR.',
    svg: 'The drawing is rendered to an image, then follows the photo path.',
  };
  const ui = choices($('#file'), (kind) => {
    say.textContent = SAY[kind]; show(false); face(kind); w.stop(); doc.visible = true; doc.scale.setScalar(1); doc.position.set(-5.2, 1.2, 1.3);
    const on = { pdf: ['lift'], scan: ['lift', 'pic', 'clean', 'eye'], photo: ['clean', 'eye'], svg: ['pic', 'clean', 'eye'] }[kind]; for (const k in A) A[k].dim(!on.includes(k));
    const Y = 1.15; const pass = (k, kind2) => () => { A[k].flash(); if (kind2) face(kind2); };
    const front = [...(on.includes('pic') ? [{ x: -2.0, y: Y, z: 1.3, t: 0.7 }, pass('pic', 'photo')] : [{ x: -2.0, y: Y, z: 1.3, t: 0.5 }]), { x: 0.55, t: 0.7 }, pass('clean', 'clean'), 0.25, { x: 2.95, t: 0.7 }, pass('eye', 'text'), 0.2, { x: 4.4, y: 1.4, z: 0.9, t: 0.5 }];
    const steps = kind === 'pdf' ? [0.3, { x: -3.7, y: 2.75, z: -1.9, t: 0.7, hop: 0.5 }, { x: -0.4, t: 0.8 }, pass('lift', 'text'), { x: 3.1, t: 0.8 }, { x: 4.6, y: 1.5, z: 0.2, t: 0.6, hop: 0.4 }]
      : kind === 'scan' ? [0.3, { x: -3.7, y: 2.75, z: -1.9, t: 0.7, hop: 0.5 }, { x: -0.4, t: 0.8 }, () => A.lift.dim(true), 0.35, { x: -3.6, y: Y, z: 1.3, t: 0.8, hop: 0.6 }, ...front] : [0.3, ...front];
    w.go(steps, () => { show(true); doc.visible = false; if (!still) go(out.scale, { x: 1.08, y: 1.08, duration: 0.14, yoyo: true, repeat: 1 }); });
  });
  face('pdf'); show(false);
  return { enter(first) { if (first) ui.start('pdf'); }, tick(dt) { high.tick(dt); low.tick(dt); } };
}

/* ---------------- 2: the drawers ---------------- */
function sort(place) {
  island(place, 6.0, { squash: 0.52 });
  const r = D.read; const between = (a, b) => { const i = LINES.indexOf(a) + 1; const j = b ? LINES.indexOf(b) : LINES.length; return [i, j]; };
  const BOXES = {
    contact: ['Contact', [1, 3], [r.email, r.phone, r.location]],
    jobs: ['Jobs', between('WORK EXPERIENCE', 'EDUCATION'), r.experience.map((e) => `${e.title}, ${e.company} (${e.tenure})`)],
    school: ['School', between('EDUCATION', 'SKILLS'), [r.education[0].degree, r.education[0].institution]],
    skills: ['Skills', between('SKILLS'), [r.technical_skills.join(', '), [...r.frameworks, ...r.tools].join(', ')]],
    years: ['Years', between('WORK EXPERIENCE', 'EDUCATION'), [`${r.experience_years} years`, 'added up from the job dates']],
    summary: ['Summary', [4, 6], [r.summary]],
  };
  const keys = Object.keys(BOXES);
  const cv = sheet(place, 4.1, 5.2, () => {}, [-3.2, 2.85, -0.5], { res: 2.6, line: 0.055 }); cv.rotation.y = 0.1; piece(place, roundBox(4.3, 0.22, 0.8, 0.1, 3), HUE.mango, [-3.2, 0.12, -0.4], { line: 0.05 });
  const paint = (hi) => cv.face.redraw((c, w, h) => { const s = h / LINES.length; if (hi) { c.fillStyle = '#ffe3a1'; c.beginPath(); c.roundRect(0, hi[0] * s - 1, w, (hi[1] - hi[0]) * s, 8); c.fill(); } LINES.forEach((l, i) => { const head = /^[A-Z ]+$/.test(l) || !i; c.fillStyle = INK; c.textAlign = 'left'; c.font = font(s * (head ? 0.86 : 0.78), { weight: head ? 600 : 500, body: true }); let t = l; while (c.measureText(t).width > w - 14) t = t.slice(0, -2); c.fillText(t === l ? l : `${t}…`, 7, (i + 0.55) * s); }); });
  const cab = group(place, [2.5, 0, -0.4]); piece(cab, roundBox(4.4, 3.5, 1.7, 0.18, 4), HUE.white, [0, 1.75, 0], { line: 0.06 });
  const boxes = keys.map((k, i) => {
    const g = group(cab, [(i % 2) * 2.1 - 1.05, 2.86 - Math.floor(i / 2) * 1.11, 0.42]); g.k = k;
    piece(g, roundBox(1.94, 0.96, 1.0, 0.12, 4), COLOURS[i], [0, 0, 0], { line: 0.045 }); piece(g, pill(0.07, 0.4), '#fff', [0, -0.24, 0.56], { rot: [0, 0, Math.PI / 2], line: 0.03 }); label(g, BOXES[k][0], 1.7, 0.5, [0, 0.14, 0.51], { size: 40, color: '#fff' });
    place.pick(g, `${BOXES[k][0]}\nPress to open it`, () => ui.pick(k)); return g;
  });
  const note = sheet(place, 4.6, 1.75, () => {}, [2.5, 4.75, 0.7], { res: 2.4, color: '#fff8e2' });
  const ui = choices($('#drawer'), (k) => {
    const [name, span, vals] = BOXES[k]; paint(span);
    boxes.forEach((b) => go(b.position, { z: b.k === k ? 1.25 : 0.42, duration: 0.45, ease: 'back.out(1.4)' }));
    note.face.redraw((c, w, h) => { let px = 32; let all; do { px -= 1; c.font = font(px, { weight: 500 }); all = vals.flatMap((v) => wrap(c, v, w - 16)); } while (all.length * px * 1.18 > h - 8 && px > 12); c.fillStyle = INK; c.textAlign = 'center'; all.forEach((l, i) => c.fillText(l, w / 2, h / 2 + (i - (all.length - 1) / 2) * px * 1.18 + 2)); });
    if (!still) { note.position.y = 3.9; go(note.position, { y: 4.75, duration: 0.45, ease: 'back.out(1.5)' }); }
    $('#sort-say').textContent = { contact: 'Email, phone and location, from the top of the résumé.', jobs: 'Each role, with its length calculated from the dates.', school: 'Found by degree words such as BSc, Master or Diploma.', skills: 'Matched against a list of about 100 technical terms.', years: 'Overlapping roles are counted once.', summary: 'Without AI, the rules write a short summary from the other fields.' }[k];
  });
  paint(null); place.pick(cv, 'A made-up résumé\nThe drawers hold what the real code found in it');
  return { enter(first) { if (first) ui.start('contact'); } };
}

/* ---------------- 3: who does the thinking ---------------- */
function think(place) {
  island(place, 6.2, { squash: 0.54 });
  const NAMES = ['2.5 Flash', '2.0 Flash', '2.0 Flash-Lite']; const X = [-3.0, -0.6, 1.8, 4.5];
  const bots = NAMES.map((n, i) => { const g = group(place, [X[i], 0, 0]); piece(g, roundBox(1.95, 0.55, 1.6, 0.16, 4), COLOURS[i + 2], [0, 0.28, 0], { line: 0.05 }); const b = robot(g, [0, 0.5, 0], { scale: 0.8, knob: HUE.mint }); label(g, n, 1.8, 0.42, [0, 0.28, 0.815], { size: 28, color: '#fff' }); b.on = true; b.look.set(0, 0); g.bot = b; place.pick(g, () => (b.on ? `Gemini ${n}\nPress to use up its free quota` : `Gemini ${n}\nOut for today. Press to bring it back`), () => ui.flip(String(i))); return g; });
  const rules = group(place, [X[3], 0, 0]); piece(rules, roundBox(1.95, 0.55, 1.6, 0.16, 4), HUE.slate, [0, 0.28, 0], { line: 0.05 }); label(rules, 'Plain rules', 1.8, 0.42, [0, 0.28, 0.815], { size: 28, color: '#fff' });
  const gears = [[-0.36, 1.35, 0.52], [0.42, 1.82, 0.4], [0.34, 1.0, 0.3]].map(([x, y, r], i) => { const g = group(rules, [x, y, 0]); piece(g, disc(r, 0.24, 0.06, 32), [HUE.mango, HUE.mint, HUE.punch][i], [0, 0, 0], { rot: [Math.PI / 2, 0, 0], line: 0.04 }); for (let k = 0; k < 8; k += 1) { const a = (k / 8) * Math.PI * 2; piece(g, roundBox(r * 0.34, r * 0.34, 0.22, 0.04, 2), [HUE.mango, HUE.mint, HUE.punch][i], [Math.cos(a) * r * 1.08, Math.sin(a) * r * 1.08, 0], { rot: [0, 0, a], line: 0.03 }); } piece(g, disc(r * 0.3, 0.28, 0.03, 20), '#fff', [0, 0, 0], { rot: [Math.PI / 2, 0, 0], line: 0.025 }); g.r = r; return g; });
  place.pick(rules, 'Plain rules\nNo AI, no key, no limit. Always there');
  const q = group(place, [-5.2, 2.3, 0.9]); const qb = piece(q, ball(0.42, 28, 20), HUE.white, [0, 0, 0], { line: 0.05, own: true }); const mark = label(q, '?', 0.6, 0.6, [0, 0, 0.44], { size: 52 });
  const w = walker(q); const say = $('#think-say'); let spin = 0.6;
  const ui = toggles($('#brains'), (on) => play(on));
  function play(on) {
    bots.forEach((g, i) => { g.bot.on = on.includes(String(i)); g.bot.mood(g.bot.on ? 'smile' : 'sad'); g.bot.parts.bulb.material.color.set(g.bot.on ? HUE.mint : '#cfc4b8'); go(g.bot.parts.all.rotation, { x: g.bot.on ? 0 : 0.22, duration: 0.4 }); });
    const who = bots.findIndex((g) => g.bot.on); const stop = who < 0 ? 3 : who; w.stop(); q.position.set(-5.2, 2.3, 0.9); qb.material.color.set('#ffffff'); mark.say('?'); spin = 0.6;
    const steps = []; for (let i = 0; i < stop; i += 1) steps.push({ x: X[i], y: 2.95, z: 0.2, t: 0.5, hop: 0.7 }, () => { if (!still) go(bots[i].rotation, { y: 0.35, duration: 0.09, yoyo: true, repeat: 3 }); }, 0.15);
    steps.push({ x: X[stop], y: 2.95, z: 0.2, t: 0.5, hop: 0.7 }, 0.25, () => { qb.material.color.set(HUE.mint); mark.say('✓'); if (stop < 3) bots[stop].bot.hop(); else spin = 4; });
    w.go(steps); say.textContent = who === 0 ? 'The first model in the list answers.' : who > 0 ? `${who === 1 ? 'The first model is' : 'Two models are'} out of quota, so Gemini ${NAMES[who]} answers.` : 'All three models are out of quota. After two retries the rules take over: extraction and scoring still work, and rewriting waits for a model.';
  }
  return { enter(first) { if (first) play(ui.read()); }, tick(dt) { for (const g of bots) g.bot.tick(dt, 0); gears.forEach((g, i) => { g.rotation.z += dt * spin * (i % 2 ? -1 : 1) * (0.5 / g.r); }); } };
}

/* ---------------- 4: a wall of adverts ---------------- */
function look(place) {
  island(place, 6.5, { squash: 0.5 });
  const boards = [0, 1, 2, 3].map((p) => { const g = group(place, [-4.65 + p * 3.1, 0, 0]); piece(g, roundBox(2.85, 3.3, 0.24, 0.14, 4), '#fbe9cf', [0, 2.15, -0.16], { line: 0.05 }); for (const x of [-1.1, 1.1]) piece(g, pill(0.09, 0.6), HUE.slate, [x, 0.3, -0.16], { line: 0.04 }); label(g, `Page ${p + 1}`, 2.2, 0.4, [0, 3.55, -0.02], { size: 26 }); return g; });
  const cards = crowd(place, roundBox(0.44, 0.48, 0.1, 0.04, 2), 100, { line: 0.026 }); const at = (i) => { const p = Math.floor(i / 25); const k = i % 25; return [-4.65 + p * 3.1 + ((k % 5) - 2) * 0.53, 3.1 - Math.floor(k / 5) * 0.57, 0.05]; };
  const grow = new Float32Array(100); let want = 0; let clock = 0; let sent = 0;
  const tray = group(place, [0, 0, 2.5]); piece(tray, roundBox(6.4, 0.3, 1.0, 0.13, 4), HUE.mint, [0, 0.16, 0], { line: 0.05 }); label(tray, 'Opened in full, then scored', 4.6, 0.3, [0, 0.16, 0.515], { size: 24, color: '#fff' });
  const picked = crowd(tray, roundBox(0.46, 0.6, 0.1, 0.05, 2), 10, { line: 0.03 }); const rise = new Float32Array(10);
  const lens = group(place, [0, 2.2, 0.75]); piece(lens, new THREE.TorusGeometry(0.72, 0.1, 12, 44), INK, [0, 0, 0], { line: 0 }); piece(lens, disc(0.68, 0.04, 0.01, 40), '#dff0f7', [0, 0, 0], { rot: [Math.PI / 2, 0, 0], line: 0, shadow: false, mat: new THREE.MeshBasicMaterial({ color: '#cfe8f3', transparent: true, opacity: 0.35, depthWrite: false }) }); piece(lens, pill(0.12, 0.7), HUE.mango, [0.78, -0.78, 0], { rot: [0, 0, 0.78], line: 0.04 });
  const wall = new THREE.Mesh(new THREE.BoxGeometry(12.6, 3.6, 0.5), flat('#fff', { visible: false })); wall.position.set(0, 2.2, 0); place.add(wall); place.pick(wall, 'Job adverts\nGreen ones have been opened and read in full'); place.pick(tray, 'The first ten\nOnly an advert with its full text can be scored');
  const say = $('#look-say'); const input = $('#many');
  const set = () => { want = Number(input.value); const p = Math.ceil(want / 25); $('#many-n').textContent = want; say.textContent = `${p} ${p === 1 ? 'page' : 'pages'} of up to 25 postings, with a pause between requests to keep the load on the site low.`; boards.forEach((b, i) => go(b.position, { y: i < p ? 0 : -0.35, duration: 0.4 })); if (still) { grow.fill(0); for (let i = 0; i < want; i += 1) grow[i] = 1; rise.fill(1); draw(); } };
  const draw = () => { for (let i = 0; i < 100; i += 1) { const [x, y, z] = at(i); const s = Math.max(0.0001, grow[i]); cards.set(i, x, y + boards[Math.floor(i / 25)].position.y, z + (1 - s) * 0.8, { sx: s, sy: s, rz: ((i * 7) % 5 - 2) * 0.03, color: i < 10 && grow[i] > 0.98 ? HUE.mint : ['#ffffff', '#f7dfd9', '#e4f0f5', '#fff2d2'][i % 4] }); } cards.done(); for (let i = 0; i < 10; i += 1) { const s = Math.max(0.0001, rise[i]); picked.set(i, -2.7 + i * 0.6, 0.62 + (1 - s) * 1.6, 0.05, { sx: s, sy: s, rx: -0.12, color: HUE.mint }); } picked.done(); };
  input.addEventListener('input', set); set(); draw();
  return { enter() { clock = 0; }, tick(dt, time, on) {
    if (!on) return; clock += dt; let moving = false; const reach = Math.min(want, Math.floor(clock * 34)); sent = reach;
    for (let i = 0; i < 100; i += 1) { const g = i < reach ? 1 : 0; if (Math.abs(grow[i] - g) > 0.002) { grow[i] += (g - grow[i]) * Math.min(1, dt * 11); if (Math.abs(grow[i] - g) < 0.01) grow[i] = g; moving = true; } }
    for (let i = 0; i < 10; i += 1) { const g = reach > 9 && clock > 0.9 + i * 0.09 ? 1 : 0; if (Math.abs(rise[i] - g) > 0.002) { rise[i] += (g - rise[i]) * Math.min(1, dt * 9); moving = true; } }
    if (moving) draw(); const p = Math.max(0, Math.min(3, Math.ceil(sent / 25) - 1)); lens.position.x += (-4.65 + p * 3.1 + Math.sin(time * 1.1) * 0.8 - lens.position.x) * Math.min(1, dt * 4); lens.position.y = 2.2 + Math.cos(time * 1.4) * 0.7;
  } };
}

/* ---------------- 5: a recipe for one number ---------------- */
function mark(place) {
  island(place, 6.0, { squash: 0.52 }); const H = 5.0; const X = 3.0;
  const JARS = [['must', 'Required', 70, HUE.sky], ['nice', 'Preferred', 20, HUE.mango], ['keys', 'Keywords', 10, HUE.punch], ['years', 'Experience', 10, '#b7a9da']];
  const HAS = { must: 5, nice: 4, keys: 5, asked: 4 }; const v = { must: 3, nice: 1, keys: 3, years: 3 };
  const jars = JARS.map(([k, name, top, col], i) => {
    const g = group(place, [-4.7 + i * 1.75, 0, 0.5]); const h = 0.75 + (top / 70) * 1.75; glass(g, roundBox(1.35, h + 0.2, 1.2, 0.2, 5), [0, h / 2 + 0.1, 0]);
    g.fill = piece(g, roundBox(1.12, 1, 0.98, 0.1, 3), col, [0, 0.5, 0], { line: 0 }); g.h = h; g.k = k; g.top = top; label(g, name, 1.7, 0.36, [0, h + 0.62, 0.3], { size: 24, air: true }); g.num = label(g, `${top}`, 1.1, 0.5, [0, 0.42, 0.62], { size: 38 });
    place.pick(g, () => `${name}\nWorth up to ${top}. Press to change it`, () => { const s = $(`#s-${k}`); if (s) { s.value = Number(s.value) >= Number(s.max) ? 0 : Number(s.value) + 1; set(); } }); return g;
  });
  const tube = group(place, [X, 0, 0]); glass(tube, pill(0.62, H - 0.4, 10, 30), [0, H / 2 + 0.25, 0], { line: 0.06 });
  const segs = JARS.map(([, , , col]) => piece(tube, disc(0.5, 1, 0.06, 36), col, [0, 0.5, 0], { line: 0 })); const lid = piece(tube, disc(0.74, 0.3, 0.1, 40), HUE.slate, [0, H + 0.42, 0], { line: 0.05 }); place.pick(lid, 'The lid\nThe parts add up to 110, so it stops at 100');
  for (const n of [0, 25, 50, 75, 100]) { const y = 0.25 + (n / 100) * H; piece(tube, roundBox(0.3, 0.05, 0.05, 0.02, 2), '#a58a74', [0.82, y, 0], { line: 0, shadow: false }); label(tube, String(n), 0.7, 0.4, [1.3, y, 0], { size: 30, air: true }); }
  const cut = group(tube, [0, 0.25 + 0.25 * H, 0]); piece(cut, ring(0.78), HUE.punch, [0, 0, 0], { rot: [Math.PI / 2, 0, 0], line: 0 }); sign(cut, 'Cut-off', [2.35, -1.12, 0.2], { color: '#fbe3df' }); place.pick(cut, 'The cut-off\nJobs under 25% are hidden, unless you move it');
  const total = $('#total'); const now = { must: 0, nice: 0, keys: 0, years: 0 };
  const set = () => {
    for (const k of Object.keys(v)) { const s = $(`#s-${k}`); v[k] = Number(s.value); $(`#n-${k}`).textContent = k === 'years' ? `${v[k]} of ${HAS.asked}` : `${v[k]} of ${HAS[k]}`; }
    const r = recipe({ must: HAS.must, mustHit: v.must, nice: HAS.nice, niceHit: v.nice, keys: HAS.keys, keysHit: v.keys, years: v.years, asked: HAS.asked });
    go(now, { must: r.must, nice: r.nice, keys: r.keys, years: r.years, duration: 0.5, ease: 'power2.out', onUpdate: () => { let y = 0; JARS.forEach(([k, , top], i) => { const part = Math.max(0, Math.min(now[k], 100 - y)); const h = Math.max(0.001, (part / 100) * H); segs[i].visible = part > 0.2; segs[i].scale.y = h; segs[i].position.y = 0.25 + (y / 100) * H + h / 2; y += part; const f = Math.max(0.001, (now[k] / top) * (jars[i].h - 0.1)); jars[i].fill.scale.y = f; jars[i].fill.position.y = 0.16 + f / 2; jars[i].fill.visible = now[k] > 0.2; }); total.textContent = Math.round(Math.min(100, now.must + now.nice + now.keys + now.years)); } });
    jars.forEach((j) => j.num.say(`+${Math.round(r[j.k])}`)); const sum = r.must + r.nice + r.keys + r.years; $('#mark-say').textContent = sum > 100 ? 'out of 100. The parts add up to 110, so the score is capped at 100' : r.total >= 25 ? 'out of 100. Above the default minimum of 25, so it is listed' : 'out of 100. Below the default minimum of 25, so it is hidden'; mood(r.total >= 60 ? 'smile' : r.total >= 25 ? 'oh' : 'sad');
  };
  for (const k of Object.keys(v)) $(`#s-${k}`).addEventListener('input', set); set();
  return { leave() { mood('smile'); } };
}
const ring = (r) => new THREE.TorusGeometry(r, 0.06, 10, 48);

/* ---------------- 6: six rules and a safety net ---------------- */
function rewrite(place) {
  island(place, 6.0, { squash: 0.52 });
  const RULES = ['ONLY use skills/experience already in the resume — never fabricate.', 'Rewrite bullet points to mirror exact keywords from the job description.', 'Quantify achievements where possible.', 'Add missing ATS keywords only where they truthfully apply.', 'Keep summary 3-4 sentences, keyword-rich.', 'Use strong action verbs aligned with job responsibilities.'];
  RULES.forEach((t, i) => { const g = group(place, [-4.6 + i * 1.84, 6.1, -0.9]); sheet(g, 1.55, 0.95, (c, w, h) => { c.fillStyle = INK; c.textAlign = 'center'; c.font = font(21); wrap(c, ['Never invent', 'Use the job’s words', 'Add numbers', 'Only if it’s true', 'Short summary', 'Strong verbs'][i], w - 8).forEach((l, k, a) => c.fillText(l, w / 2, h / 2 + (k - (a.length - 1) / 2) * 24)); }, [0, 0, 0], { color: i ? '#fff8e2' : '#f6d5cf', res: 2.4 }); piece(g, pill(0.03, 0.3), INK, [0, 0.66, 0], { line: 0 }); g.rotation.z = (i % 2 ? 1 : -1) * 0.02; place.pick(g, `Rule ${i + 1}, word for word\n“${t}”`); });
  piece(place, pill(0.05, 10.6), HUE.slate, [0, 6.95, -0.9], { rot: [0, 0, Math.PI / 2], line: 0.03 });
  const PARTS6 = [['contact', 'Contact', 0.55, HUE.sky], ['summary', 'Summary', 0.75, '#b7a9da'], ['jobs', 'Job details', 1.25, HUE.mango], ['school', 'School', 0.6, HUE.mint], ['tools', 'Tools', 0.6, HUE.punch]];
  const pages = [-2.75, 2.75].map((x, k) => { const g = group(place, [x, 2.75, 0]); piece(g, roundBox(3.6, 5.0, 0.2, 0.16, 4), '#ffffff', [0, 0, 0], { line: 0.055 }); label(g, k ? 'Rewritten' : 'Original', 3.3, 0.5, [0, 2.17, 0.115], { size: 33 }); let y = 1.86; g.slot = {}; PARTS6.forEach(([key, name, h, col]) => { const b = group(g, [0, y - h / 2, 0.2]); piece(b, roundBox(3.1, h - 0.1, 0.24, 0.09, 3), k ? col : '#efe3d2', [0, 0, 0], { line: 0.035, own: true }); label(b, name, 2.8, h - 0.14, [0, 0, 0.13], { size: 28, color: k ? '#fff' : INK }); g.slot[key] = b; b.home = b.position.clone(); y -= h + 0.08; }); return g; });
  const [mine, ai] = pages; place.pick(mine, 'Original résumé\nKept unchanged throughout'); place.pick(ai, 'Rewritten résumé\nThe same sections, in the posting’s terms');
  const fix = {}; for (const [key, name, h] of PARTS6) { if (key === 'summary') continue; const b = group(place, [0, 0, 0]); piece(b, roundBox(3.1, h - 0.1, 0.24, 0.09, 3), '#efe3d2', [0, 0, 0], { line: 0.035 }); label(b, name, 2.8, h - 0.14, [0, 0, 0.13], { size: 28 }); b.visible = false; fix[key] = b; }
  const say = $('#net-say');
  const ui = toggles($('#lost'), (on, k) => {
    const gone = on.includes(k); const b = ai.slot[k]; const f = fix[k]; const y = 2.75 + b.home.y; const NAME = { contact: 'the contact details', jobs: 'a role’s details', school: 'the education section', tools: 'the tools list' };
    window.gsap.killTweensOf([b.position, b.rotation, f.position]);
    if (gone) { go(b.position, { y: -4.4, z: 1.6, duration: 0.55, ease: 'power2.in', onComplete: () => { b.visible = false; } }); go(b.rotation, { z: 0.5, duration: 0.5 }); later(0.6, () => { if (!ui.read().includes(k)) return; f.visible = true; f.position.set(-2.75, y, 0.5); go(f.position, { x: 2.75, z: 0.3, duration: 0.75, ease: 'power2.inOut' }); }); } else { f.visible = false; b.visible = true; b.position.set(b.home.x, b.home.y, 1.6); b.rotation.z = 0; go(b.position, { z: b.home.z, duration: 0.4, ease: 'back.out(1.5)' }); }
    say.textContent = on.length ? `The model omitted ${on.map((x) => NAME[x]).join(on.length > 2 ? ', ' : ' and ')}, so the original ${on.length > 1 ? 'sections are' : 'section is'} restored.` : 'No sections are missing.';
  });
  return {};
}

/* ---------------- 7: the printer ---------------- */
function print(place) {
  island(place, 5.6, { squash: 0.54 });
  const box = group(place, [0, 0, 0]); piece(box, roundBox(6.6, 1.5, 2.7, 0.3, 5), HUE.white, [0, 0.78, 0], { line: 0.065 }); piece(box, roundBox(5.7, 0.12, 0.34, 0.05, 3), INK, [0, 1.52, 0.35], { line: 0 }); const lamps = [HUE.mint, HUE.mango, HUE.punch].map((c, i) => piece(box, ball(0.12), c, [-2.7 + i * 0.4, 0.95, 1.36], { line: 0.03, own: true })); label(box, 'one column · no pictures · no tables', 4.2, 0.4, [0.9, 0.75, 1.37], { size: 24 });
  const page = group(place, [0, -1.2, 0.35]); const W = 5.3; const HH = W * 0.7248; piece(page, roundBox(W + 0.16, HH + 0.16, 0.08, 0.04, 2), '#fff', [0, HH / 2, 0], { line: 0.045 });
  const front = new THREE.Mesh(new THREE.PlaneGeometry(W, HH), new THREE.MeshBasicMaterial({ color: '#fff' })); front.position.set(0, HH / 2, 0.052); page.add(front);
  new THREE.TextureLoader().load('img/guide-cv.webp', (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; front.material.map = t; front.material.needsUpdate = true; window.__world?.refit(); });
  board(page, W, HH, (c, w, h) => { c.fillStyle = '#4a3b30'; c.fillRect(0, 0, w, h); const L = D.pdf.text.split('\n'); const s = (h - 12) / L.length; c.textAlign = 'left'; L.forEach((l, i) => { const head = /^[A-Z ]+$/.test(l); let px = s * 0.72; c.fillStyle = head ? '#a9dcc0' : '#fff3df'; do { c.font = `600 ${px}px ui-monospace, "SF Mono", Menlo, monospace`; px -= 0.3; } while (c.measureText(l).width > w - 16); c.fillText(l, 9, 6 + (i + 0.5) * s); }); }, [0, HH / 2, -0.052], { rot: [0, Math.PI, 0], res: 3, transparent: false });
  place.pick(page, () => (ui.value() === 'machine' ? 'What software reads\nGreen lines are the headings it looks for' : 'A real page from the code\nRobin Sample is made up'), () => ui.pick(ui.value() === 'machine' ? 'eye' : 'machine'));
  const say = $('#print-say'); const ui = choices($('#side'), (v) => { go(page.rotation, { y: v === 'machine' ? Math.PI : 0, duration: 0.8, ease: 'back.inOut(1.2)' }); say.textContent = v === 'machine' ? 'Every heading and line survives text extraction, which is what applicant tracking systems read.' : 'A plain layout, so software reads it as reliably as a person does.'; });
  const out = () => { page.position.y = -HH - 0.2; go(page.position, { y: 1.62, duration: 2.0, ease: 'steps(22)' }); }; $('#reprint').addEventListener('click', () => { ui.pick('eye'); out(); });
  return { enter(first) { if (first) { ui.start('eye'); out(); } }, tick(dt, t) { lamps.forEach((l, i) => l.scale.setScalar(1 + Math.max(0, Math.sin(t * 4 - i)) * 0.25)); } };
}

/* ---------------- 8: the form, and every way it can end ---------------- */
function ask(place) {
  island(place, 6.6, { squash: 0.56 });
  const N = { in: [-5.0, 1.5, 'Sign in'], open: [-3.0, 2.2, 'Open posting'], fill: [-0.9, 1.7, 'Fill form'], wait: [1.3, 2.3, 'Review'], send: [3.3, 1.7, 'Submit'], done: [5.2, 2.2, 'Done'], you: [0.95, -0.9, 'Handed back'], skip: [3.05, -0.9, 'Not submitted'], fail: [5.3, -0.6, 'Failed'] }; const stones = {};
  const NOTE = { in: 'The candidate’s own account, on their own computer', open: 'Straight to the posting', fill: 'Up to ten pages, one after another', wait: 'Waits up to five minutes for approval', send: 'Only after approval', done: 'A screenshot of the last page is kept', you: 'A field the settings don’t cover: left blank for the candidate', skip: 'Nothing was submitted', fail: 'The site changed or timed out; the next job continues' };
  for (const [k, [x, z, t]] of Object.entries(N)) { const g = group(place, [x, 0, z]); g.top = piece(g, disc(0.78, 0.3, 0.12, 40), { wait: HUE.mango, done: HUE.mint, you: '#b7a9da', skip: '#cbbfb0', fail: HUE.punch }[k] || HUE.sky, [0, 0.15, 0], { line: 0.05 }); const back = k === 'skip' || k === 'fail' || k === 'you'; const plate = sheet(g, 1.78, 0.52, () => {}, [0, back ? 0.62 : 0.34, back ? -0.75 : 0.98], { r: 0.12, line: 0.04 }); plate.rotation.x = back ? 0 : -0.5; label(plate, t, 1.7, 0.48, [0, 0, 0.07], { size: 28 }); stones[k] = g; place.pick(g, `${t}\n${NOTE[k]}`); }
  const form = sheet(place, 5.4, 3.9, () => {}, [-2.6, 2.85, -1.7], { res: 2.3, line: 0.055 }); form.rotation.y = 0.08; let f = 0; let stuck = false;
  const draw = () => form.face.redraw((c, w, h) => { const s = h / D.form.length; D.form.forEach(([q, a, act], i) => { const y = (i + 0.5) * s; c.textAlign = 'left'; c.fillStyle = '#7d6857'; let px = 19; do { c.font = font(px, { weight: 500 }); px -= 0.5; } while (c.measureText(q).width > 236 && px > 11); c.fillText(q, 6, y); c.fillStyle = '#fff'; c.strokeStyle = act === 'stop' && f > i ? '#c98b84' : '#cdb9a3'; c.lineWidth = 2.5; c.beginPath(); c.roundRect(250, y - s * 0.38, w - 256, s * 0.76, 9); c.fill(); c.stroke(); const on = f > i; c.fillStyle = act === 'stop' ? '#b0645d' : INK; c.font = font(20, { weight: 600 }); if (on) c.fillText(act === 'stop' ? 'left for the candidate' : a, 262, y + 1); }); });
  place.pick(form, 'The application form\nFilled from the profile and settings; open questions are left for the candidate'); const pal = group(place, [-5.0, 0.95, 1.4]); const slip = sheet(pal, 0.86, 1.08, (c, W, H) => greek(c, W, H, '#d9c6b0'), [0, 0, 0], { res: 2, line: 0.05 }); const seal = piece(pal, disc(0.17, 0.08, 0.03, 24), HUE.mint, [0.2, -0.3, 0.1], { rot: [Math.PI / 2, 0, 0], line: 0.03, own: true }); const feel = (c) => seal.material.color.set(c); const w = walker(pal); place.pick(pal, 'The application\nFollow it along the path'); draw();
  const bar = group(place, [2.35, 0, 2.05]); piece(bar, roundBox(0.24, 1.0, 0.24, 0.08, 3), '#b7a9da', [0, 0.5, -0.9], { line: 0.04 }); const arm = group(bar, [0, 0.95, -0.9]); for (let i = 0; i < 6; i += 1) piece(arm, roundBox(0.16, 0.16, 0.34, 0.05, 2), i % 2 ? '#fff' : HUE.punch, [0, 0, 0.2 + i * 0.34], { line: 0.025 });
  place.pick(bar, 'The approval gate\nOpens only when the candidate approves');
  const lift = (up) => go(arm.rotation, { x: up ? -1.3 : 0, duration: 0.35, ease: up ? 'back.out(1.4)' : 'bounce.out' });
  const step = (k) => ({ x: N[k][0], y: 0.95, z: N[k][1] - 0.1, t: 0.5, hop: 0.8 }); const lit = (k) => () => { if (!still) go(stones[k].scale, { x: 1.14, z: 1.14, duration: 0.14, yoyo: true, repeat: 1 }); }; const say = $('#ask-say'); const ramp = { v: 0 };
  const firstStop = D.form.findIndex(([, , act]) => act === 'stop');
  const ui = choices($('#ending'), (end) => {
    w.stop(); window.gsap.killTweensOf(ramp); f = 0; ramp.v = 0; stuck = end === 'stuck'; draw(); pal.position.set(-5.0, 0.95, 1.4); feel('#e5dacb'); lift(false);
    const fill = (upto = D.form.length) => () => go(ramp, { v: upto, duration: 1.5 * (upto / D.form.length), ease: 'none', onUpdate: () => { f = ramp.v + 0.01; draw(); } });
    const upTo = [lit('in'), 0.3, step('open'), lit('open'), 0.25]; const mid = [step('fill'), lit('fill'), fill(), 1.7, step('wait'), lit('wait'), () => feel(HUE.mango)];
    const R = { yes: [...upTo, ...mid, 0.9, () => { lift(true); feel(HUE.mint); }, 0.25, step('send'), lit('send'), 0.3, step('done'), lit('done'), () => lift(false)], no: [...upTo, ...mid, 0.8, step('skip'), lit('skip')], quiet: [...upTo, ...mid, 2.2, () => feel(HUE.punch), step('skip'), lit('skip')], stuck: [...upTo, step('fill'), lit('fill'), fill(firstStop + 1), 1.3, () => feel('#b7a9da'), { ...step('you'), t: 0.8, hop: 1.4 }, lit('you')], none: [...upTo, 0.3, { ...step('skip'), t: 0.9, hop: 1.6 }, lit('skip')], broke: [...upTo, step('fill'), lit('fill'), 0.5, () => feel(HUE.punch), { ...step('fail'), t: 0.9, hop: 1.8 }, lit('fail')] }[end];
    say.textContent = { yes: 'Approved: the application is submitted and a screenshot of the last page is kept.', no: 'Declined: nothing is submitted, and the assistant moves on to the next job.', quiet: 'No response within five minutes is treated as a decline.', stuck: 'The sponsorship question is not covered by the settings, so the field stays blank and the form is handed back.', none: 'The posting has no quick-apply form, so it is left for the candidate to apply manually.', broke: 'The site changed or timed out. The job is marked as failed and the next one continues.' }[end]; w.go(R);
  });
  return { enter(first) { if (first) ui.start('yes'); }, tick(dt, t) { slip.rotation.y = Math.sin(t * 1.4) * 0.12; void stuck; } };
}

/* ---------------- 9: towers of tests, one per part ---------------- */
function test(place) {
  island(place, 6.4, { squash: 0.52 }); const T = D.tests; const gap = 11.4 / T.length; const x0 = -((T.length - 1) * gap) / 2;
  const total = T.reduce((a, [, n]) => a + n, 0); const cubes = crowd(place, roundBox(0.42, 0.34, 0.42, 0.07, 3), total, { line: 0.03 }); const spots = [];
  T.forEach(([, n], t) => { for (let i = 0; i < n; i += 1) spots.push([x0 + t * gap + ((i % 3) - 1) * 0.47, 0.8 + Math.floor(i / 3) * 0.38, 0, t]); });
  T.forEach(([name, n], t) => { const g = group(place, [x0 + t * gap, 0, 0]); piece(g, roundBox(gap - 0.14, 0.56, 1.5, 0.14, 4), COLOURS[t], [0, 0.29, 0], { line: 0.05 }); label(g, name, gap - 0.24, 0.46, [0, 0.29, 0.765], { size: 24, color: '#fff' }); label(g, String(n), 0.9, 0.62, [0, 0.8 + Math.ceil(n / 3) * 0.38 + 0.2, 0], { size: 50, air: true }); const hit = new THREE.Mesh(new THREE.BoxGeometry(gap - 0.2, 7, 1.2), flat('#fff', { visible: false })); hit.position.y = 3.5; g.add(hit); place.pick(g, `${name}\n${n} tests. Press to run them`, () => { runAt[t] = clock; }); });
  let clock = 0; const runAt = T.map(() => -99); const count = $('#passed');
  const draw = () => { let ok = 0; spots.forEach(([x, y, z, t], i) => { const since = clock - runAt[t] - (y - 0.8) * 0.22 - (x % 1) * 0.05; const done = still || since > 0.25 || runAt[t] < -50; const bump = since > 0 && since < 0.3 ? Math.sin((since / 0.3) * Math.PI) * 0.22 : 0; if (done) ok += 1; cubes.set(i, x, y, z, { sx: 1 + bump, sy: 1 + bump, sz: 1 + bump, color: done ? HUE.mint : since > 0 ? HUE.mango : '#efe5d8' }); }); cubes.done(); count.textContent = ok; };
  const all = () => T.forEach((_, t) => { runAt[t] = clock + t * 0.25; }); $('#rerun').addEventListener('click', all); draw();
  return { enter(first) { if (first && !still) all(); }, tick(dt, time, on) { if (!on || still) return; clock += dt; draw(); } };
}

/* ---------------- 10 ---------------- */
/* ================= the documentation around the parts ================= */

/* ---------------- what it is: a résumé in, ranked jobs and a waiting form out ---------------- */
const MINE = [...D.read.technical_skills, ...D.read.tools, ...D.read.frameworks].map((x) => x.toLowerCase());
function about(place) {
  island(place, 6.8, { squash: 0.5 });
  const lane = belt(place, 4.4, [-3.9, 0.2, 0.9], { d: 1.2 });
  const box = group(place, [-0.6, 0, 0.1]);
  piece(box, roundBox(2.8, 2.3, 2.2, 0.34, 5), HUE.white, [0, 1.15, 0], { line: 0.065 });
  piece(box, roundBox(1.0, 0.46, 0.2, 0.1, 3), INK, [-0.8, 1.15, 1.1], { line: 0 });
  label(box, 'scholar-bot', 2.4, 0.46, [0.1, 1.85, 1.112], { size: 32 });
  const cogs = [[-0.55, 2.65, 0], [0.5, 2.52, 0.2]].map(([x, y, z], i) => { const g = group(box, [x, y, z]); more.gear(g); g.scale.setScalar(1.05 - i * 0.25); return g; });
  const page = group(place, [-5.4, 1.0, 0.9]); sheet(page, 0.95, 1.25, (c, W, H) => greek(c, W, H), [0, 0, 0], { line: 0.045 }); page.rotation.x = -0.2;
  place.pick(page, 'Input: a résumé\nPDF, scanned PDF, photo or drawing', () => play());
  place.pick(box, 'scholar-bot\nParse, extract, search, score, rewrite, fill', () => play());
  const top = JOBS.map((j, i) => ({ j, i, s: score(MINE, j.text) })).sort((a, b) => b.s.score - a.s.score || a.i - b.i).slice(0, 3);
  const board3 = group(place, [2.75, 0, -0.5]);
  for (const x of [-1.25, 1.25]) piece(board3, roundBox(0.16, 3.4, 0.16, 0.06, 2), HUE.slate, [x, 1.7, -0.12], { line: 0.03 });
  word(board3, 'Ranked matches', 0.3, [0, 3.65, 0], { edge: '#fffaf2' });
  const cards = top.map((t, r) => {
    const g = group(board3, [0, 2.95 - r * 1.05, 0]);
    sheet(g, 2.6, 0.92, (ctx, W, H) => { ctx.textAlign = 'left'; ctx.fillStyle = INK; ctx.font = font(23); ctx.fillText(t.j.title, 14, H * 0.36); ctx.fillStyle = '#9a8471'; ctx.font = font(18, { weight: 500 }); ctx.fillText(t.j.at, 14, H * 0.72); ctx.fillStyle = [HUE.mint, HUE.mango, HUE.sky][r]; ctx.beginPath(); ctx.arc(W - 34, H / 2, 25, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.font = font(22); ctx.fillText(String(Math.round(t.s.score)), W - 34, H / 2 + 1); }, [0, 0, 0], { line: 0.04 });
    place.pick(g, `${t.j.title}, ${t.j.at} (fictional)\nMatch ${Math.round(t.s.score)} of 100. Asks for ${t.s.need.join(', ')}`);
    g.scale.setScalar(0.001); return g;
  });
  const form = group(place, [5.15, 0, 0.9]);
  piece(form, roundBox(0.16, 0.5, 0.16, 0.06, 2), HUE.slate, [0, 0.25, -0.12], { line: 0.03 });
  sheet(form, 1.6, 1.0, (ctx, W, H) => { ctx.fillStyle = '#e6d8c6'; for (let i = 0; i < 3; i += 1) { ctx.beginPath(); ctx.roundRect(12, 14 + i * 22, W * 0.46, 11, 5); ctx.fill(); } ctx.fillStyle = HUE.punch; ctx.beginPath(); ctx.roundRect(W * 0.6, H * 0.6, W * 0.34, H * 0.28, 12); ctx.fill(); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.font = font(17); ctx.fillText('Approve', W * 0.77, H * 0.74 + 1); }, [0, 0.85, 0], { line: 0.04, rot: [-0.35, 0, 0] });
  place.pick(form, 'A filled application form\nWaits for the candidate to approve', () => go(form.scale, { x: 1.15, y: 1.15, z: 1.15, duration: 0.15, yoyo: true, repeat: 1 }));
  form.scale.setScalar(0.001);
  const w = walker(page);
  function play() {
    for (const g of [...cards, form]) { window.gsap.killTweensOf(g.scale); g.scale.setScalar(still ? 1 : 0.001); }
    if (still) return;
    page.position.set(-5.4, 1.0, 0.9); page.visible = true;
    w.go([0.4, { x: -2.0, t: 1.3, ease: 'none' }, () => { page.visible = false; }, 0.5,
      () => cards.forEach((g, i) => go(g.scale, { x: 1, y: 1, z: 1, duration: 0.45, delay: i * 0.25, ease: 'back.out(1.8)' })), 1.1,
      () => go(form.scale, { x: 1, y: 1, z: 1, duration: 0.45, ease: 'back.out(1.8)' }), 4.5, () => play()]);
  }
  return { enter(first) { if (first) play(); }, tick(dt, t, on) { lane.tick(dt, on ? 1 : 0); cogs.forEach((g, i) => { g.rotation.z = t * (i ? -1.2 : 0.9); }); } };
}

/* ---------------- why: the pile, before and after ---------------- */
function why(place) {
  island(place, 6.8, { squash: 0.5 });
  const N = 30; const rnd = (i) => { const x = Math.sin(i * 91.7) * 10000; return x - Math.floor(x); };
  const ad = (c, W, H) => { c.fillStyle = '#e0d2bf'; for (let k = 0; k < 3; k += 1) { c.beginPath(); c.roundRect(12, 14 + k * 26, W * [0.7, 0.5, 0.62][k], 12, 6); c.fill(); } };
  const pile = Array.from({ length: N }, (_, i) => {
    const g = group(place); sheet(g, 1.7, 1.15, ad, [0, 0, 0], { line: 0.028, rot: [-Math.PI / 2, 0, 0], thick: 0.06 });
    g.home = { x: -1.6 + (rnd(i) - 0.5) * 0.35 + i * 0.012, y: 0.06 + i * 0.125, z: 0.1 + (rnd(i + 9) - 0.5) * 0.3, r: (rnd(i + 3) - 0.5) * 0.9 };
    g.position.set(g.home.x, g.home.y, g.home.z); g.rotation.y = g.home.r; return g;
  });
  // a clock you can read: a face drawn on a disc, and hands that really turn
  const clock = group(place, [-4.3, 0, -0.4]);
  piece(clock, roundBox(0.24, 1.2, 0.24, 0.08, 3), HUE.slate, [0, 0.6, 0], { line: 0.035 });
  const face = group(clock, [0, 2.0, 0]);
  piece(face, disc(0.95, 0.24, 0.08, 44), HUE.mango, [0, 0, 0], { rot: [Math.PI / 2, 0, 0], line: 0.05 });
  board(face, 1.6, 1.6, (c, W, H) => { c.fillStyle = '#fffaf2'; c.beginPath(); c.arc(W / 2, H / 2, W * 0.47, 0, 7); c.fill(); c.strokeStyle = INK; for (let k = 0; k < 12; k += 1) { const a = (k / 12) * Math.PI * 2; c.lineWidth = k % 3 ? 3 : 6; c.beginPath(); c.moveTo(W / 2 + Math.cos(a) * W * 0.38, H / 2 + Math.sin(a) * W * 0.38); c.lineTo(W / 2 + Math.cos(a) * W * 0.43, H / 2 + Math.sin(a) * W * 0.43); c.stroke(); } }, [0, 0, 0.13]);
  const hand = (len, w) => { const g = group(face, [0, 0, 0.16]); piece(g, roundBox(w, len, 0.04, w / 2, 2), INK, [0, len / 2 - 0.05, 0], { line: 0 }); return g; };
  const big = hand(0.6, 0.07); const small = hand(0.4, 0.09); piece(face, ball(0.07), HUE.punch, [0, 0, 0.19], { line: 0 });
  place.pick(clock, 'Time\nEvery advert read by hand, every form typed again');
  const hit = new THREE.Mesh(new THREE.BoxGeometry(2.6, 4.4, 2), flat('#fff', { visible: false })); hit.position.set(-1.5, 2.1, 0.1); place.add(hit);
  place.pick(hit, () => (mode === 'before' ? 'Thirty adverts\nRead one at a time, the same questions each time' : 'Done for you\nOnly the few that fit are left'));
  // three ranked cards, scored by the real rules on the made-up résumé
  const top = JOBS.map((j, i) => ({ j, i, s: score(MINE, j.text) })).sort((a, b) => b.s.score - a.s.score || a.i - b.i).slice(0, 3);
  const cards = top.map((t, r) => {
    const g = group(place, [2.8, 0, -1.1 + r * 1.25]);
    piece(g, roundBox(0.18, 0.7 - r * 0.15, 0.18, 0.06, 2), HUE.slate, [0, (0.7 - r * 0.15) / 2, -0.15], { line: 0.03 });
    sheet(g, 2.7, 1.05, (ctx, W, H) => { ctx.textAlign = 'left'; ctx.fillStyle = INK; ctx.font = font(25); ctx.fillText(t.j.title, 14, H * 0.34); ctx.fillStyle = '#9a8471'; ctx.font = font(19, { weight: 500 }); ctx.fillText(`${t.j.at} · made up`, 14, H * 0.7); ctx.fillStyle = [HUE.mint, HUE.mango, HUE.sky][r]; ctx.beginPath(); ctx.arc(W - 36, H / 2, 27, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.font = font(23); ctx.fillText(String(Math.round(t.s.score)), W - 36, H / 2 + 1); }, [0, 0.95 - r * 0.15, 0], { line: 0.04, rot: [-0.35, 0, 0] });
    place.pick(g, `${t.j.title}: ${Math.round(t.s.score)} out of 100\nWants ${t.s.need.join(', ')}`);
    g.scale.setScalar(0.001); return g;
  });
  let mode = 'before'; const say = $('#why-say');
  const set = (m) => {
    mode = m;
    pile.forEach((g, i) => {
      window.gsap.killTweensOf([g.position, g.rotation, g.scale]);
      if (m === 'before') { g.visible = true; g.scale.setScalar(1); go(g.position, { x: g.home.x, y: g.home.y, z: g.home.z, duration: 0.5, delay: i * 0.012 }); go(g.rotation, { y: g.home.r, duration: 0.5 }); }
      else { go(g.position, { x: 0.8 + (i % 3) * 0.1, y: 0.4, z: 0.3, duration: 0.55, delay: (N - i) * 0.02, ease: 'power2.in' }); go(g.scale, { x: 0.001, y: 0.001, z: 0.001, duration: 0.4, delay: (N - i) * 0.02 + 0.3, onComplete: () => { g.visible = false; } }); }
    });
    cards.forEach((c, i) => { window.gsap.killTweensOf(c.scale); if (m === 'after') go(c.scale, { x: 1, y: 1, z: 1, duration: 0.5, delay: 1.0 + i * 0.22, ease: 'back.out(1.8)' }); else c.scale.setScalar(0.001); });
    window.__world?.bot.mood(m === 'before' ? 'oh' : 'smile');
    say.textContent = m === 'before' ? 'Thirty postings, each read by hand, with the same details typed into every form.' : 'Only the postings that fit, ranked with their reasons. The typing is done; the decisions stay with the candidate.';
  };
  const ui = choices($('#pile'), set);
  return { enter(first) { if (first) ui.start('before'); else window.__world?.bot.mood(mode === 'before' ? 'oh' : 'smile'); }, leave() { window.__world?.bot.mood('smile'); }, tick(dt, t) { if (still) return; const speed = mode === 'before' ? 2.2 : 0.25; big.rotation.z = -t * speed; small.rotation.z = -t * speed / 12; } };
}

/* ---------------- the objective ---------------- */
const GOALS = [
  { title: 'Ranked matches', icon: 'find', color: HUE.sky, tip: 'Ranked matches\nEach posting scored against the candidate’s skills, with reasons' },
  { title: 'ATS-ready résumé', icon: 'pencil', color: HUE.mango, tip: 'ATS-ready résumé\nRewritten in the posting’s terms, with no invented facts' },
  { title: 'Candidate in control', icon: 'button', color: HUE.punch, tip: 'Candidate in control\nForms are filled, but nothing is submitted without approval' },
];
function goal(place) {
  const list = [...document.querySelectorAll('#goals li')];
  return stands(place, GOALS, { pick: (i) => list.forEach((li, k) => li.classList.toggle('on', k === i)) });
}

/* ---------------- the architecture ---------------- */
const ARCH = {
  kinds: { you: { color: HUE.punch }, data: { color: HUE.mango }, ai: { color: HUE.violet }, web: { color: HUE.sky } },
  floors: [
    { name: 'User', color: '#fbe3dc', depth: 2.3, nodes: [
      { id: 'browser', name: 'Browser', icon: 'browser', at: [-3.6, 0.1], role: 'Where the candidate uploads a résumé and reviews the results.' },
      { id: 'details', name: 'Personal details', icon: 'person', at: [0, 0.1], role: 'Name, contact and work-eligibility settings, entered in the app and never saved.' },
      { id: 'yes', name: 'Approval', icon: 'button', at: [3.6, 0.1], role: 'Approve or decline each prepared application.' },
    ] },
    { name: 'Application', color: '#fdf0d8', depth: 2.3, nodes: [
      { id: 'app', name: 'Screens', icon: 'laptop', at: [-3.6, 0], role: 'The Streamlit app: tabs, buttons, charts.', file: 'app.py' },
      { id: 'memory', name: 'Session memory', icon: 'memory', at: [0, 0], role: 'Holds personal details while the tab is open; discarded when it closes.', file: 'st.session_state' },
      { id: 'pipeline', name: 'Pipeline', icon: 'gear', at: [3.6, 0], role: 'Runs the parts in order, from résumé to scores.', file: 'src/pipeline.py' },
    ] },
    { name: 'Processing', color: '#e7f1ea', depth: 4.0, nodes: [
      { id: 'read', name: 'Read', icon: 'paper', at: [-4.35, -0.85], role: 'PDF, scan, photo or drawing to plain text.', file: 'src/resume_parser.py' },
      { id: 'sort', name: 'Sort', icon: 'drawers', at: [-1.45, -0.85], role: 'Plain text into contact, jobs, school, skills.', file: 'src/skills_extractor.py' },
      { id: 'brain', name: 'Brains', icon: 'bulb', at: [1.45, -0.85], role: 'Picks an AI with quota left, else plain rules.', file: 'src/ai_client.py' },
      { id: 'find', name: 'Find', icon: 'find', at: [4.35, -0.85], role: 'Searches public job pages.', file: 'src/scrapers/' },
      { id: 'score', name: 'Score', icon: 'score', at: [-4.35, 0.95], role: 'Plain sums turn matched skills into a score.', file: 'src/skills_extractor.py' },
      { id: 'rewrite', name: 'Rewrite', icon: 'pencil', at: [-1.45, 0.95], role: 'Rewords the résumé for one job, inventing nothing.', file: 'src/ats_optimizer.py' },
      { id: 'print', name: 'Print', icon: 'printer', at: [1.45, 0.95], role: 'One clean column that software can read.', file: 'src/resume_generator.py' },
      { id: 'fill', name: 'Fill', icon: 'plug', at: [4.35, 0.95], role: 'Fills the form, then waits for your yes.', file: 'src/auto_apply.py' },
    ] },
    { name: 'External', color: '#e3eef6', depth: 2.3, nodes: [
      { id: 'gemini', name: 'Gemini', icon: 'cloud', at: [-4.35, 0], role: 'Google’s AI models. Used only when a key is provided.' },
      { id: 'claude', name: 'Claude', icon: 'cloud', at: [-1.45, 0], role: 'Anthropic’s AI models. Optional, with the candidate’s own key.' },
      { id: 'sites', name: 'Job sites', icon: 'globe', at: [1.45, 0], role: 'Public job pages. Each site’s terms apply.' },
      { id: 'chrome', name: 'Chrome', icon: 'browser', at: [4.35, 0], role: 'A browser on the candidate’s own computer, driven by Selenium.' },
    ] },
  ],
  links: [
    { from: 'browser', to: 'app', kind: 'you' }, { from: 'details', to: 'memory', kind: 'you', note: 'session memory only' }, { from: 'yes', to: 'fill', kind: 'you' },
    { from: 'app', to: 'pipeline', kind: 'data' }, { from: 'pipeline', to: 'read', kind: 'data' }, { from: 'read', to: 'sort', kind: 'data' }, { from: 'sort', to: 'brain', kind: 'ai' },
    { from: 'brain', to: 'gemini', kind: 'ai', note: 'résumé text, only with a key' }, { from: 'brain', to: 'claude', kind: 'ai' },
    { from: 'pipeline', to: 'find', kind: 'data' }, { from: 'find', to: 'sites', kind: 'web', note: 'search terms only' },
    { from: 'sort', to: 'score', kind: 'data' }, { from: 'find', to: 'score', kind: 'data' }, { from: 'score', to: 'rewrite', kind: 'data' }, { from: 'rewrite', to: 'brain', kind: 'ai' },
    { from: 'rewrite', to: 'print', kind: 'data' }, { from: 'print', to: 'browser', kind: 'data' },
    { from: 'memory', to: 'fill', kind: 'data', note: 'details for the form' }, { from: 'fill', to: 'chrome', kind: 'web' }, { from: 'chrome', to: 'sites', kind: 'web', note: 'only after approval' },
  ],
  views: {
    all: { say: 'All connections. The color of each pipe shows what travels along it: user actions, data, AI requests or web traffic.' },
    path: { path: ['browser', 'app', 'pipeline', 'read', 'sort', 'score', 'rewrite', 'print', 'browser'], say: 'The main data path: the résumé enters at the browser, passes through the components and returns as a tailored PDF.' },
    privacy: { notes: true, locks: ['details', 'memory'], links: (l) => ['details', 'memory', 'fill', 'chrome', 'brain', 'find'].includes(l.from) && ['memory', 'fill', 'chrome', 'sites', 'gemini'].includes(l.to), nodes: ['details', 'memory', 'fill', 'chrome', 'sites', 'brain', 'gemini', 'find'], say: 'Personal details stay in session memory and are discarded when the tab closes. Nothing is written to disk, and no job site receives anything before approval.' },
    ai: { links: (l) => l.kind === 'ai', nodes: ['sort', 'brain', 'rewrite', 'gemini', 'claude'], say: 'AI is used for profile extraction and résumé rewriting. Extraction has a rule-based fallback, and match scores are always computed by formula.' },
  },
};
function architecture(place) {
  const b = building(place, ARCH, { say: $('#arch-say') });
  const ui = choices($('#views'), (v) => b.show(v));
  return { spin: b.rig, enter(first) { if (first) ui.start('all'); }, tick: b.tick };
}

/* ---------------- the flow ---------------- */
const C = [-4.1, 0, 4.1]; const R = [-5.4, -3.6, -1.8, 0, 1.8, 3.6, 5.4];
const FLOW = {
  nodes: {
    up: { kind: 'start', text: 'Résumé uploaded', at: [C[1], R[0]], say: 'A résumé is uploaded as a PDF, scanned PDF, photo or drawing.' },
    read: { kind: 'step', text: 'Parse to text', at: [C[1], R[1]], say: 'The résumé parser converts the file to plain text.' },
    key: { kind: 'ask', text: 'AI key?', at: [C[1], R[2]], say: 'Is an AI key with remaining quota available?' },
    ai: { kind: 'step', text: 'AI extraction', at: [C[0], R[2]], say: 'An AI model extracts work history, education and skills.' },
    rules: { kind: 'step', text: 'Rule extraction', at: [C[2], R[2]], say: 'Without AI, the rule-based extractor builds the profile.' },
    score: { kind: 'step', text: 'Search and score', at: [C[1], R[3]], say: 'Job search collects postings, and each one gets a score out of 100.' },
    match: { kind: 'ask', text: 'Above minimum?', at: [C[1], R[4]], say: 'Is the score above the candidate’s minimum?' },
    low: { kind: 'good', text: 'Listed only', at: [C[0], R[4]], say: 'The posting stays in the ranked list, with no further action.' },
    fill: { kind: 'step', text: 'Fill the form', at: [C[2], R[4]], say: 'When enabled, the assistant opens the posting and fills the form in the candidate’s browser.' },
    legal: { kind: 'ask', text: 'Settings cover it?', at: [C[2], R[5]], say: 'Are all eligibility questions covered by the candidate’s settings?' },
    hand: { kind: 'you', text: 'Handed back', at: [C[1], R[5]], say: 'The field is left blank and the form is handed back to the candidate.' },
    wait: { kind: 'ask', text: 'Approved?', at: [C[1], R[6]], say: 'The filled form is shown to the candidate for review.' },
    sent: { kind: 'good', text: 'Submitted', at: [C[0], R[6]], say: 'Approved: the application is submitted and the last page is captured.' },
    skip: { kind: 'stop', text: 'Not submitted', at: [C[2], R[6]], say: 'Declined, or no response within five minutes. Nothing is submitted.' },
  },
  edges: [
    { from: 'up', to: 'read' }, { from: 'read', to: 'key' },
    { from: 'key', to: 'ai', when: 'yes' }, { from: 'key', to: 'rules', when: 'no' },
    { from: 'ai', to: 'score', via: [[C[0], R[3]]] }, { from: 'rules', to: 'score', via: [[C[2], R[3]]] },
    { from: 'score', to: 'match' }, { from: 'match', to: 'low', when: 'no' }, { from: 'match', to: 'fill', when: 'yes' },
    { from: 'fill', to: 'legal' }, { from: 'legal', to: 'hand', when: 'no' }, { from: 'legal', to: 'wait', when: 'yes' },
    { from: 'wait', to: 'sent', when: 'yes' }, { from: 'wait', to: 'skip', when: ['no', 'quiet'], tag: 'no' },
  ],
};
function flow(place) {
  const ask = {}; const rows = [...document.querySelectorAll('#asks [data-ask]')];
  const board = flowBoard(place, { ...FLOW, answer: (id) => ask[id] }, { w: 12.6, d: 12.4, say: $('#flow-say') });
  let soon = null;
  rows.forEach((row) => { const c = choices(row, (v) => { ask[row.dataset.ask] = v; soon?.kill?.(); soon = later(0.05, () => board.play()); }); c.start(row.querySelector('[aria-pressed="true"]')?.value || row.querySelector('button').value); });
  $('#replay').addEventListener('click', () => board.play());
  return { enter() { board.play(); }, tick: board.tick };
}

/* ---------------- results ---------------- */
const RES = await (await fetch('data/scholar-results.json')).json();
function results(place) {
  const t = tubes(place, RES.bars, { at: [0, 0, -1.0] });
  const f = fixes(place, RES.fixes, { at: [0, 0, 2.6], w: 2.15 });
  return { enter() { t.rise(); f.flip(); }, tick: t.tick };
}

/* ---------------- conclusion ---------------- */
function end(place) {
  return ending(place, [
    { title: 'Less retyping', icon: 'paper', color: HUE.sky, tip: 'Less retyping\nDetails entered once, reused in every form' },
    { title: 'ATS-readable', icon: 'printer', color: HUE.mango, tip: 'ATS-readable résumé\nOne column, the posting’s own terms, no invented facts' },
    { title: 'Approval first', icon: 'button', color: HUE.punch, tip: 'Approval first\nNothing is submitted without the candidate’s yes' },
    { title: 'No key needed', icon: 'laptop', color: HUE.mint, tip: 'No key needed\nParsing, extraction and scoring work without AI' },
  ]);
}

copying();
const G = 31;
await createWorld({
  robot: { knob: HUE.mango },
  stops: [
    { at: [0, 0, 0], size: [13.4, 6.6], aim: [0, 1.4, 0], pitch: 16, robot: [-4.9, 0, -1.4, 0.5], build: about },
    { at: [G, 0, -2], size: [12.2, 7.6], aim: [0, 2.3, 0], pitch: 12, robot: [5.2, 0, 1.6, -0.5], build: goal },
    { at: [G * 2, 1, 2], size: [13.2, 7.4], aim: [0, 2.0, 0], pitch: 14, robot: [-3.0, 0, 1.6, 0.4], build: why },
    { at: [G * 3, 0, -2], size: [16.6, 9.2], aim: [-1.1, 1.9, 0], pitch: 30, yaw: -12, robot: null, build: architecture },
    { at: [G * 4, 0, 2], size: [13.2, 13.0], aim: [0, 0, 0.2], pitch: 62, robot: null, build: flow },
    { at: [G * 5, 0, 0], size: [13.6, 7.6], aim: [0, 0.35, 0], pitch: 38, robot: [1.25, -0.4, -4.1, 0], build: (p) => map(p, PARTS) },
    { at: [G * 6, 0, -3], size: [13.6, 6.9], aim: [0, 2.2, 0], pitch: 17, robot: [-5.6, 0, -1.0, 0.5], build: read },
    { at: [G * 7, 1, 2], size: [12.0, 7.4], aim: [-0.2, 2.75, 0], pitch: 10, robot: [5.0, 0, 1.9, -0.5], build: sort },
    { at: [G * 8, 0, -2], size: [12.8, 6.6], aim: [-0.2, 1.75, 0], pitch: 15, robot: [-5.3, 0, 0.8, 0.5], build: think },
    { at: [G * 9, 1, 2], size: [13.2, 6.4], aim: [0, 1.95, 0], pitch: 13, robot: [5.0, 0, 2.3, -0.5], build: look },
    { at: [G * 10, 0, -3], size: [12.4, 7.2], aim: [0.1, 2.85, 0], pitch: 11, robot: [1.85, 0, 2.3, 0], build: mark },
    { at: [G * 11, 1, 2], size: [12.2, 8.3], aim: [0, 3.4, 0], pitch: 9, robot: [0, 0, 1.5, 0], build: rewrite },
    { at: [G * 12, 0, -2], size: [11.4, 7.0], aim: [0, 2.85, 0], pitch: 10, robot: [4.7, 0, 1.6, -0.5], build: print },
    { at: [G * 13, 1, 2], size: [13.6, 7.0], aim: [0, 1.7, 0], pitch: 24, robot: [-6.0, 0, 0.2, 0.5], build: ask },
    { at: [G * 14, 0, -2], size: [12.6, 7.2], aim: [0, 2.65, 0], pitch: 11, robot: null, build: test },
    { at: [G * 15, 1, 2], size: [13.0, 8.4], aim: [0, 2.3, 0.8], pitch: 16, robot: null, build: results },
    { at: [G * 16, 0, -2], size: [12.0, 7.0], aim: [0, 1.9, 0], pitch: 14, robot: [0, 0, 2.1, 0], build: end },
  ],
});
