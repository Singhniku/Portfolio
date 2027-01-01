/* Toys for the 3D boards of these pages, made from the kit's primitives. */

import * as THREE from 'three';
import { HUE, INK, piece, group, roundBox, ball, pill, disc, ring, flat, sheet, font } from '../kit/toy.js';
import { STILL } from '../kit/dom.js';

export const G = window.gsap;
export const SHIRT = '#8fb3c9';
export const HAIR = '#7a543c';
export const WOOD = '#d9b38c';

/** Move something. Straight to the end for people who ask for less motion. */
export function go(target, to, tl = null, at = undefined) {
  if (STILL || !G) { const { duration, delay, ease, onUpdate, onComplete, ...v } = to; Object.assign(target, v); onUpdate?.(); onComplete?.(); return null; }
  return tl ? tl.to(target, { ease: 'power2.inOut', ...to }, at) : G.to(target, { ease: 'power2.inOut', overwrite: 'auto', ...to });
}

/** The person: you. A round wooden doll in a blue jumper. */
export function person(parent, at = [0, 0, 0], { scale = 1 } = {}) {
  const g = group(parent, at); g.scale.setScalar(scale);
  const all = group(g);
  piece(all, new THREE.LatheGeometry([[0.001, 0], [0.5, 0], [0.56, 0.08], [0.55, 0.5], [0.44, 0.95], [0.26, 1.16], [0.001, 1.2]].map(([x, y]) => new THREE.Vector2(x, y)), 40), SHIRT, [0, 0, 0], { line: 0.05 });
  const head = group(all, [0, 1.55, 0]);
  piece(head, ball(0.5), HUE.skin, [0, 0, 0], { line: 0.05 });
  piece(head, new THREE.SphereGeometry(0.535, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.43), HAIR, [0, 0.02, -0.03], { rot: [-0.42, 0, 0], line: 0.045 });
  piece(head, ball(0.2, 20, 14), HAIR, [0, 0.52, -0.22], { line: 0.045 });
  const eyes = [-0.17, 0.17].map((x) => { const e = new THREE.Mesh(ball(0.055, 14, 10), flat(INK)); e.scale.z = 0.5; e.position.set(x, 0, 0.475); head.add(e); return e; });
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.02, 8, 18, Math.PI * 0.8), flat(INK)); smile.rotation.z = Math.PI * 1.1; smile.position.set(0, -0.12, 0.47); head.add(smile);
  for (const x of [-0.3, 0.3]) { const c = new THREE.Mesh(ball(0.07, 12, 8), flat('#eea79c')); c.scale.set(1.1, 0.7, 0.25); c.position.set(x, -0.12, 0.4); head.add(c); }
  const hands = [-1, 1].map((s) => piece(all, ball(0.16, 18, 14), HUE.skin, [s * 0.68, 0.72, 0.2], { line: 0.045 }));
  const rest = hands.map((h) => h.position.clone()); let t = Math.random() * 5; let blink = 2;
  g.parts = { all, head, hands };
  g.reach = (i, x, y, z) => { hands[i].goal = x == null ? rest[i] : new THREE.Vector3(x, y, z); };
  g.tick = (dt) => {
    t += dt; blink -= dt; if (blink < -0.13) blink = 2.4 + Math.random() * 3;
    for (const e of eyes) e.scale.y = blink < 0 ? 0.15 : 1;
    head.rotation.z = Math.sin(t * 1.3) * 0.03; head.position.y = 1.55 + Math.sin(t * 2) * 0.012;
    hands.forEach((h, i) => h.position.lerp(h.goal || rest[i], dt ? Math.min(1, dt * 10) : 1));
  };
  return g;
}

/** The big button, with five pegs round it: one for each minute it waits. */
export function bigButton(parent, at = [0, 0, 0]) {
  const g = group(parent, at);
  piece(g, disc(1.02, 0.5, 0.16, 56), HUE.white, [0, 0.25, 0], { line: 0.055 });
  piece(g, disc(0.7, 0.2, 0.08, 48), HUE.grey, [0, 0.55, 0], { line: 0.045 });
  const cap = group(g, [0, 0.66, 0]);
  const top = piece(cap, new THREE.SphereGeometry(0.6, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), HUE.grey, [0, 0, 0], { line: 0.05, own: true }); top.scale.y = 0.72;
  const pegs = Array.from({ length: 5 }, (_, i) => { const a = Math.PI * (1.02 + i * 0.24) + Math.PI; const p = piece(g, pill(0.085, 0.16, 6, 14), HUE.mango, [Math.cos(a) * 0.87, 0.62, -Math.sin(a) * 0.87], { line: 0.035 }); p.up = 0.62; return p; });
  g.cap = cap;
  /** grey and low, or raised and ready */
  g.ready = (on) => { go(cap.position, { y: on ? 0.72 : 0.44, duration: 0.45, ease: on ? 'back.out(2.4)' : 'power2.out' }); top.material.color.set(on ? HUE.punch : HUE.grey); };
  g.push = () => { if (STILL || !G) return; G.timeline().to(cap.position, { y: 0.4, duration: 0.1, ease: 'power2.in' }).to(cap.position, { y: 0.44, duration: 0.25 }); };
  /** left is 5 down to 0, and may be a fraction: the peg of the running minute sinks slowly */
  g.minutes = (left) => pegs.forEach((p, i) => { const k = Math.max(0, Math.min(1, left - i)); p.position.y = 0.62 - (1 - k) * 0.34; p.visible = k > 0.02; });
  g.minutes(5); g.ready(false); cap.position.y = 0.44;
  return g;
}

/** A waste-paper bin with a lid on a hinge. */
export function bin(parent, at = [0, 0, 0]) {
  const g = group(parent, at);
  const wall = new THREE.LatheGeometry([[0.001, 0], [0.42, 0], [0.47, 0.05], [0.56, 0.98], [0.5, 0.98], [0.42, 0.1], [0.001, 0.1]].map(([x, y]) => new THREE.Vector2(x, y)), 40);
  piece(g, wall, HUE.slate, [0, 0, 0], { line: 0.045 });
  for (const y of [0.3, 0.66]) piece(g, ring(0.5 + (y - 0.3) * 0.1, 0.022), HUE.grey, [0, y, 0], { rot: [Math.PI / 2, 0, 0], line: 0 });
  const lid = group(g, [0, 1.0, -0.55]);
  piece(lid, disc(0.62, 0.12, 0.05, 44), HUE.grey, [0, 0.04, 0.55], { line: 0.045 });
  piece(lid, ball(0.09, 14, 10), HUE.slate, [0, 0.17, 0.55], { line: 0.035 });
  g.open = (on) => go(lid.rotation, { x: on ? -1.15 : 0, duration: on ? 0.3 : 0.45, ease: on ? 'back.out(1.6)' : 'bounce.out' });
  return g;
}

/** A paper plane. */
export function plane(parent) {
  const g = group(parent); const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([0.95, 0, 0, -0.72, 0.12, -0.66, -0.72, 0, 0, 0.95, 0, 0, -0.72, 0, 0, -0.72, 0.12, 0.66, 0.95, 0, 0, -0.72, 0, 0, -0.72, -0.44, 0], 3)); geo.computeVertexNormals();
  g.add(new THREE.Mesh(geo, flat('#ffffff', { side: THREE.DoubleSide })), new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: INK })));
  g.visible = false; return g;
}

/** Grey lines that stand for writing. */
export const scribble = (ctx, x, y, w, n, { gap = 24, h = 10, color = '#e6d9c7', last = 0.6 } = {}) => {
  ctx.fillStyle = color;
  for (let i = 0; i < n; i += 1) { ctx.beginPath(); ctx.roundRect(x, y + i * gap - h / 2, i === n - 1 ? w * last : w * (1 - (i % 2) * 0.12), h, h / 2); ctx.fill(); }
};
/** A little portrait for the corner of a résumé. */
export const face = (ctx, x, y, r) => {
  ctx.fillStyle = HUE.sky; ctx.beginPath(); ctx.roundRect(x - r, y - r, r * 2, r * 2, r * 0.35); ctx.fill();
  ctx.fillStyle = SHIRT; ctx.beginPath(); ctx.ellipse(x, y + r, r * 0.72, r * 0.5, 0, Math.PI, 0); ctx.fill();
  ctx.fillStyle = HUE.skin; ctx.beginPath(); ctx.arc(x, y - r * 0.05, r * 0.5, 0, 7); ctx.fill();
  ctx.fillStyle = HAIR; ctx.beginPath(); ctx.arc(x, y - r * 0.16, r * 0.52, Math.PI, 0); ctx.fill();
};
export const words = (ctx, text, x, y, size, { align = 'left', color = INK, weight = 600 } = {}) => { ctx.fillStyle = color; ctx.font = font(size, { weight }); ctx.textAlign = align; ctx.fillText(text, x, y); };

export { HUE, INK, piece, group, roundBox, ball, pill, disc, ring, flat, sheet, font, THREE };
