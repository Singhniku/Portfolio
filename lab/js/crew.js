/* Things this page's 3D boards share: many robots for the price of one, cards and balls by the
   hundred, the person who takes over, the telephone, and small pictures that lie on things.

   A robot from the kit is about 24 drawings. A crew keeps that many for the whole team, because
   every part is drawn once for all of them, so five robots cost the same as one. */

import { THREE } from '../../projects/kit/space.js';
import { narrow } from '../../projects/kit/dom.js';
import { robot, piece, group, roundBox, ball, pill, ring, disc, toon, flat, inkMat, HUE, INK } from '../../projects/kit/toy.js';

export const MODEL_HUE = ['#3a6ea8', '#bd6428', '#178f70'];
export const STEP_HUE = { s: '#fffaf0', l: HUE.sky, c: HUE.mango, h: HUE.violet, x: HUE.punch, off: '#eadfd0' };

const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
const WORLD = () => new THREE.Sphere(new THREE.Vector3(), 80);
const dummy = new THREE.Object3D();
const tone = new THREE.Color();

/** Hundreds of the same thing in two drawings: the thing and its ink line. */
export function swarm(parent, geo, n, { color = '#ffffff', line = 0.035, shadow = true, mat = null } = {}) {
  const mesh = new THREE.InstancedMesh(geo, mat || toon('#ffffff', { own: true }), n);
  mesh.boundingSphere = WORLD(); mesh.frustumCulled = false; mesh.castShadow = shadow; mesh.receiveShadow = shadow;
  tone.set(color);
  for (let i = 0; i < n; i += 1) { mesh.setMatrixAt(i, ZERO); if (!mat) mesh.setColorAt(i, tone); }
  parent.add(mesh);
  if (line) {
    const ink = new THREE.InstancedMesh(geo, inkMat(line), n);
    ink.instanceMatrix = mesh.instanceMatrix; ink.frustumCulled = false; ink.raycast = () => {}; parent.add(ink);
  }
  return {
    mesh, n,
    put(i, x, y, z, { rx = 0, ry = 0, rz = 0, s = 1, sx = s, sy = s, sz = s } = {}) {
      dummy.position.set(x, y, z); dummy.rotation.set(rx, ry, rz); dummy.scale.set(sx, sy, sz); dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix); mesh.instanceMatrix.needsUpdate = true;
    },
    hide(i) { mesh.setMatrixAt(i, ZERO); mesh.instanceMatrix.needsUpdate = true; },
    tint(i, c) { mesh.setColorAt(i, tone.set(c)); mesh.instanceColor.needsUpdate = true; },
    mix(i, a, b, k) { mesh.setColorAt(i, tone.set(a).lerp(other.set(b), k)); mesh.instanceColor.needsUpdate = true; },
  };
}
const other = new THREE.Color();

/** A team of the kit's robots. Each one moves, blinks and changes its face on its own. */
export function crew(parent, n, { scale = 1, knob = HUE.punch } = {}) {
  const hold = new THREE.Group();
  const all = Array.from({ length: n }, () => robot(hold, [0, 0, 0], { scale, knob: '#ffffff' }));
  const parts = new Map();
  for (const r of all) {
    r.traverse((o) => {
      if (!o.isMesh) return;
      const ink = o.material.side === THREE.BackSide ? o.material.customProgramCacheKey() : '';
      const key = [o.geometry.type, JSON.stringify(o.geometry.parameters || 0), o.material.color.getHex(), ink, o.castShadow, o === r.parts.bulb].join('|');
      if (!parts.has(key)) parts.set(key, { geo: o.geometry, mat: o.material, cast: o.castShadow, bulb: o === r.parts.bulb, who: [] });
      parts.get(key).who.push(o);
    });
  }
  const list = [...parts.values()];
  for (const p of list) {
    p.mesh = new THREE.InstancedMesh(p.geo, p.mat, p.who.length);
    p.mesh.castShadow = p.cast; p.mesh.receiveShadow = p.cast; p.mesh.frustumCulled = false; p.mesh.raycast = () => {};
    parent.add(p.mesh);
  }
  const bulb = list.find((p) => p.bulb);
  all.paint = (c) => { for (let i = 0; i < n; i += 1) bulb.mesh.setColorAt(i, tone.set(c)); bulb.mesh.instanceColor.needsUpdate = true; };
  all.paint(knob);
  const seen = (o) => { for (let p = o; p && p !== hold; p = p.parent) if (!p.visible) return false; return true; };
  all.sync = () => {
    hold.updateMatrixWorld();
    for (const p of list) { p.who.forEach((o, i) => p.mesh.setMatrixAt(i, seen(o) ? o.matrixWorld : ZERO)); p.mesh.instanceMatrix.needsUpdate = true; }
  };
  return all;
}

/** An unseen box that can be pressed, for things that are drawn as part of a swarm. */
export function pad(parent, w, h, d, at) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial()); m.position.set(...at); m.visible = false; parent.add(m); return m;
}
/** An empty spot for a label to follow. */
export const spot = (parent, at) => group(parent, at);

/** Which one of a swarm is under the pointer? */
export function pointer(S) {
  const ray = new THREE.Raycaster(); const at = new THREE.Vector2(9, 9);
  const set = (e) => { const r = S.canvas.getBoundingClientRect(); at.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2); };
  for (const k of ['pointermove', 'pointerdown', 'pointerup']) S.canvas.addEventListener(k, set, true);
  S.canvas.addEventListener('pointerleave', () => at.set(9, 9));
  return {
    which(mesh) { if (at.x > 1.5) return -1; ray.setFromCamera(at, S.camera); return ray.intersectObject(mesh, false)[0]?.instanceId ?? -1; },
    on(plane) { ray.setFromCamera(at, S.camera); return ray.ray.intersectPlane(plane, new THREE.Vector3()); },
  };
}

/** A flat piece of ground with round corners. */
export function slab(parent, w, d, { at = [0, 0, 0], h = 0.34, r = 1.1, top = '#ffffff', side = HUE.lilac, line = 0.06 } = {}) {
  const shape = (a, b, c) => {
    const s = new THREE.Shape(); const x = a / 2; const y = b / 2; c = Math.min(c, x, y);
    s.moveTo(-x + c, -y); s.lineTo(x - c, -y); s.absarc(x - c, -y + c, c, -Math.PI / 2, 0); s.lineTo(x, y - c); s.absarc(x - c, y - c, c, 0, Math.PI / 2);
    s.lineTo(-x + c, y); s.absarc(-x + c, y - c, c, Math.PI / 2, Math.PI); s.lineTo(-x, -y + c); s.absarc(-x + c, -y + c, c, Math.PI, Math.PI * 1.5); return s;
  };
  const solid = (a, b, c, t, mat) => { const g = new THREE.ExtrudeGeometry(shape(a, b, c), { depth: t, bevelEnabled: false, curveSegments: 20 }); g.rotateX(-Math.PI / 2); return new THREE.Mesh(g, mat); };
  const g = group(parent, at);
  const face = solid(w, d, r, 0.1, toon(top)); face.position.y = -0.1; face.receiveShadow = true;
  const under = solid(w - 0.02, d - 0.02, r, h - 0.1, toon(side)); under.position.y = -h;
  const edge = solid(w + line * 1.6, d + line * 1.6, r + line, h + line * 1.4, flat(INK, { side: THREE.BackSide })); edge.position.y = -h - line * 0.7;
  const seam = solid(w + line * 0.5, d + line * 0.5, r, 0.028, flat(INK)); seam.position.y = -0.13;
  g.add(face, under, edge, seam);
  return g;
}

/** A small picture painted once and laid on as many things as needed. */
export function stickers(parent, n, size, draw, { order = 2 } = {}) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d');
  c.lineCap = 'round'; c.lineJoin = 'round'; c.translate(64, 64); draw(c);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const geo = new THREE.PlaneGeometry(size, size);
  const s = swarm(parent, geo, n, { line: 0, shadow: false, mat: new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }) });
  s.mesh.renderOrder = order; s.mesh.raycast = () => {};
  return s;
}
const pen = (c, color, w) => { c.strokeStyle = color; c.lineWidth = w; };
const path = (c, pts) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };
export const PICTURE = {
  tick: (c, color = '#fff') => { pen(c, color, 17); path(c, [[-32, 2], [-9, 25], [34, -24]]); },
  cross: (c, color = '#fff') => { pen(c, color, 17); path(c, [[-26, -26], [26, 26]]); path(c, [[26, -26], [-26, 26]]); },
  say: (c) => { pen(c, INK, 9); c.beginPath(); c.roundRect(-38, -32, 76, 52, 20); c.stroke(); path(c, [[-14, 21], [-20, 38], [4, 21]]); },
  look: (c) => { pen(c, INK, 10); c.beginPath(); c.arc(-8, -8, 24, 0, 7); c.stroke(); path(c, [[11, 11], [34, 34]]); },
  change: (c) => { pen(c, INK, 9); path(c, [[-34, 34], [-27, 11], [19, -35], [35, -19], [-11, 27], [-34, 34]]); path(c, [[6, -22], [22, -6]]); },
  person: (c) => { pen(c, INK, 9); c.beginPath(); c.arc(0, -17, 17, 0, 7); c.stroke(); c.beginPath(); c.arc(0, 40, 32, Math.PI * 1.08, Math.PI * 1.92); c.stroke(); },
};

/** The person who takes a call over. Same drawn style as the robot. */
export function person(parent, at = [0, 0, 0], { scale = 1 } = {}) {
  const g = group(parent, at); g.scale.setScalar(scale); const all = group(g);
  piece(all, pill(0.46, 0.42, 10, 24), '#a7bfce', [0, 0.52, 0], { line: 0.05 });
  const head = group(all, [0, 1.5, 0]);
  piece(head, ball(0.5), HUE.skin, [0, 0, 0], { line: 0.05 });
  piece(head, new THREE.SphereGeometry(0.535, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.46), '#7a543c', [0, 0.05, -0.05], { line: 0.045, rot: [-0.42, 0, 0] });
  piece(head, ball(0.27, 20, 14), '#7a543c', [0, 0.42, -0.4], { line: 0.045 });
  piece(head, new THREE.TorusGeometry(0.58, 0.05, 8, 28, Math.PI), HUE.violet, [0, 0.06, 0], { line: 0 });
  for (const x of [-0.56, 0.56]) piece(head, pill(0.1, 0.13, 6, 14), HUE.violet, [x, 0, 0], { line: 0.04 });
  const face = group(head, [0, 0, 0.47]);
  const eyes = [-0.17, 0.17].map((x) => { const e = new THREE.Mesh(ball(0.055, 14, 10), flat(INK)); e.position.set(x, -0.02, 0); e.scale.z = 0.4; face.add(e); return e; });
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.02, 6, 16, Math.PI * 0.8), flat(INK)); smile.rotation.z = Math.PI * 1.1; smile.position.set(0, -0.13, 0); face.add(smile);
  for (const x of [-0.3, 0.3]) { const c = new THREE.Mesh(ball(0.06, 12, 8), flat('#eea79c')); c.scale.set(1.2, 0.7, 0.3); c.position.set(x, -0.13, -0.07); face.add(c); }
  const hands = [-1, 1].map((s) => piece(all, ball(0.13, 16, 12), HUE.skin, [s * 0.58, 0.62, 0.22], { line: 0.04 }));
  const rest = hands.map((h) => h.position.clone()); let t = 0; let blink = 2; let up = 0;
  g.wave = () => { up = 1.1; };
  g.tick = (dt) => {
    t += dt; blink -= dt; if (blink < -0.12) blink = 2.4 + Math.random() * 3; up = Math.max(0, up - dt);
    for (const e of eyes) e.scale.y = blink < 0 ? 0.15 : 1;
    head.position.y = 1.5 + Math.sin(t * 1.9) * 0.02; head.rotation.z = Math.sin(t * 0.9) * 0.03;
    hands[1].position.lerp(up ? dummy.position.set(0.72 + Math.sin(t * 16) * 0.1, 1.5, 0.25) : rest[1], Math.min(1, dt * 10));
  };
  return g;
}

/** A desk telephone. Calls come out of it. */
export function telephone(parent, at = [0, 0, 0], { scale = 1 } = {}) {
  const g = group(parent, at); g.scale.setScalar(scale); const all = group(g);
  piece(all, roundBox(1.9, 0.62, 1.5, 0.28, 4), HUE.punch, [0, 0.34, 0], { line: 0.055 });
  piece(all, roundBox(1.25, 0.5, 0.8, 0.22, 4), HUE.punch, [0, 0.78, -0.25], { line: 0.05 });
  const dial = group(all, [0, 0.67, 0.34], [0, 0, 0]); dial.rotation.x = 0.32;
  piece(dial, disc(0.46, 0.1, 0.04, 32), '#fffdf9', [0, 0, 0], { line: 0.04 });
  const holes = swarm(dial, new THREE.CylinderGeometry(0.06, 0.06, 0.03, 12), 9, { line: 0, shadow: false, color: INK });
  for (let i = 0; i < 9; i += 1) { const a = -0.5 + i * 0.58; holes.put(i, Math.cos(a) * 0.31, 0.06, -Math.sin(a) * 0.31); }
  const handset = group(all, [0, 1.16, -0.25]);
  piece(handset, pill(0.15, 1.35, 8, 16), HUE.punch, [0, 0.1, 0], { line: 0.05, rot: [0, 0, Math.PI / 2] });
  for (const x of [-0.78, 0.78]) piece(handset, disc(0.28, 0.26, 0.1, 24), HUE.punch, [x, -0.03, 0], { line: 0.05 });
  let ringing = 0; let t = 0;
  g.ring = () => { ringing = 0.34; };
  g.tick = (dt) => { t += dt; ringing = Math.max(0, ringing - dt); const k = ringing > 0 ? 1 : 0; handset.position.y = 1.16 + k * Math.abs(Math.sin(t * 34)) * 0.12; handset.rotation.z = k * Math.sin(t * 46) * 0.06; };
  return g;
}

/** An open box with low walls and a sign on its front. */
export function crate(parent, w, d, color, at, high = 0.3) {
  const g = group(parent, at); const t = 0.12;
  piece(g, roundBox(w + t * 2, 0.14, d + t * 2, 0.06, 2), color, [0, 0.07, 0], { line: 0.045 });
  piece(g, roundBox(w + t * 2, high, t, 0.05, 2), color, [0, high / 2, d / 2 + t / 2], { line: 0.045 });
  piece(g, roundBox(w + t * 2, high, t, 0.05, 2), color, [0, high / 2, -d / 2 - t / 2], { line: 0.045, shadow: false });
  for (const x of [-1, 1]) piece(g, roundBox(t, high, d, 0.05, 2), color, [x * (w / 2 + t / 2), high / 2, 0], { line: 0.045, shadow: false });
  return g;
}

/** Build a board, and build it again when a phone is turned and the other layout fits better. */
export function staged(make) {
  let small = narrow(); let S = make(small);
  addEventListener('resize', () => {
    if (narrow() === small) return;
    small = narrow(); S.canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext(); S.box.remove(); S = make(small);
  });
}

/** Move a number towards a goal, quickly at first. */
export const ease = (from, to, dt, rate = 9) => from + (to - from) * Math.min(1, dt * rate);
export const out3 = (k) => 1 - (1 - k) ** 3;
export const pop = (k) => { const c = 1.7; return 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2; };
export { THREE, piece, group, roundBox, ball, pill, ring, disc, toon, flat, HUE, INK };
