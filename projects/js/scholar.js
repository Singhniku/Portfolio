/* scholar-bot, as a place. Scores come from match-rules.js, checked against the project's Python. */

import * as THREE from 'three';
import { createWorld, choices, go, later, still } from './world.js';
import { HUE, INK, piece, group, glass, island, robot, sheet, board, word, roundBox, ball, pill, disc, flat, font, wrap, tick, cross } from './kit.js';
import { JOBS, CHECK, score } from './match-rules.js';
import { makeHand } from './hand.js';

const $ = (s) => document.querySelector(s);
const LINES = (ctx, w, h) => { ctx.fillStyle = '#f3d3a2'; ctx.beginPath(); ctx.arc(w * 0.22, h * 0.16, w * 0.1, 0, 7); ctx.fill(); ctx.fillStyle = '#eadfd1'; for (let i = 0; i < 6; i += 1) { ctx.beginPath(); ctx.roundRect(i < 2 ? w * 0.4 : w * 0.12, h * (0.09 + i * 0.13 + (i > 1 ? 0.04 : 0)), w * [0.48, 0.34, 0.76, 0.6, 0.72, 0.46][i], h * 0.055, 8); ctx.fill(); } };
const label = (parent, text, w, h, at, { size = 34, color = INK, rot = null } = {}) => board(parent, w, h, (c, W, H) => { c.fillStyle = color; c.font = font(size); c.textAlign = 'center'; const l = wrap(c, text, W - 8); l.forEach((t, i) => c.fillText(t, W / 2, H / 2 + (i - (l.length - 1) / 2) * size * 1.1 + 2)); }, at, { res: 2.6, rot });

/** Toggles in a card: several can be on. */
function toggles(root, fn) {
  const all = [...root.querySelectorAll('button')];
  const read = () => all.filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.value);
  const flip = (b) => { b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')); fn(read(), b.value); };
  all.forEach((b) => b.addEventListener('click', () => flip(b)));
  return { read, flip: (v) => flip(all.find((b) => b.value === v)) };
}
function barrier(parent, at) {
  const g = group(parent, at); piece(g, roundBox(0.5, 1.5, 0.5, 0.14, 4), HUE.violet, [0, 0.75, 0], { line: 0.05 });
  const arm = group(g, [0, 1.25, 0.32]);
  for (let i = 0; i < 6; i += 1) piece(arm, roundBox(0.24, 0.42, 0.24, 0.06, 3), i % 2 ? HUE.white : HUE.punch, [0, 0, 0.35 + i * 0.4], { rot: [Math.PI / 2, 0, 0], line: 0.035 });
  g.lift = (up) => go(arm.rotation, { x: up ? -1.35 : 0, duration: 0.4, ease: up ? 'back.out(1.4)' : 'bounce.out' });
  return g;
}
function button(parent, at) {
  const g = group(parent, at); piece(g, roundBox(1.7, 0.9, 1.5, 0.24, 5), HUE.violet, [0, 0.45, 0], { line: 0.055 });
  g.cap = piece(g, disc(0.52, 0.34, 0.14, 40), HUE.mint, [0, 1.02, 0], { line: 0.05, own: true });
  g.push = () => { if (!still) go(g.cap.position, { y: 0.88, duration: 0.09, yoyo: true, repeat: 1 }); };
  return g;
}
function plane(parent) {
  const g = group(parent); const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute([0.9, 0, 0, -0.7, 0.1, -0.62, -0.7, 0, 0, 0.9, 0, 0, -0.7, 0, 0, -0.7, 0.1, 0.62, 0.9, 0, 0, -0.7, 0, 0, -0.7, -0.42, 0], 3)); shape.computeVertexNormals();
  g.add(new THREE.Mesh(shape, flat('#ffffff', { side: THREE.DoubleSide })), new THREE.LineSegments(new THREE.EdgesGeometry(shape), new THREE.LineBasicMaterial({ color: INK }))); g.visible = false; return g;
}

/* ---------------- 1 ---------------- */
function ask(place) {
  island(place, 6.0, { squash: 0.5 });
  const belt = piece(place, roundBox(7.2, 0.4, 1.7, 0.18, 4), HUE.slate, [-1.6, 0.36, 0.7], { line: 0.05 }); belt.castShadow = false;
  for (let i = 0; i < 6; i += 1) piece(place, ball(0.2, 16, 12), HUE.white, [-4.6 + i * 1.2, 0.2, 1.55], { line: 0.04 });
  const gate = barrier(place, [1.75, 0, -0.75]); gate.rotation.y = -0.75; const btn = button(place, [3.7, 0, 0.7]);
  const hand = makeHand(place, [4.14, 5.0, 0.7], { scale: 1.02 }); hand.rotation.z = Math.PI; hand.pose('Z', true); hand.still = true;
  const papers = [0, 1, 2].map((i) => { const p = sheet(place, 1.15, 1.45, LINES, [-4.4 + i * 2.0, 1.36, 0.6], { rot: [-0.12, 0, 0] }); return p; });
  const fly = plane(place); let t = 0; let busy = false;
  function press() {
    if (busy) return; busy = true;
    go(hand.position, { y: 3.42, duration: 0.3, ease: 'power2.in', onComplete: () => { btn.push(); gate.lift(true); go(hand.position, { y: 5.0, duration: 0.5, delay: 0.15 }); } });
    const first = papers.reduce((a, b) => (a.position.x > b.position.x ? a : b));
    later(0.55, () => {
      go(first.position, { x: 2.2, duration: 0.5, ease: 'power1.in', onComplete: () => { first.visible = false; fly.visible = true; fly.position.set(2.2, 1.6, 0.6); fly.rotation.set(0, 0, 0.35); go(fly.position, { x: 7.5, y: 6.6, z: -2, duration: 1.3, ease: 'power2.in', onComplete: () => { fly.visible = false; } }); } });
      later(0.75, () => { gate.lift(false); papers.filter((p) => p !== first).forEach((p) => go(p.position, { x: p.position.x + 2.0, duration: 0.8, ease: 'power2.inOut' })); first.position.x = -6.4; first.visible = true; first.scale.setScalar(0.01); go(first.scale, { x: 1, y: 1, z: 1, duration: 0.4, delay: 0.3 }); go(first.position, { x: -4.4, duration: 0.8, delay: 0.2, ease: 'power2.out', onComplete: () => { busy = false; } }); });
    });
  }
  place.pick(btn, 'That’s you\nPress it', press); place.pick(hand, 'A person decides', press); place.pick(gate, 'The gate\nShut until someone says yes');
  papers.forEach((p) => place.pick(p, 'A filled-in application\nWaiting its turn'));
  return { tick(dt, time, on) { if (!busy && !still) hand.position.y = 5.0 + Math.sin(time * 1.6) * 0.08; if (!on || still) return; t += dt; if (t > 4.2) { t = 0; press(); } } };
}

/* ---------------- 2: seven parts, a hundred points ---------------- */
function check(place) {
  island(place, 5.2, { squash: 0.55 });
  const COL = [HUE.sky, HUE.mango, HUE.mint, HUE.punch, '#c3b6e2', HUE.mango, HUE.sky]; const H = 5.4;
  const slabs = CHECK.map(([key, text, pts], i) => {
    const h = (pts / 100) * H; const g = group(place, [-0.9, 0, 0]);
    g.body = piece(g, roundBox(4.3, h - 0.07, 1.15, 0.13, 4), COL[i], [0, 0, 0], { line: 0.05 });
    label(g, `${text}`, 3.1, Math.min(h, 0.8), [-0.45, 0, 0.59], { size: Math.min(36, h * 62) }); label(g, `${pts}`, 0.8, Math.min(h, 0.8), [1.65, 0, 0.59], { size: Math.min(40, h * 66), color: '#fff' });
    Object.assign(g, { key, pts, h, on: true }); place.pick(g, () => (g.on ? `${text}\nWorth ${pts} points. Press to remove it` : `${text}\nPress to put it back`), () => ui.flip(key));
    return g;
  });
  const tube = group(place, [2.75, 0, 0]);
  glass(tube, pill(0.42, H - 0.3, 10, 26), [0, H / 2 + 0.1, 0], { line: 0.06 });
  const fill = piece(tube, disc(0.33, 1, 0.1, 32), HUE.mint, [0, 0.5, 0], { line: 0, own: true });
  const face = { mood: (m) => window.__world?.bot.mood(m) };
  let shown = { v: 100 };
  const ui = toggles($('#parts'), draw);
  function draw(on) {
    let y = 0.06; let sum = 0;
    slabs.forEach((s) => {
      s.on = on.includes(s.key); window.gsap.killTweensOf([s.position, s.rotation, s.scale]);
      if (s.on) { go(s.position, { x: -0.9, y: y + s.h / 2, z: 0, duration: 0.5, ease: 'back.out(1.3)' }); go(s.rotation, { z: 0, y: 0, duration: 0.4 }); go(s.scale, { x: 1, y: 1, z: 1, duration: 0.4 }); y += s.h; sum += s.pts; }
    });
    slabs.filter((s) => !s.on).forEach((s, k) => { go(s.position, { x: -3.8 + (k % 2) * 0.25, y: 0.3 + k * 0.44, z: 1.3, duration: 0.7, ease: 'power2.inOut' }); go(s.rotation, { z: 0.16, y: 0.3, duration: 0.6 }); go(s.scale, { x: 0.42, y: 0.42, z: 0.42, duration: 0.6 }); });
    go(shown, { v: sum, duration: 0.5, onUpdate: () => { const v = Math.max(1, shown.v); fill.scale.y = (v / 100) * H; fill.position.y = 0.1 + ((v / 100) * H) / 2; $('#points').textContent = Math.round(shown.v); } });
    fill.material.color.set(sum >= 80 ? HUE.mint : sum >= 50 ? HUE.mango : HUE.punch); face.mood(sum >= 80 ? 'smile' : sum >= 50 ? 'oh' : 'sad');
    $('#points-say').textContent = sum === 100 ? 'out of 100' : `out of 100, without ${slabs.filter((s) => !s.on).map((s) => CHECK.find((c) => c[0] === s.key)[1].toLowerCase()).join(', ')}`;
  }
  draw(ui.read());
  return { enter(first) { if (first && !still && slabs.every((s) => s.on)) slabs.forEach((s, i) => { const y = s.position.y; s.position.y = y + 7; go(s.position, { y, duration: 0.6, delay: i * 0.09, ease: 'bounce.out' }); }); }, leave() { face.mood('smile'); } };
}

/* ---------------- 3: jobs, ranked ---------------- */
let skills = ['python', 'sql', 'docker'];
const skillsChanged = [];
function match(place) {
  island(place, 6.0, { squash: 0.5 });
  const COL = [HUE.sky, HUE.mint, HUE.punch, '#c3b6e2', HUE.mango];
  const posts = JOBS.map((j, i) => {
    const g = group(place); g.j = j; g.i = i; g.h = { v: 0.4 };
    g.col = piece(g, roundBox(1.7, 1, 1.4, 0.14, 4), COL[i], [0, 0.5, 0], { line: 0.05 });
    g.fit = () => { const geo = roundBox(1.7, Math.max(0.36, g.h.v), 1.4, 0.14, 4); g.col.geometry.dispose(); g.col.geometry = geo; g.col.children[0].geometry = geo; g.col.position.y = Math.max(0.36, g.h.v) / 2 + 0.02; g.card.position.y = Math.max(0.36, g.h.v) + 0.86; };
    g.card = sheet(g, 1.78, 1.45, () => {}, [0, 1.4, 0.1], { res: 2.4 }); g.fit();
    place.pick(g, () => `${j.title}, ${j.at}\nWants ${g.s.need.join(', ')}${g.s.missing.length ? `. Missing: ${g.s.missing.join(', ')}` : '. All there!'}`, () => go(g.card.rotation, { y: '+=6.283', duration: 0.6 }));
    return g;
  });
  const crown = group(place); piece(crown, disc(0.3, 0.2, 0.06, 5), HUE.mango, [0, 0, 0], { rot: [Math.PI / 2, 0, 0], line: 0.045 }); label(crown, '1', 0.5, 0.5, [0, 0, 0.13], { size: 34, color: '#fff' });
  function draw(mine) {
    skills = mine; skillsChanged.forEach((f) => f());
    for (const p of posts) p.s = score(mine, p.j.text);
    const order = [...posts].sort((a, b) => b.s.score - a.s.score || a.i - b.i);
    order.forEach((p, r) => {
      go(p.position, { x: (r - 2) * 2.02, z: 0, duration: 0.7, ease: 'power2.inOut' }); go(p.h, { v: 0.36 + (p.s.score / 100) * 3.0, duration: 0.7, ease: 'back.out(1.3)', onUpdate: p.fit });
      p.card.face.redraw((c, w, h) => { c.fillStyle = INK; c.textAlign = 'center'; c.font = font(50); c.fillText(`${Math.round(p.s.score)}%`, w / 2, 34); c.font = font(22, { weight: 500 }); wrap(c, p.j.title, w - 6).forEach((l, i) => c.fillText(l, w / 2, 78 + i * 25)); });
    });
    const top = order[0]; go(crown.position, { x: -4.04, y: top.s.score ? 0.36 + (top.s.score / 100) * 3.0 + 1.85 : -2, z: 0.35, duration: 0.7 }); crown.visible = top.s.score > 0;
    $('#match-say').textContent = top.s.score ? `Best fit: ${top.j.title.toLowerCase()} at ${top.j.at}, ${Math.round(top.s.score)}%.` : 'No match yet. Add a skill.';
  }
  const ui = toggles($('#skills'), draw); draw(ui.read());
  return {};
}

/* ---------------- 4: only what is true ---------------- */
function rewrite(place) {
  island(place, 5.6, { squash: 0.5 });
  const cv = sheet(place, 3.3, 4.2, () => {}, [2.3, 2.35, 0], { res: 2.2, line: 0.055 }); piece(place, roundBox(3.6, 0.22, 0.8, 0.1, 3), HUE.mango, [2.3, 0.12, 0], { line: 0.05 });
  const shield = piece(place, new THREE.SphereGeometry(2.55, 40, 24, -Math.PI * 0.5, Math.PI, Math.PI * 0.12, Math.PI * 0.72), '#ffffff', [2.3, 2.3, 0], { line: 0, shadow: false, mat: new THREE.MeshBasicMaterial({ color: HUE.violet, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false }) });
  const rule = sheet(place, 3.5, 1.25, (c, w, h) => { c.fillStyle = INK; c.font = font(26); c.textAlign = 'center'; wrap(c, '“ONLY use skills already in the resume. Never fabricate.”', w - 12).forEach((l, i) => c.fillText(l, w / 2, 34 + i * 32)); }, [-2.5, 4.95, -0.6], { color: '#fbefcb', res: 2.4, rot: [0, 0, -0.03] });
  place.pick(rule, 'From its real instructions\n“ONLY use skills/experience already in the resume — never fabricate.”'); place.pick(cv, 'The résumé\nReworded to match the job, never padded');
  const bin = group(place); let run = 0; let job = null;
  function play() {
    const id = ++run; const n = place.list.length; place.list.length = 2; void n; for (const c of [...bin.children]) { window.gsap.killTweensOf([c.position, c.rotation]); bin.remove(c); }
    const s = score(skills, job.text); const got = []; const sheetDraw = () => cv.face.redraw((c, w, h) => {
      LINES(c, w, h * 0.62); c.textAlign = 'left'; c.font = font(27); let x = 14; let y = h * 0.66;
      for (const t of skills.map((k) => k)) { const W = c.measureText(t).width + 26; if (x + W > w - 6) { x = 14; y += 44; } const hit = got.includes(t); c.fillStyle = hit ? HUE.mint : '#f4ece0'; c.beginPath(); c.roundRect(x, y - 18, W, 37, 12); c.fill(); c.fillStyle = INK; c.fillText(t, x + 13, y + 2); x += W + 9; }
    }); sheetDraw();
    s.need.forEach((k, i) => {
      const ok = s.matched.includes(k); const probe = document.createElement('canvas').getContext('2d'); probe.font = font(36); const w = probe.measureText(k).width / 100 + 0.5;
      const b = group(bin, [-5.4, 3.0, 0.7]); const body = piece(b, roundBox(w, 0.68, 0.4, 0.15, 4), '#ffffff', [0, 0, 0], { line: 0.045, own: true }); label(b, k, w, 0.6, [0, 0, 0.215], { size: 36 }); b.visible = still;
      place.pick(b, ok ? `“${k}”\nOn the résumé, so it can be used` : `“${k}”\nNot on the résumé, so it stays out`);
      const restY = 0.42 + s.missing.indexOf(k) * 0.74;
      if (still) { body.material.color.set(ok ? HUE.mint : '#f3cbc4'); b.position.set(ok ? 2.3 : -2.6, ok ? 5 + i * 0.1 : restY, 0.9); if (ok) { b.visible = false; got.push(k); } return; }
      later(0.4 + i * 0.75, () => {
        if (id !== run) return; b.visible = true;
        go(b.position, { x: ok ? 1.9 : -0.35 - w / 2, y: 2.4, duration: 0.65, ease: 'power1.in', onComplete: () => {
          if (id !== run) return;
          if (ok) { got.push(k); sheetDraw(); go(b.scale, { x: 0.01, y: 0.01, z: 0.01, duration: 0.2 }); go(cv.scale, { x: 1.05, y: 1.05, duration: 0.1, yoyo: true, repeat: 1 }); } else {
            body.material.color.set('#f3cbc4'); go(shield.material, { opacity: 0.5, duration: 0.1, yoyo: true, repeat: 1 });
            go(b.position, { x: -2.6, duration: 0.7, ease: 'power1.out' }); go(b.position, { y: restY, z: 1.0, duration: 0.7, ease: 'bounce.out' }); go(b.rotation, { z: Math.PI * 2, duration: 0.6 });
          }
        } });
      });
    });
    if (still) sheetDraw();
    $('#rewrite-say').textContent = `${s.matched.length ? `Used: ${s.matched.join(', ')}. ` : ''}${s.missing.length ? `Left out: ${s.missing.join(', ')}.` : 'Everything it asked for was already there.'}`;
  }
  const ui = choices($('#job'), (v) => { job = JOBS[Number(v)]; play(); }); let begun = false; let stale = false; skillsChanged.push(() => { stale = true; });
  return { enter() { if (!begun) { begun = true; stale = false; ui.start('0'); } else if (stale) { stale = false; play(); } }, tick(dt, time) { rule.position.y = 4.95 + Math.sin(time * 1.3) * 0.05; } };
}

/* ---------------- 5: the gate ---------------- */
function gate(place) {
  island(place, 5.8, { squash: 0.52 });
  const FIELDS = ['Name', 'Email', 'City', 'Experience']; let filled = 0; let state = 'fill'; let clock = 300; let sent = 0; let skipped = 0;
  const form = sheet(place, 3.0, 3.7, () => {}, [-2.0, 2.15, 0.2], { res: 2.2, line: 0.055 });
  const draw = () => form.face.redraw((c, w) => { FIELDS.forEach((f, i) => { const y = 34 + i * 84; c.fillStyle = '#7d6857'; c.textAlign = 'left'; c.font = font(23, { weight: 500 }); c.fillText(f, 12, y - 12); c.strokeStyle = INK; c.lineWidth = 4; c.fillStyle = '#fff'; c.beginPath(); c.roundRect(10, y + 4, w - 20, 42, 11); c.fill(); c.stroke(); const k = Math.max(0, Math.min(1, filled - i)); if (k) { c.fillStyle = HUE.sky; c.beginPath(); c.roundRect(20, y + 17, (w - 110) * k, 16, 8); c.fill(); } if (k === 1) tick(c, w - 38, y + 25, 21, HUE.mint, 7); }); });
  const bar = barrier(place, [1.3, 0, -1.0]); bar.rotation.y = -0.8; const yes = button(place, [2.6, 0, 1.0]); const no = piece(place, disc(0.42, 0.3, 0.1, 36), HUE.punch, [4.35, 0.22, 1.35], { line: 0.05 }); label(place, '✕', 0.5, 0.5, [4.35, 0.385, 1.35], { size: 40, color: '#fff', rot: [-Math.PI / 2, 0, 0] });
  const face = group(place, [2.9, 3.7, -0.4]); piece(face, disc(0.98, 0.3, 0.1, 48), HUE.white, [0, 0, 0], { rot: [Math.PI / 2, 0, 0], line: 0.06 });
  const dial = board(face, 1.7, 1.7, () => {}, [0, 0, 0.17], { res: 2.4 });
  const time = () => dial.redraw((c, w, h) => { c.lineWidth = 15; c.strokeStyle = '#efe5d8'; c.beginPath(); c.arc(w / 2, h / 2, 68, 0, 7); c.stroke(); c.strokeStyle = HUE.mango; c.beginPath(); c.arc(w / 2, h / 2, 68, -Math.PI / 2, -Math.PI / 2 + (clock / 300) * Math.PI * 2); c.stroke(); c.fillStyle = INK; c.font = font(44); c.textAlign = 'center'; c.fillText(`${Math.floor(clock / 60)}:${String(Math.floor(clock % 60)).padStart(2, '0')}`, w / 2, h / 2 + 3); });
  const fly = plane(place); const send = $('#send'); const skip = $('#skip'); const out = $('#gate-say'); draw(); time();
  const lock = (b) => { send.setAttribute('aria-disabled', String(b)); skip.setAttribute('aria-disabled', String(b)); };
  const tally = () => `Sent ${sent}, skipped ${skipped}.`;
  function fresh() { form.visible = true; form.position.set(-2.0, 2.15, 0.2); form.rotation.set(0, 0, 0); form.scale.setScalar(1); filled = still ? 4 : 0; state = still ? 'wait' : 'fill'; clock = 300; draw(); time(); lock(!still); }
  function decide(yesPlease, silent) {
    if (state !== 'wait') return; state = 'gone'; lock(true);
    if (yesPlease) {
      sent += 1; yes.push(); bar.lift(true); out.textContent = `Sent, because you said so. ${tally()}`;
      later(0.35, () => { go(form.scale, { x: 0.2, y: 0.2, z: 0.2, duration: 0.35, onComplete: () => { form.visible = false; fly.visible = !still; fly.position.set(-1.6, 2.2, 0.6); fly.rotation.set(0, 0, 0.25); fly.scale.setScalar(1.3); go(fly.position, { x: 9, y: 7, z: -3, duration: 1.6, ease: 'power2.in', onComplete: () => { fly.visible = false; } }); } }); });
    } else { skipped += 1; out.textContent = silent ? `Nobody answered, so it skipped. ${tally()}` : `Skipped. Nothing was sent. ${tally()}`; go(form.rotation, { x: -1.45, duration: 0.5, ease: 'power2.in' }); go(form.position, { y: -4, z: 2.5, duration: 0.8, delay: 0.25, ease: 'power2.in' }); }
    later(2.6, () => { bar.lift(false); fresh(); });
  }
  send.addEventListener('click', () => decide(true)); skip.addEventListener('click', () => decide(false));
  place.pick(yes, 'Send it', () => decide(true)); place.pick(no, 'Skip', () => decide(false)); place.pick(face, 'Five minutes to decide\nSilence means no'); place.pick(form, 'Filled in from the résumé\nRead it before you say yes'); place.pick(bar, 'Shut until you decide');
  let sec = 0; fresh();
  return { tick(dt, t, on) {
    if (!on || still) return;
    if (state === 'fill') { filled = Math.min(4, filled + dt * 2.4); draw(); if (filled >= 4) { state = 'wait'; lock(false); if (!sent && !skipped) out.textContent = 'Waiting for you.'; } }
    if (state === 'wait') { clock = Math.max(0, clock - dt); sec += dt; if (sec > 1) { sec = 0; time(); } if (clock <= 0) decide(false, true); yes.cap.scale.setScalar(1 + Math.sin(t * 4) * 0.035); }
  } };
}

/* ---------------- 6 ---------------- */
function know(place) {
  island(place, 5.2, { squash: 0.52 });
  const wall = group(place, [0, 0.45, -0.3]); piece(wall, roundBox(8.2, 3.0, 0.34, 0.16, 4), '#fbe6c0', [0, 1.6, -0.25], { line: 0.06 });
  const cells = Array.from({ length: 52 }, (_, i) => { const g = group(wall, [((i % 13) - 6) * 0.6, 2.65 - Math.floor(i / 13) * 0.7, 0]); piece(g, roundBox(0.5, 0.56, 0.24, 0.1, 3), HUE.mint, [0, 0, 0], { line: 0.035 }); board(g, 0.42, 0.42, (c, w, h) => tick(c, w / 2, h / 2, w * 0.62), [0, 0, 0.13], { res: 2 }); return g; });
  const wave = () => cells.forEach((c, i) => go(c.rotation, { y: `+=${Math.PI * 2}`, duration: 0.7, delay: ((i % 13) + Math.floor(i / 13)) * 0.05 }));
  place.pick(wall, '52 tests, all passing\nPress for a wave', wave);
  return { enter(first) { if (first) later(0.6, wave); } };
}

const D = 27;
await createWorld({
  robot: { knob: HUE.mango },
  stops: [
    { at: [0, 0, 0], size: [12.2, 6.8], aim: [0, 2.35, 0], pitch: 14, robot: [-5.0, 0, 1.9, 0.6], build: ask },
    { at: [D, 1, -3], size: [10.4, 7.2], aim: [0, 2.7, 0], pitch: 10, robot: [4.0, 0, 0.7, -0.3], build: check },
    { at: [D * 2, 0, 2], size: [12.0, 7.0], aim: [0, 2.3, 0], pitch: 13, robot: [4.7, 0, 1.9, -0.4], build: match },
    { at: [D * 3, 1, -2], size: [11.4, 7.2], aim: [-0.2, 2.6, 0], pitch: 11, robot: [-4.4, 0, 0.6, 0.5], build: rewrite },
    { at: [D * 4, 0, 2], size: [11.6, 6.6], aim: [0, 2.05, 0], pitch: 15, robot: [-4.4, 0, 1.0, 0.5], build: gate },
    { at: [D * 5, 0, 0], size: [10.6, 6.0], aim: [0, 1.75, 0], pitch: 12, robot: [4.3, 0, 1.2, -0.3], build: know },
  ],
});
