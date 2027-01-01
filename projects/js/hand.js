/* A cartoon right hand that can hold the letters of the American manual alphabet.

   Seen the way the person you are signing to sees it: palm towards them, thumb on
   their right. Fingers are three joints each (degrees of curl); the thumb is easier
   to pose by saying where its middle joint and tip should be.

   It is a drawing, not a signer. Shapes were checked letter by letter, but the
   people to learn from are Deaf teachers. */

import * as THREE from 'three';
import { HUE, INK, group, piece, pill, ball, roundBox, toon, inkMat } from '../kit/toy.js';

const R = Math.PI / 180;
const ROOT = [[0.43, 0.5], [0.14, 0.55], [-0.15, 0.51], [-0.43, 0.42]];
const LEN = [[0.56, 0.38, 0.28], [0.62, 0.42, 0.3], [0.57, 0.39, 0.29], [0.44, 0.3, 0.25]];
const RAD = [0.152, 0.158, 0.152, 0.136];

const UP = [0, 0, 0]; const FIST = [86, 100, 58]; const DRAPE = [78, 72, 24]; const CLAW = [38, 112, 58];
const ARC = [34, 40, 34]; const RINGED = [48, 58, 40]; const HOOK = [8, 100, 52];
const T = {                                                       // thumb: [middle joint, tip]
  side: [[0.74, -0.06, 0.3], [0.75, 0.42, 0.38]],
  front: [[0.62, -0.04, 0.62], [0.02, 0.16, 0.86]],
  palm: [[0.52, -0.16, 0.42], [-0.08, 0.02, 0.44]],
  out: [[0.86, -0.18, 0.12], [1.34, 0.0, 0.12]],
  claw: [[0.58, -0.1, 0.5], [-0.12, 0.1, 0.58]],
  arc: [[0.66, -0.22, 0.62], [0.42, -0.02, 1.08]],
  ring: [[0.62, -0.06, 0.66], [0.3, 0.42, 1.0]],
  pinch: [[0.68, -0.02, 0.56], [0.46, 0.4, 0.92]],
  T: [[0.5, 0.06, 0.26], [0.285, 0.86, 0.46]],
  N: [[0.56, -0.12, 0.5], [-0.0, -0.14, 0.72]],
  M: [[0.52, -0.16, 0.48], [-0.3, -0.16, 0.7]],
  K: [[0.6, 0.12, 0.42], [0.29, 0.74, 0.42]],
  D: [[0.6, -0.06, 0.66], [0.16, 0.34, 0.98]],
  W: [[0.54, -0.1, 0.52], [-0.28, 0.2, 0.78]],
  G: [[0.82, 0.12, 0.32], [0.78, 0.66, 0.4]],
};
const BACK_RIGHT = [0, 180, -90];                                  // back of the hand, fingers to their right
const DOWN = [0, 180, -160];
/* letter: [index, middle, ring, little, thumb, { turn, fan, move }] */
const L = {
  A: [FIST, FIST, FIST, FIST, 'side'],
  B: [UP, UP, UP, UP, 'palm'],
  C: [ARC, ARC, ARC, ARC, 'arc', { turn: [0, 58, 0] }],
  D: [UP, RINGED, RINGED, RINGED, 'D', { turn: [0, 24, 0] }],
  E: [CLAW, CLAW, CLAW, CLAW, 'claw'],
  F: [[50, 76, 40], UP, UP, UP, 'pinch', { fan: [0, 3, -5, -13] }],
  G: [UP, FIST, FIST, FIST, 'G', { turn: BACK_RIGHT }],
  H: [UP, UP, FIST, FIST, 'front', { turn: BACK_RIGHT }],
  I: [FIST, FIST, FIST, UP, 'front'],
  J: [FIST, FIST, FIST, UP, 'front', { move: 'J' }],
  K: [UP, [46, 6, 4], FIST, FIST, 'K', { fan: [7, 0, 0, 0] }],
  L: [UP, FIST, FIST, FIST, 'out'],
  M: [DRAPE, DRAPE, DRAPE, FIST, 'M'],
  N: [DRAPE, DRAPE, FIST, FIST, 'N'],
  O: [RINGED, RINGED, RINGED, RINGED, 'ring', { turn: [0, 52, 0] }],
  P: [UP, [58, 4, 4], FIST, FIST, 'K', { turn: [0, 180, -96], tip: -48, fan: [7, 0, 0, 0] }],
  Q: [UP, FIST, FIST, FIST, 'G', { turn: DOWN }],
  R: [UP, [4, 0, 0], FIST, FIST, 'front', { fan: [-15, 13, 0, 0], cross: true }],
  S: [FIST, FIST, FIST, FIST, 'front'],
  T: [FIST, FIST, FIST, FIST, 'T'],
  U: [UP, UP, FIST, FIST, 'front', { fan: [1, 1, 0, 0] }],
  V: [UP, UP, FIST, FIST, 'front', { fan: [13, -10, 0, 0] }],
  W: [UP, UP, UP, [70, 92, 50], 'W', { fan: [14, 0, -14, 0] }],
  X: [HOOK, FIST, FIST, FIST, 'front', { turn: [0, 50, 0] }],
  Y: [FIST, FIST, FIST, UP, 'out', { fan: [0, 0, 0, -20] }],
  Z: [UP, FIST, FIST, FIST, 'front', { move: 'Z' }],
};
/* Numbers, palm out, the way a phone number is spelled. */
const TUCK = [62, 84, 46];
Object.assign(T, { pinky: [[0.5, -0.1, 0.54], [-0.3, 0.16, 0.78]], third: [[0.56, -0.08, 0.58], [-0.06, 0.2, 0.9]], second: [[0.62, -0.04, 0.62], [0.18, 0.26, 0.98]] });
const N = {
  0: L.O, 1: [UP, FIST, FIST, FIST, 'front'], 2: L.V, 3: [UP, UP, FIST, FIST, 'out', { fan: [10, -7, 0, 0] }], 4: [UP, UP, UP, UP, 'palm', { fan: [13, 4, -5, -15] }], 5: [UP, UP, UP, UP, 'out', { fan: [13, 4, -5, -15] }],
  6: [UP, UP, UP, TUCK, 'pinky', { fan: [13, 1, -11, 0] }], 7: [UP, UP, TUCK, UP, 'third', { fan: [10, 2, 0, -13] }], 8: [UP, TUCK, UP, UP, 'second', { fan: [8, 0, -6, -15] }], 9: L.F,
};
/* Not letters: pointing to somebody at the side (he, she, it), and an open hand turned to them (his, her). */
const G = { point: [UP, FIST, FIST, FIST, 'front', { turn: BACK_RIGHT, move: 'point' }], open: [UP, UP, UP, UP, 'side', { turn: [0, 52, 0], move: 'open' }] };
const REST = [[8, 14, 8], [6, 12, 8], [8, 14, 8], [12, 16, 10], 'out', { fan: [9, 2, -6, -15] }];
const ILY = [UP, FIST, FIST, UP, 'out', { fan: [4, 0, 0, -10] }];
export const LETTERS = Object.keys(L);
export const DIGITS = Object.keys(N);

export function makeHand(parent, at = [0, 0, 0], { scale = 1, skin = HUE.skin, sleeve = '#8dbdb3' } = {}) {
  const g = group(parent, at); g.scale.setScalar(scale);
  const wrist = group(g);
  const palm = roundBox(1.2, 1.22, 0.46, 0.21, 6);
  piece(wrist, palm, skin, [0, -0.04, 0], { line: 0.045 });
  piece(wrist, pill(0.36, 0.5, 10, 24), skin, [0.02, -0.85, 0], { line: 0.045 });
  piece(wrist, roundBox(1.12, 0.62, 0.9, 0.24, 6), sleeve, [0.02, -1.36, 0], { line: 0.05 });

  const fingers = ROOT.map(([x, y], i) => {
    const base = group(wrist, [x, y, 0.02]);
    const joints = []; let p = base;
    LEN[i].forEach((len, k) => {
      const j = group(p, k ? [0, LEN[i][k - 1], 0] : [0, 0, 0]);
      const r = RAD[i] * (1 - k * 0.045);
      piece(j, pill(r, len, 8, 18), skin, [0, len / 2, 0], { line: 0.04 });
      joints.push(j); p = j;
    });
    return { base, joints };
  });
  const base = new THREE.Vector3(0.46, -0.42, 0.1);
  const thumb = { mid: new THREE.Vector3(), tip: new THREE.Vector3(), segs: [0.175, 0.155].map((r) => { const m = piece(wrist, pill(r, 1, 8, 18), skin, [0, 0, 0], { line: 0.04 }); m.r = r; return m; }) };

  const now = { a: [], fan: [0, 0, 0, 0], q: new THREE.Quaternion(), z: [0, 0], mid: new THREE.Vector3(...T.out[0]), tip: new THREE.Vector3(...T.out[1]) };
  let want = null; let move = null; let mt = 0;
  const v = new THREE.Vector3(); const up = new THREE.Vector3(0, 1, 0); const e = new THREE.Euler(); const q = new THREE.Quaternion(); const qx = new THREE.Quaternion(); const ax = new THREE.Vector3(1, 0, 0);
  const read = (d) => ({ a: d.slice(0, 4), fan: d[5]?.fan || [0, 0, 0, 0], cross: !!d[5]?.cross, turn: d[5]?.turn || [0, 0, 0], tip: d[5]?.tip || 0, move: d[5]?.move || null, th: T[d[4]] });
  const facing = (w) => { q.setFromEuler(e.set(...w.turn.map((d) => d * R), 'ZYX')); return w.tip ? q.premultiply(qx.setFromAxisAngle(ax, w.tip * R)) : q; };
  const seg = (m, a, b) => {
    v.subVectors(b, a); const len = Math.max(0.02, v.length());
    m.position.copy(a).addScaledVector(v, 0.5); m.quaternion.setFromUnitVectors(up, v.normalize());
    if (Math.abs(len - (m.len || 0)) > 0.012) { m.len = len; const geo = pill(m.r, len, 8, 18); m.geometry.dispose(); m.geometry = geo; m.children[0].geometry = geo; }
  };
  function apply() {
    fingers.forEach((f, i) => { f.base.rotation.z = -now.fan[i] * R; f.base.position.z = 0.02 + (i < 2 ? now.z[i] : 0); f.joints.forEach((j, k) => { j.rotation.x = now.a[i][k] * R; }); });
    seg(thumb.segs[0], base, now.mid); seg(thumb.segs[1], now.mid, now.tip);
    wrist.quaternion.copy(now.q);
  }
  g.pose = (name, snap = false) => {
    want = read(name === 'rest' ? REST : name === 'ily' ? ILY : L[name] || N[name] || G[name] || REST); move = want.move; mt = 0;
    if (snap || !now.a.length) {
      now.a = want.a.map((x) => [...x]); now.fan = [...want.fan]; now.z = want.cross ? [0.14, -0.1] : [0, 0];
      now.mid.set(...want.th[0]); now.tip.set(...want.th[1]); now.q.copy(facing(want)); apply();
    }
  };
  /* J and Z are drawn in the air as if on a board in front of the signer, so you see them mirrored. */
  const path = { J: [[0, 0.1], [0, -0.5], [0.25, -0.8], [0.6, -0.5]], Z: [[0.5, 0.35], [-0.5, 0.35], [0.5, -0.4], [-0.5, -0.4]], point: [[-0.3, 0], [0.12, 0], [-0.04, 0], [0.12, 0]], open: [[-0.35, 0], [0.25, 0.05], [0, 0], [0.25, 0.05]] };
  g.tick = (dt, speed = 11) => {
    if (!want) return;
    const k = Math.min(1, dt * speed);
    want.a.forEach((x, i) => x.forEach((d, j) => { now.a[i][j] += (d - now.a[i][j]) * k; }));
    want.fan.forEach((d, i) => { now.fan[i] += (d - now.fan[i]) * k; });
    [want.cross ? 0.14 : 0, want.cross ? -0.1 : 0].forEach((d, i) => { now.z[i] += (d - now.z[i]) * k; });
    now.mid.lerp(v.set(...want.th[0]), k); now.tip.lerp(v.set(...want.th[1]), k);
    now.q.slerp(facing(want), k);
    let x = 0; let y = 0;
    if (move && path[move]) {
      mt += dt; const u = Math.max(0, Math.min(2.999, (mt - 0.25) * 4.2)); const i = Math.floor(u); const [a, b] = [path[move][i], path[move][i + 1]];
      x = a[0] + (b[0] - a[0]) * (u - i); y = a[1] + (b[1] - a[1]) * (u - i);
    }
    wrist.position.x += (x - wrist.position.x) * Math.min(1, dt * 16); wrist.position.y += (y - wrist.position.y) * Math.min(1, dt * 16);
    apply();
  };
  g.pose('rest', true);
  g.wrist = wrist;
  return g;
}
