/* Shared parts of the "How it's built" pages: the table-top map of the whole machine,
   moving belts, signposts, arches, a laptop that types, and a crowd of equal pieces. */

import * as THREE from 'three';
import { go, later, still, jump } from './world.js';
import { HUE, INK, piece, group, sheet, board, roundBox, ball, pill, disc, ring, flat, font, wrap, inkMat, toon, tick, cross, airInk } from './kit.js';

export const $ = (s, r = document) => r.querySelector(s);
export const COLOURS = [HUE.sky, HUE.mango, HUE.mint, HUE.punch, '#b7a9da', HUE.sky, HUE.mango, HUE.mint, HUE.punch, '#b7a9da'];

/** Flat words on a surface, shrunk until they fit. */
export function label(parent, text, w, h, at, { size = 34, color = INK, rot = null, weight = 600, air = false } = {}) {
  const draw = (t) => (c, W, H) => {
    let px = size; let lines; c.textAlign = 'center'; c.fillStyle = air ? airInk() : color;
    do { c.font = font(px, { weight }); lines = wrap(c, t, W - 6); px -= 1; } while (px > 11 && (lines.length * (px + 1) * 1.12 > H || lines.some((l) => c.measureText(l).width > W - 4)));
    lines.forEach((l, i) => c.fillText(l, W / 2, H / 2 + (i - (lines.length - 1) / 2) * (px + 1) * 1.12 + 2));
  };
  const m = board(parent, w, h, draw(text), at, { res: 2.6, rot });
  m.air = air;
  m.say = (t) => m.redraw(draw(t));
  return m;
}

/** Buttons that can each be on or off. */
export function toggles(root, fn) {
  const all = [...root.querySelectorAll('button')];
  const read = () => all.filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.value);
  const flip = (b) => { b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')); fn(read(), b.value); };
  all.forEach((b) => b.addEventListener('click', () => flip(b)));
  return { read, flip: (v) => flip(all.find((b) => b.value === v)) };
}

/** A conveyor whose arrows really move. */
export function belt(parent, w, at, { d = 1.5, h = 0.3, color = HUE.slate, speed = 0.5 } = {}) {
  const g = group(parent, at);
  const b = piece(g, roundBox(w, h, d, 0.14, 4), color, [0, 0, 0], { line: 0.05 }); b.castShadow = false;
  const top = board(g, w - 0.4, d * 0.62, (c, W, H) => { c.strokeStyle = 'rgba(255,255,255,0.42)'; c.lineWidth = 11; for (let x = 35; x < W + 50; x += 70) { c.beginPath(); c.moveTo(x - 13, H * 0.26); c.lineTo(x + 9, H * 0.5); c.lineTo(x - 13, H * 0.74); c.stroke(); } }, [0, h / 2 + 0.012, 0], { rot: [-Math.PI / 2, 0, 0], res: 1.2 });
  const tex = top.material.map; tex.wrapS = THREE.RepeatWrapping; const step = 70 / ((w - 0.4) * 100); let x = 0;
  g.tick = (dt, on = 1) => { x = (x + dt * speed * on * step * 2.2) % step; tex.offset.x = -x; };
  return g;
}

/** A little signpost: "In", "Out". */
export function sign(parent, text, at, { color = '#fff', rot = 0 } = {}) {
  const g = group(parent, at, [0, rot, 0]);
  piece(g, pill(0.05, 0.9), HUE.slate, [0, 0.5, 0], { line: 0.03 });
  const w = Math.max(0.9, text.length * 0.2 + 0.45);
  sheet(g, w, 0.5, (c, W, H) => { c.fillStyle = INK; c.textAlign = 'center'; c.font = font(31); c.fillText(text, W / 2, H / 2 + 2); }, [0, 1.12, 0.05], { color, r: 0.12, line: 0.04, res: 2.4 });
  return g;
}

/** A frame the work passes under, with its name on top. */
export function arch(parent, text, at, { color = HUE.violet, w = 1.5, h = 2.0, d = 1.7 } = {}) {
  const g = group(parent, at);
  for (const z of [-d / 2, d / 2]) piece(g, roundBox(0.3, h, 0.24, 0.1, 3), color, [0, h / 2, z], { line: 0.045 });
  g.beam = piece(g, roundBox(0.36, 0.34, d + 0.3, 0.12, 3), color, [0, h + 0.05, 0], { line: 0.045 });
  g.plate = sheet(g, w, 0.72, () => {}, [0, h + 0.52, d / 2 - 0.1], { r: 0.13, line: 0.04, res: 2.4 });
  g.name = label(g.plate, text, w * 0.94, 0.66, [0, 0, 0.07], { size: 28 });
  g.dim = (off) => { g.plate.body.material.color.set(off ? '#ece4d9' : '#ffffff'); };
  g.flash = () => { if (!still) go(g.scale, { y: 1.08, x: 1.08, z: 1.08, duration: 0.13, yoyo: true, repeat: 1 }); };
  return g;
}

/** Many equal pieces drawn at once. */
export function crowd(parent, geo, n, { line = 0.03, shadow = true } = {}) {
  const g = group(parent); const mat = toon('#ffffff', { own: true });
  const a = new THREE.InstancedMesh(geo, mat, n); const b = new THREE.InstancedMesh(geo, inkMat(line), n);
  a.castShadow = a.receiveShadow = shadow; a.frustumCulled = b.frustumCulled = false; b.raycast = () => {};
  g.add(a, b); const m = new THREE.Matrix4(); const p = new THREE.Vector3(); const q = new THREE.Quaternion(); const e = new THREE.Euler(); const s = new THREE.Vector3(); const c = new THREE.Color();
  g.set = (i, x, y, z, { sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0, color = null } = {}) => { m.compose(p.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), s.set(sx, sy, sz)); a.setMatrixAt(i, m); b.setMatrixAt(i, m); if (color) a.setColorAt(i, c.set(color)); };
  g.done = () => { a.instanceMatrix.needsUpdate = b.instanceMatrix.needsUpdate = true; if (a.instanceColor) a.instanceColor.needsUpdate = true; a.computeBoundingSphere(); };
  g.body = a;
  return g;
}

/** Walks something through a list of places, one after another. A newer walk cancels an older one. */
export function walker(obj) {
  let run = 0;
  const w = {
    stop() { run += 1; window.gsap.killTweensOf([obj.position, obj.rotation, obj.scale]); },
    go(steps, done) {
      w.stop(); const id = run; let i = 0;
      const next = () => {
        if (id !== run) return;
        const s = steps[i]; i += 1;
        if (!s) { done?.(); return; }
        if (typeof s === 'function') { s(); next(); return; }
        if (typeof s === 'number') { later(s, next); return; }
        const { t = 0.6, hop = 0, ease = 'power1.inOut', ...to } = s;
        if (hop && !still) { const y0 = obj.position.y; const y1 = to.y ?? y0; delete to.y; go(obj.position, { ...to, duration: t, ease: 'power1.inOut', onComplete: next }); window.gsap.to(obj.position, { keyframes: [{ y: Math.max(y0, y1) + hop, duration: t / 2, ease: 'power2.out' }, { y: y1, duration: t / 2, ease: 'power2.in' }] }); } else go(obj.position, { ...to, duration: t, ease, onComplete: next });
      };
      next();
    },
  };
  return w;
}

/** The whole machine as a model on a table. Press any part to go there. */
export function map(place, parts) {
  const top = piece(place, roundBox(12.4, 0.5, 6.7, 0.24, 5), '#fffaf2', [0, -0.25, 0], { line: 0.07 }); top.castShadow = false;
  const under = piece(place, roundBox(11.9, 0.6, 6.2, 0.24, 5), HUE.lilac, [0, -0.78, 0], { line: 0.07 }); under.castShadow = false;
  const half = Math.ceil(parts.length / 2); const gap = 10.0 / (half - 1 || 1);
  const spots = parts.map((_, i) => (i < half ? [-5.0 + i * gap, 0, -1.75] : [5.0 - (i - half) * (10.0 / Math.max(1, half - 1)), 0, 1.45]));
  const pts = [new THREE.Vector3(-6.0, 0.05, spots[0][2] + 1.0)];
  spots.forEach(([x, , z], i) => { pts.push(new THREE.Vector3(x, 0.05, z + 1.02)); if (i === half - 1) pts.push(new THREE.Vector3(6.0, 0.05, -0.2)); });
  const road = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const lane = piece(place, new THREE.TubeGeometry(road, 160, 0.2, 8), '#ead9c3', [0, -0.06, 0], { line: 0 }); lane.scale.y = 0.35; lane.castShadow = false;
  const minis = parts.map((p, i) => {
    const g = group(place, spots[i]);
    piece(g, roundBox(1.5, 0.52, 1.15, 0.16, 4), COLOURS[i % COLOURS.length], [0, 0.27, 0], { line: 0.045 });
    g.toy = group(g, [0, 0.54, 0]); p.icon(g.toy);
    label(g, p.name, 1.42, 0.42, [0, 0.27, 0.585], { size: 29, color: '#fff' });
    const n = group(g, [-0.72, 0.62, 0.5]); piece(n, disc(0.2, 0.12, 0.05, 28), '#fff', [0, 0, 0], { rot: [Math.PI / 2, 0, 0], line: 0.03 }); label(n, String(i + 1), 0.34, 0.34, [0, 0, 0.075], { size: 25 });
    place.pick(g, `${i + 1}. ${p.title}\n${p.does}`, () => jump(typeof p.to === 'string' ? document.getElementById(p.to) : document.querySelectorAll('.stop')[p.to ?? i + 1]));
    return g;
  });
  const parcel = group(place); piece(parcel, roundBox(0.42, 0.42, 0.42, 0.1, 3), HUE.punch, [0, 0.24, 0], { line: 0.035 });
  const at = spots.map(([x, , z]) => { let best = 0; let d = 1e9; for (let k = 0; k <= 200; k += 1) { const q = road.getPointAt(k / 200); const e = (q.x - x) ** 2 + (q.z - z - 1.02) ** 2; if (e < d) { d = e; best = k / 200; } } return best; });
  let u = 0; const v = new THREE.Vector3();
  const put = () => { road.getPointAt(Math.min(1, u), v); parcel.position.copy(v); };
  put();
  return { tick(dt, time, on) {
    minis.forEach((m, i) => { m.toy.rotation.y = Math.sin(time * 0.9 + i) * 0.22; });
    if (!on || still) return;
    const was = u; u += dt / 13; if (u > 1.06) u = 0;
    put(); parcel.position.y += Math.abs(Math.sin(time * 6)) * 0.09; parcel.rotation.y = time * 0.8;
    at.forEach((a, i) => { if (was < a && u >= a) go(minis[i].position, { y: 0.32, duration: 0.16, yoyo: true, repeat: 1, ease: 'power2.out' }); });
  } };
}

/** Small pictures for the map, made from the same blocks. */
export const icons = {
  paper: (g) => { const s = sheet(g, 0.62, 0.82, (c, w, h) => { c.fillStyle = '#d9c6b0'; for (let i = 0; i < 5; i += 1) { c.beginPath(); c.roundRect(w * 0.14, h * (0.16 + i * 0.16), w * (i % 2 ? 0.5 : 0.7), h * 0.07, 4); c.fill(); } }, [0, 0.45, 0], { line: 0.035 }); s.rotation.x = -0.12; },
  drawers: (g) => { piece(g, roundBox(0.8, 0.84, 0.6, 0.1, 3), '#fff', [0, 0.44, 0], { line: 0.035 }); [0.2, 0.46, 0.72].forEach((y, i) => { piece(g, roundBox(0.66, 0.2, 0.12, 0.05, 2), [HUE.mint, HUE.mango, HUE.punch][i], [0, y - 0.02, i === 1 ? 0.42 : 0.31], { line: 0.025 }); }); },
  bulb: (g) => { piece(g, ball(0.32, 22, 16), '#ffe3a1', [0, 0.58, 0], { line: 0.035 }); piece(g, disc(0.17, 0.24, 0.06, 24), HUE.grey, [0, 0.18, 0], { line: 0.03 }); },
  find: (g) => { const a = group(g, [0, 0.5, 0], [0, 0, -0.5]); piece(a, ring(0.27, 0.07), HUE.ink, [0, 0.1, 0], { line: 0 }); piece(a, disc(0.25, 0.03, 0.01, 28), '#e3f2f8', [0, 0.1, 0], { rot: [Math.PI / 2, 0, 0], line: 0 }); piece(a, pill(0.06, 0.3), HUE.mango, [0, -0.36, 0], { line: 0.03 }); },
  score: (g) => [0.34, 0.6, 0.86].forEach((h, i) => piece(g, roundBox(0.24, h, 0.3, 0.07, 3), [HUE.sky, HUE.mango, HUE.mint][i], [(i - 1) * 0.3, h / 2, 0], { line: 0.03 })),
  pencil: (g) => { const a = group(g, [0, 0.46, 0], [0, 0, -0.6]); piece(a, roundBox(0.2, 0.7, 0.2, 0.06, 3), HUE.mango, [0, 0.08, 0], { line: 0.03 }); piece(a, new THREE.ConeGeometry(0.115, 0.22, 16), HUE.skin, [0, -0.38, 0], { rot: [Math.PI, 0, 0], line: 0.025 }); piece(a, roundBox(0.21, 0.14, 0.21, 0.05, 3), HUE.punch, [0, 0.48, 0], { line: 0.03 }); },
  printer: (g) => { piece(g, roundBox(0.9, 0.42, 0.6, 0.12, 3), '#fff', [0, 0.24, 0], { line: 0.035 }); piece(g, roundBox(0.56, 0.6, 0.05, 0.02, 2), '#fff', [0, 0.62, -0.05], { rot: [-0.14, 0, 0], line: 0.03 }); piece(g, ball(0.05), HUE.mint, [0.32, 0.3, 0.31], { line: 0 }); },
  button: (g) => { piece(g, roundBox(0.72, 0.36, 0.62, 0.12, 3), '#fff', [0, 0.18, 0], { line: 0.035 }); piece(g, disc(0.24, 0.18, 0.07, 28), HUE.punch, [0, 0.44, 0], { line: 0.03 }); },
  check: (g) => { const s = group(g, [0, 0.46, 0]); piece(s, disc(0.4, 0.16, 0.06, 36), '#fff', [0, 0, 0], { rot: [Math.PI / 2, 0, 0], line: 0.035 }); board(s, 0.6, 0.6, (c, w, h) => tick(c, w / 2, h / 2, w * 0.6, HUE.mint, 11), [0, 0, 0.1]); },
  laptop: (g) => { piece(g, roundBox(0.86, 0.08, 0.56, 0.04, 2), HUE.grey, [0, 0.06, 0.06], { line: 0.03 }); piece(g, roundBox(0.82, 0.56, 0.06, 0.03, 2), HUE.ink, [0, 0.38, -0.24], { rot: [-0.18, 0, 0], line: 0.03 }); },
  sound: (g) => [0.3, 0.66, 0.9, 0.52, 0.24].forEach((h, i) => piece(g, pill(0.07, Math.max(0.05, h - 0.14), 6, 14), [HUE.punch, HUE.mango, HUE.mint, HUE.sky, HUE.violet][i], [(i - 2) * 0.2, 0.5, 0], { line: 0.03 })),
  words: (g) => { const s = sheet(g, 0.95, 0.6, (c, w, h) => { c.fillStyle = INK; c.textAlign = 'center'; c.font = font(34); c.fillText('abc', w / 2, h / 2); }, [0, 0.5, 0], { line: 0.035 }); piece(g, pill(0.04, 0.2), HUE.ink, [0, 0.12, 0], { line: 0 }); return s; },
  broom: (g) => { const a = group(g, [0, 0.5, 0], [0, 0, 0.4]); piece(a, pill(0.045, 0.7), HUE.slate, [0, 0.1, 0], { line: 0.025 }); piece(a, new THREE.ConeGeometry(0.28, 0.36, 20), HUE.mango, [0, -0.36, 0], { line: 0.03 }); },
  swap: (g) => { piece(g, roundBox(0.4, 0.4, 0.34, 0.1, 3), HUE.mint, [-0.27, 0.24, 0], { line: 0.03 }); piece(g, roundBox(0.4, 0.4, 0.34, 0.1, 3), HUE.punch, [0.27, 0.24, 0], { line: 0.03 }); const r = piece(g, new THREE.TorusGeometry(0.28, 0.045, 8, 24, Math.PI), INK, [0, 0.52, 0], { line: 0 }); return r; },
  film: (g) => { sheet(g, 0.96, 0.62, (c, w, h) => { c.fillStyle = INK; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; for (let i = 0; i < 7; i += 1) { c.fillRect(6 + i * 13, 4, 7, 7); c.fillRect(6 + i * 13, h - 11, 7, 7); } c.fillStyle = '#f7d9a8'; c.fillRect(7, 16, w - 14, h - 32); c.fillStyle = INK; c.beginPath(); c.moveTo(w * 0.42, h * 0.36); c.lineTo(w * 0.62, h * 0.5); c.lineTo(w * 0.42, h * 0.64); c.fill(); }, [0, 0.44, 0], { line: 0.035 }); },
  send: (g) => { piece(g, roundBox(0.52, 0.86, 0.1, 0.09, 3), HUE.ink, [0, 0.46, 0], { line: 0 }); board(g, 0.42, 0.66, (c, w, h) => { c.fillStyle = '#d6ecf5'; c.beginPath(); c.roundRect(0, 0, w, h, 6); c.fill(); c.fillStyle = HUE.punch; c.beginPath(); c.roundRect(6, 12, w * 0.6, 12, 6); c.fill(); c.fillStyle = HUE.mint; c.beginPath(); c.roundRect(w * 0.26, 32, w * 0.6, 12, 6); c.fill(); }, [0, 0.47, 0.06]); },
};

/** A laptop that types what it is given: [text, kind] lines, kind 'in' for what you type. */
export function laptop(parent, at, { w = 6.6, h = 4.0, rows = 11 } = {}) {
  const g = group(parent, at);
  piece(g, roundBox(w + 0.5, 0.24, 2.7, 0.11, 4), HUE.grey, [0, 0.12, 1.25], { line: 0.055 });
  board(g, w - 0.5, 1.4, (c, W, H) => { c.fillStyle = '#fffdf9'; for (let r = 0; r < 4; r += 1) for (let k = 0; k < 13; k += 1) { c.beginPath(); c.roundRect(4 + k * (W / 13), 4 + r * (H / 4), W / 13 - 9, H / 4 - 8, 6); c.fill(); } }, [0, 0.255, 1.05], { rot: [-Math.PI / 2, 0, 0], res: 1.4 });
  const lid = group(g, [0, 0.2, -0.05], [-0.1, 0, 0]);
  piece(lid, roundBox(w + 0.4, h + 0.4, 0.2, 0.16, 4), HUE.slate, [0, h / 2 + 0.12, -0.1], { line: 0.055 });
  let lines = []; let shown = 0; let blink = 0; let on = false;
  const size = (h * 100 - 36) / rows;
  const draw = (c, W, H) => {
    c.fillStyle = '#4a3b30'; c.beginPath(); c.roundRect(0, 0, W, H, 16); c.fill(); let left = shown; let y = 30;
    const seen = lines.slice(-rows);
    seen.forEach(([t, kind], i) => {
      const part = left === Infinity ? t : t.slice(0, Math.max(0, left)); if (left !== Infinity) left -= kind === 'in' ? t.length : t.length ? 6 : 1;
      if (part || left > 0) { c.font = `600 ${size * 0.6}px ui-monospace, "SF Mono", Menlo, monospace`; c.textAlign = 'left'; c.fillStyle = { in: '#ffe3a1', good: '#a9dcc0', bad: '#f3b3ab', dim: '#cbb9a6' }[kind] || '#fff7ec'; const full = kind === 'in' ? part : left > -6 || left === Infinity ? t : ''; let px = size * 0.6; while (c.measureText(full).width > W - 34 && px > 9) { px -= 0.5; c.font = `600 ${px}px ui-monospace, "SF Mono", Menlo, monospace`; } c.fillText((kind === 'in' ? '› ' : '  ') + full, 14, y); }
      y += size; void i;
    });
    if (blink) { c.fillStyle = '#ffe3a1'; c.fillRect(16, Math.min(H - 20, y - size * 0.25), 12, size * 0.6); }
  };
  const face = board(lid, w, h, draw, [0, h / 2 + 0.12, 0.012], { res: 2.2 });
  g.run = (next) => { lines = next; shown = still ? Infinity : 0; on = !still; face.redraw(); };
  let acc = 0;
  g.tick = (dt) => {
    if (!on) return; acc += dt; if (acc < 0.035) return; acc = 0;
    if (shown !== Infinity) { shown += 1; const total = lines.reduce((a, [t, k]) => a + (k === 'in' ? t.length : t.length ? 6 : 1), 0); if (shown > total + 8) { shown = Infinity; on = false; } face.redraw(); }
  };
  return g;
}

/** Copy buttons: `<button data-copy="text">`. */
export function copying() {
  for (const b of document.querySelectorAll('[data-copy]')) {
    b.addEventListener('click', async () => { const was = b.textContent; try { await navigator.clipboard.writeText(b.dataset.copy.replaceAll('\\n', '\n')); b.textContent = 'Copied'; } catch { b.textContent = 'Press ⌘C'; const r = document.createRange(); r.selectNodeContents($(b.dataset.from)); const s = getSelection(); s.removeAllRanges(); s.addRange(r); } setTimeout(() => { b.textContent = was; }, 1600); });
  }
}
export { cross, tick, flat };
