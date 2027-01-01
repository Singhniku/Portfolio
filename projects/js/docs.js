/* The parts every documentation page shares. Each takes plain data, so a page only has to
   describe its own project:

     building   the architecture: one terrace per layer, a block per part, pipes between them
     flowBoard  the flow: a chart on a table that a token walks over, choosing at each question
     stands     the objective: one stand per goal
     tubes      the results: glass tubes that fill to each number
     ending     the conclusion: what it gives, what I learned, what comes next             */

import * as THREE from 'three';
import { go, later, still } from './world.js';
import { HUE, INK, piece, group, sheet, board, roundBox, ball, pill, disc, ring, flat, font, tick, cross, island, word, glass } from './kit.js';
import { label, icons as base } from './guide.js';

const DIM = '#ece3d7';
const PIPE = '#e2d5c4';

/* ---------------- more small pictures ---------------- */

export const icons = {
  ...base,
  person: (g) => { piece(g, ball(0.17, 20, 14), HUE.skin, [0, 0.72, 0], { line: 0.03 }); piece(g, pill(0.19, 0.2), HUE.violet, [0, 0.33, 0], { line: 0.03 }); },
  cloud: (g) => { [[-0.22, 0.42, 0.21], [0.04, 0.52, 0.27], [0.27, 0.42, 0.19]].forEach(([x, y, r]) => piece(g, ball(r, 20, 14), '#ffffff', [x, y, 0], { line: 0.03 })); },
  globe: (g) => { piece(g, ball(0.33, 24, 16), HUE.sky, [0, 0.46, 0], { line: 0.035 }); piece(g, ring(0.345, 0.028, 40), '#ffffff', [0, 0.46, 0], { line: 0, rot: [Math.PI / 2, 0, 0] }); piece(g, ring(0.345, 0.028, 40), '#ffffff', [0, 0.46, 0], { line: 0, rot: [0, 0.6, 0] }); },
  lock: (g) => { piece(g, roundBox(0.56, 0.44, 0.3, 0.09, 3), HUE.mango, [0, 0.3, 0], { line: 0.035 }); piece(g, new THREE.TorusGeometry(0.17, 0.05, 8, 20, Math.PI), HUE.slate, [0, 0.52, 0], { line: 0.025 }); piece(g, ball(0.05), INK, [0, 0.3, 0.16], { line: 0 }); },
  mic: (g) => { piece(g, pill(0.13, 0.2), HUE.slate, [0, 0.64, 0], { line: 0.03 }); piece(g, new THREE.TorusGeometry(0.2, 0.03, 8, 20, Math.PI), INK, [0, 0.58, 0], { rot: [0, 0, Math.PI], line: 0 }); piece(g, pill(0.03, 0.22), INK, [0, 0.27, 0], { line: 0 }); piece(g, disc(0.17, 0.05, 0.02, 24), HUE.grey, [0, 0.07, 0], { line: 0.025 }); },
  hand: (g) => { const h = group(g, [0, 0.36, 0]); piece(h, roundBox(0.42, 0.4, 0.16, 0.08, 3), HUE.skin, [0, 0, 0], { line: 0.03 }); [-0.15, -0.05, 0.05, 0.15].forEach((x, i) => piece(h, pill(0.045, 0.16 + (i % 2) * 0.05), HUE.skin, [x, 0.33, 0], { line: 0.025 })); piece(h, pill(0.045, 0.14), HUE.skin, [-0.27, 0.06, 0], { rot: [0, 0, 0.9], line: 0.025 }); },
  memory: (g) => { piece(g, roundBox(0.72, 0.2, 0.5, 0.05, 2), HUE.mint, [0, 0.16, 0], { line: 0.03 }); for (let i = 0; i < 5; i += 1) piece(g, roundBox(0.06, 0.12, 0.06, 0.02, 1), HUE.mango, [-0.28 + i * 0.14, 0.04, 0.27], { line: 0.012 }); piece(g, roundBox(0.3, 0.1, 0.26, 0.03, 2), INK, [0, 0.3, 0], { line: 0 }); },
  gear: (g) => { const a = group(g, [0, 0.44, 0], [Math.PI / 2, 0, 0]); piece(a, disc(0.27, 0.14, 0.04, 28), HUE.grey, [0, 0, 0], { line: 0.03 }); for (let i = 0; i < 8; i += 1) { const t = (i / 8) * Math.PI * 2; piece(a, roundBox(0.11, 0.14, 0.11, 0.03, 1), HUE.grey, [Math.cos(t) * 0.31, 0, Math.sin(t) * 0.31], { rot: [0, -t, 0], line: 0.02 }); } piece(a, disc(0.08, 0.16, 0.02, 16), INK, [0, 0, 0], { line: 0 }); },
  browser: (g) => { const s = sheet(g, 0.94, 0.7, (c, w, h) => { c.fillStyle = '#efe3d4'; c.fillRect(0, 0, w, 15); [HUE.punch, HUE.mango, HUE.mint].forEach((col, i) => { c.fillStyle = col; c.beginPath(); c.arc(10 + i * 11, 7.5, 3.4, 0, 7); c.fill(); }); c.fillStyle = '#d9c6b0'; for (let i = 0; i < 3; i += 1) { c.beginPath(); c.roundRect(10, 24 + i * 12, w * (i === 1 ? 0.5 : 0.72), 6, 3); c.fill(); } }, [0, 0.46, 0], { line: 0.035 }); s.rotation.x = -0.1; },
  plug: (g) => { piece(g, roundBox(0.46, 0.42, 0.42, 0.1, 3), HUE.mint, [0, 0.3, 0], { line: 0.03 }); [-0.1, 0.1].forEach((x) => piece(g, roundBox(0.06, 0.2, 0.06, 0.02, 1), HUE.grey, [x, 0.6, 0], { line: 0.015 })); },
  heart: (g) => { const s = new THREE.Shape(); s.moveTo(0, -0.28); s.bezierCurveTo(-0.5, 0.02, -0.26, 0.38, 0, 0.16); s.bezierCurveTo(0.26, 0.38, 0.5, 0.02, 0, -0.28); const geo = new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 3 }); geo.center(); piece(g, geo, HUE.punch, [0, 0.46, 0], { line: 0.03 }); },
  clock: (g) => { const a = group(g, [0, 0.46, 0], [Math.PI / 2, 0, 0]); piece(a, disc(0.33, 0.12, 0.04, 32), '#ffffff', [0, 0, 0], { line: 0.03 }); piece(a, roundBox(0.04, 0.03, 0.2, 0.01, 1), INK, [0, -0.08, -0.08], { line: 0 }); piece(a, roundBox(0.15, 0.03, 0.04, 0.01, 1), INK, [0.06, -0.08, 0], { line: 0 }); },
};

/* ---------------- the architecture: a building of terraces ---------------- */

/**
 * spec = {
 *   floors: [{ name, color, depth, nodes: [{ id, name, role, file, icon, at: [x, z], color }] }],   front to back
 *   links:  [{ from, to, kind, note }],          kind picks a colour from spec.kinds
 *   kinds:  { data: { color, name }, ... },
 *   views:  { key: { links(l, i) => bool, nodes: [ids] | null, path: [ids], notes: bool, keep: [ids], say } }
 * }
 * The card holds the buttons (data-view="key"); `say` is the line under them.
 */
export function building(place, spec, { width = 12.4, rise = 0.95, gap = 0.5, say } = {}) {
  const rig = group(place);
  const nodes = new Map();
  let z = 0;
  const floors = spec.floors.map((f, i) => {
    const depth = f.depth || 2.8; const top = i * rise;
    const zc = z - depth / 2; z -= depth + gap;
    const g = group(rig, [0, top, zc]);
    const h = top + 0.42;
    const slab = piece(g, roundBox(width, h, depth, 0.16, 4), f.color, [0, -h / 2, 0], { line: 0.055 }); slab.castShadow = false;
    const tag = word(g, f.name, 0.46, [-width / 2 - 0.25, 0.35, 0], { face: true, align: 'right', edge: '#fffaf2' });
    void tag;
    f.nodes.forEach((n) => {
      const ng = group(g, [n.at[0], 0, n.at[1]]);
      const body = piece(ng, roundBox(2.15, 0.5, 1.2, 0.17, 4), n.color || '#ffffff', [0, 0.25, 0], { line: 0.045, own: true });
      const toy = group(ng, [0, 0.5, -0.28]); (icons[n.icon] || icons.gear)(toy); toy.scale.setScalar(0.85);
      label(ng, n.name, 2.0, 0.44, [0, 0.25, 0.612], { size: 27 });
      const lock = group(ng, [0.86, 0.78, 0.22]); icons.lock(lock); lock.scale.setScalar(0.62); lock.visible = false;
      const home = (n.color || '#ffffff');
      const node = { ...n, g: ng, body, toy, lock, home, floor: i };
      ng.updateWorldMatrix(true, false);
      nodes.set(n.id, node);
      place.pick(ng, () => `${n.name}\n${n.role}${n.file ? `\n${n.file}` : ''}`, () => focus(n.id));
    });
    return { ...f, g, top, zc };
  });
  // posts at the back corners, so the stack reads as one building
  const centre = new THREE.Vector3(0, 0, z / 2);
  rig.position.z = -centre.z;

  const at = (id, dy = 0.55) => { const n = nodes.get(id); const p = new THREE.Vector3(); p.copy(n.g.position).add(floors[n.floor].g.position); p.y += dy; return p; };
  const links = spec.links.map((l, i) => {
    const a = at(l.from); const b = at(l.to);
    const mid = a.clone().lerp(b, 0.5); mid.y = Math.max(a.y, b.y) + 0.45 + a.distanceTo(b) * 0.07;
    const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
    const kind = spec.kinds[l.kind] || { color: HUE.mango };
    const mat = new THREE.MeshToonMaterial({ color: kind.color });
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, 0.038, 8), mat); tube.raycast = () => {}; rig.add(tube);
    const dots = [0, 1].map(() => { const d = piece(rig, ball(0.085, 14, 10), kind.color, [0, 0, 0], { line: 0.022, shadow: false, own: true }); d.raycast = () => {}; return d; });
    const len = curve.getLength();
    let chip = null;
    if (l.note) {
      chip = word(rig, l.note, 0.28, [0, 0, 0], { face: true, color: INK, edge: '#fffaf2' });
      chip.position.copy(curve.getPoint(0.5)).add(new THREE.Vector3(0, 0.3, 0)); chip.visible = false;
    }
    return { ...l, i, curve, tube, mat, dots, len, chip, kind, on: true, phase: Math.random() };
  });

  /* ---- views ---- */
  let view = null; let walk = null; let seen = null;
  const lit = (n, on) => { n.body.material.color.set(on ? n.home : DIM); n.toy.visible = true; };
  function show(key) {
    const v = typeof key === 'string' ? spec.views[key] : key; view = v; walk = null;
    const keepNodes = v.nodes ? new Set(v.nodes) : null;
    for (const n of nodes.values()) { lit(n, !keepNodes || keepNodes.has(n.id)); n.lock.visible = !!v.locks?.includes(n.id); }
    for (const l of links) {
      l.on = v.links ? v.links(l) : true;
      l.mat.color.set(l.on ? l.kind.color : PIPE);
      for (const d of l.dots) d.visible = l.on && !v.path;
      if (l.chip) l.chip.visible = !!(v.notes && l.on);
    }
    if (v.path) startWalk(v.path);
    if (say) say.textContent = v.say || '';
  }
  function focus(id) {
    const n = nodes.get(id);
    const touch = (l) => l.from === id || l.to === id;
    show({ links: touch, nodes: [id, ...spec.links.filter(touch).flatMap((l) => [l.from, l.to])], say: `${n.name}: ${n.role}` });
    go(n.g.position, { y: 0.35, duration: 0.16, yoyo: true, repeat: 1, ease: 'power2.out' });
    seen?.(id);
  }

  /* ---- a parcel walks the main path, block by block ---- */
  const parcel = group(rig); sheet(parcel, 0.5, 0.64, (c, w, h) => { c.fillStyle = '#d9c6b0'; for (let i = 0; i < 4; i += 1) { c.beginPath(); c.roundRect(w * 0.14, h * (0.2 + i * 0.17), w * (i % 2 ? 0.48 : 0.7), h * 0.08, 3); c.fill(); } }, [0, 0.36, 0], { line: 0.03 }); parcel.visible = false;
  function startWalk(path) {
    const legs = [];
    for (let k = 0; k < path.length - 1; k += 1) {
      const l = links.find((x) => (x.from === path[k] && x.to === path[k + 1]));
      const back = l ? null : links.find((x) => x.from === path[k + 1] && x.to === path[k]);
      legs.push({ l: l || back, flip: !l, to: path[k + 1] });
    }
    walk = { legs, k: 0, u: 0, rest: 0.6 };
    for (const n of nodes.values()) lit(n, path.includes(n.id));
    for (const l of links) { l.on = legs.some((x) => x.l === l); l.mat.color.set(PIPE); for (const d of l.dots) d.visible = false; }
    parcel.visible = true; parcel.position.copy(at(path[0], 0.45));
    if (still) { for (const x of legs) x.l?.mat.color.set(x.l.kind.color); parcel.position.copy(at(path.at(-1), 0.45)); walk = null; }
  }

  return {
    rig, nodes, links, show, focus, onSeen: (fn) => { seen = fn; },
    tick(dt, time, on) {
      for (const n of nodes.values()) n.toy.rotation.y = Math.sin(time * 0.8 + n.at[0]) * 0.25;
      if (!on || still) return;
      if (walk) {
        const leg = walk.legs[walk.k];
        if (!leg || !leg.l) { walk = null; return; }
        if (walk.rest > 0) { walk.rest -= dt; return; }
        walk.u += dt / Math.max(0.7, leg.l.len / 4.2);
        const u = Math.min(1, walk.u);
        parcel.position.copy(leg.l.curve.getPoint(leg.flip ? 1 - u : u)); parcel.position.y -= 0.1;
        parcel.rotation.y = time * 1.4;
        if (u >= 1) {
          leg.l.mat.color.set(leg.l.kind.color);
          const n = nodes.get(leg.to); go(n.g.position, { y: 0.3, duration: 0.15, yoyo: true, repeat: 1, ease: 'power2.out' });
          walk.k += 1; walk.u = 0; walk.rest = 0.45;
          if (walk.k >= walk.legs.length) { const again = view; later(2.2, () => { if (view === again && view?.path) startWalk(view.path); }); walk = null; }
        }
        return;
      }
      for (const l of links) {
        if (!l.on) continue;
        l.dots.forEach((d, k) => { const u = (time * (1.6 / Math.max(2, l.len)) + l.phase + k / 2) % 1; d.position.copy(l.curve.getPoint(u)); });
      }
    },
  };
}

/* ---------------- the flow: a chart a token walks over ---------------- */

const SHAPE = {
  start: { w: 2.5, d: 0.95, color: HUE.mango, r: 0.45 },
  step: { w: 2.5, d: 0.95, color: '#ffffff', r: 0.16 },
  ask: { w: 2.8, d: 1.3, color: HUE.sky },
  good: { w: 2.5, d: 0.95, color: HUE.mint, r: 0.45 },
  stop: { w: 2.5, d: 0.95, color: HUE.punch, r: 0.45 },
  you: { w: 2.5, d: 0.95, color: HUE.violet, r: 0.45 },
};

/**
 * spec = {
 *   nodes: { id: { kind, text, at: [x, z], tip, say } },
 *   edges: [{ from, to, when, via: [[x, z], ...] }],
 *   answer: (askId) => value              the card's current choice for that question
 * }
 */
export function flowBoard(stage, spec, { w = 11.6, d = 10.8, say, token = 'paper' } = {}) {
  const place = group(stage); place.pick = stage.pick;
  const top = piece(place, roundBox(w, 0.42, d, 0.24, 5), '#fffaf2', [0, -0.21, 0], { line: 0.07 }); top.castShadow = false;
  const under = piece(place, roundBox(w - 0.5, 0.6, d - 0.5, 0.24, 5), HUE.lilac, [0, -0.72, 0], { line: 0.07 }); under.castShadow = false;
  const Y = 0.02;
  const nodes = {};
  for (const [id, n] of Object.entries(spec.nodes)) {
    const s = SHAPE[n.kind]; const g = group(place, [n.at[0], 0, n.at[1]]);
    let body;
    if (n.kind === 'ask') {
      const stretch = group(g, [0, 0.16, 0]); stretch.scale.set(s.w / 1.62, 1, s.d / 1.62);
      const dia = group(stretch, [0, 0, 0], [0, Math.PI / 4, 0]);
      body = piece(dia, roundBox(1.15, 0.3, 1.15, 0.12, 3), s.color, [0, 0, 0], { line: 0.04, own: true });
    } else body = piece(g, roundBox(s.w, 0.3, s.d, s.r, 4), s.color, [0, 0.16, 0], { line: 0.045, own: true });
    const words = label(g, n.text, n.kind === 'ask' ? s.w * 0.6 : s.w - 0.2, n.kind === 'ask' ? s.d * 0.62 : s.d - 0.12, [0, 0.325, 0], { size: 32, rot: [-Math.PI / 2, 0, 0], color: INK });
    nodes[id] = { ...n, id, g, body, words, home: s.color, s };
    place.pick(g, n.tip || n.text);
  }
  const out = (n, dir) => { const s = n.s; if (n.kind === 'ask') return 1 / (Math.abs(dir.x) / (s.w / 2) + Math.abs(dir.z) / (s.d / 2)); return Math.min(Math.abs(dir.x) > 1e-6 ? (s.w / 2) / Math.abs(dir.x) : 1e9, Math.abs(dir.z) > 1e-6 ? (s.d / 2) / Math.abs(dir.z) : 1e9); };
  const edges = spec.edges.map((e) => {
    const a = nodes[e.from]; const b = nodes[e.to];
    const pts = [[a.at[0], a.at[1]], ...(e.via || []), [b.at[0], b.at[1]]].map(([x, zz]) => new THREE.Vector3(x, Y + 0.05, zz));
    // trim both ends to the edges of their tiles
    const d0 = pts[1].clone().sub(pts[0]).setY(0).normalize(); pts[0].addScaledVector(d0, out(a, d0) + 0.04);
    const d1 = pts.at(-1).clone().sub(pts.at(-2)).setY(0).normalize(); pts[pts.length - 1].addScaledVector(d1, -(out(b, d1) + 0.3));
    // round the corners: two points either side of each bend
    const round = [pts[0]];
    for (let k = 1; k < pts.length - 1; k += 1) { const p = pts[k]; const r = Math.min(0.35, p.distanceTo(pts[k - 1]) / 2, p.distanceTo(pts[k + 1]) / 2); round.push(p.clone().addScaledVector(pts[k - 1].clone().sub(p).normalize(), r), p.clone().addScaledVector(pts[k + 1].clone().sub(p).normalize(), r)); }
    round.push(pts.at(-1));
    const curve = round.length > 2 ? new THREE.CatmullRomCurve3(round, false, 'centripetal', 0.2) : new THREE.LineCurve3(round[0], round[1]);
    const mat = new THREE.MeshToonMaterial({ color: PIPE });
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, Math.max(8, round.length * 14), 0.075, 8), mat); tube.scale.y = 0.55; tube.raycast = () => {}; place.add(tube);
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.36, 18), mat); head.raycast = () => {};
    head.position.copy(curve.getPoint(1)).addScaledVector(d1, 0.13); head.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d1); place.add(head);
    let tag = null;
    if (e.when) { tag = word(place, e.tag || [].concat(e.when)[0], 0.3, [0, 0, 0], { color: INK, edge: '#fffaf2' }); tag.rotation.x = -Math.PI / 2; tag.position.copy(curve.getPoint(Math.min(0.5, 0.75 / curve.getLength()))).add(new THREE.Vector3(0, 0.03, 0)); const side = new THREE.Vector3(-d0.z, 0, d0.x); tag.position.addScaledVector(side, 0.32); }
    return { ...e, curve, mat, len: curve.getLength(), tag };
  });

  const tok = group(place);
  const lift = group(tok, [0, 0, 0.62]);
  if (token === 'paper') sheet(lift, 0.36, 0.46, (c, W, H) => { c.fillStyle = '#d9c6b0'; for (let i = 0; i < 4; i += 1) { c.beginPath(); c.roundRect(W * 0.14, H * (0.2 + i * 0.17), W * (i % 2 ? 0.48 : 0.7), H * 0.08, 3); c.fill(); } }, [0, 0.62, 0], { line: 0.03, rot: [-0.7, 0, 0] });
  else piece(lift, ball(0.2, 22, 16), HUE.punch, [0, 0.5, 0], { line: 0.04 });
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.2, 24), new THREE.MeshBasicMaterial({ color: INK, transparent: true, opacity: 0.12, depthWrite: false })); shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.34; lift.add(shadow);

  const route = () => {
    const seq = []; let id = Object.keys(spec.nodes).find((k) => spec.nodes[k].kind === 'start'); let guard = 0;
    while (id && guard < 40) {
      guard += 1; seq.push({ node: nodes[id] });
      const outs = edges.filter((e) => e.from === id); if (!outs.length) break;
      const e = outs.length === 1 ? outs[0] : outs.find((x) => [].concat(x.when).includes(spec.answer(id))) || outs[0];
      seq.push({ edge: e }); id = e.to;
    }
    return seq;
  };
  let run = null;
  const paint = (seq, upto) => {
    for (const n of Object.values(nodes)) n.body.material.color.set(DIM);
    for (const e of edges) e.mat.color.set(PIPE);
    seq.slice(0, upto + 1).forEach((s) => { if (s.node) s.node.body.material.color.set(s.node.home); if (s.edge) s.edge.mat.color.set(INK); });
  };
  function play() {
    const seq = route();
    if (still) { paint(seq, seq.length - 1); const end = seq.at(-1).node; tok.position.set(end.at[0], 0, end.at[1]); if (say) say.textContent = end.say || end.text; return seq; }
    paint(seq, 0); for (const n of Object.values(nodes)) if (n !== seq[0].node) n.body.material.color.set(DIM);
    tok.position.set(seq[0].node.at[0], 0, seq[0].node.at[1]);
    run = { seq, k: 0, u: 0, rest: 0.9 };
    if (say) say.textContent = seq[0].node.say || seq[0].node.text;
    return seq;
  }
  /* on a phone the whole chart is too small to read, so zoom in and follow the token */
  const follow = (dt) => {
    const narrow = !document.body.classList.contains('wide'); const k = narrow ? 1.6 : 1;
    const fx = THREE.MathUtils.clamp(-tok.position.x * k, -(w * (k - 1)) / 2, (w * (k - 1)) / 2); const fz = THREE.MathUtils.clamp(-tok.position.z * k, -(d * (k - 1)) / 2, (d * (k - 1)) / 2);
    const a = still ? 1 : Math.min(1, dt * 3);
    place.scale.setScalar(THREE.MathUtils.lerp(place.scale.x, k, a)); place.position.x = THREE.MathUtils.lerp(place.position.x, narrow ? fx : 0, a); place.position.z = THREE.MathUtils.lerp(place.position.z, narrow ? fz : 0, a);
  };
  return {
    nodes, edges, play, route,
    tick(dt, time, on) {
      if (on) follow(still ? 1 : dt);
      if (!run || !on || still) return;
      if (run.rest > 0) { run.rest -= dt; lift.position.y = Math.abs(Math.sin(time * 5)) * 0.06; return; }
      const step = run.seq[run.k + 1];
      if (!step) { run = null; return; }
      if (step.edge) {
        run.u += dt / Math.max(0.55, step.edge.len / 3.4);
        const u = Math.min(1, run.u); const p = step.edge.curve.getPoint(u); tok.position.set(p.x, 0, p.z);
        step.edge.mat.color.lerpColors(new THREE.Color(PIPE), new THREE.Color(INK), u);
        if (u >= 1) { run.k += 1; run.u = 0; }
        return;
      }
      const n = step.node; run.k += 1; run.rest = n.kind === 'ask' ? 1.0 : 0.75;
      tok.position.set(n.at[0], 0, n.at[1]); n.body.material.color.set(n.home);
      go(n.g.position, { y: 0.22, duration: 0.14, yoyo: true, repeat: 1, ease: 'power2.out' });
      if (say) say.textContent = n.say || n.text;
    },
  };
}

/* ---------------- the objective: one stand per goal ---------------- */

/** goals = [{ title, icon, color, tip }]. Pressing a stand calls back with its index. */
export function stands(place, goals, { pick } = {}) {
  island(place, 6.2, { squash: 0.5 });
  const all = goals.map((gl, i) => {
    const x = (i - (goals.length - 1) / 2) * 3.6; const h = [1.1, 1.6, 1.1, 1.35][i % 4];
    const g = group(place, [x, 0, i === 1 ? -0.4 : 0.35]);
    piece(g, disc(1.05, h, 0.12, 40), gl.color, [0, h / 2, 0], { line: 0.05 });
    label(g, String(i + 1), 0.7, 0.7, [0, h * 0.55, 1.055], { size: 46, color: '#ffffff' });
    const medal = group(g, [0, h + 1.15, 0]);
    piece(medal, disc(0.88, 0.2, 0.07, 44), '#ffffff', [0, 0, 0], { rot: [Math.PI / 2, 0, 0], line: 0.05 });
    piece(medal, ring(0.88, 0.07, 48), gl.color, [0, 0, 0], { line: 0.03 });
    const toy = group(medal, [0, -0.5, 0.16]); (icons[gl.icon] || icons.check)(toy); toy.scale.setScalar(1.3);
    const name = word(g, gl.title, 0.34, [0, h + 2.45, 0], { face: true, edge: '#fffaf2' });
    place.pick(g, gl.tip || gl.title, () => { pick?.(i); go(medal.rotation, { y: medal.rotation.y + Math.PI * 2, duration: 0.8, ease: 'power2.out' }); });
    return { g, medal, name, h };
  });
  return { all, tick(dt, time) { all.forEach((s, i) => { if (!still) { s.medal.position.y = s.h + 1.15 + Math.sin(time * 1.4 + i) * 0.08; s.medal.rotation.y += dt * 0.15 * (i % 2 ? -1 : 1); } }); } };
}

/* ---------------- the results: glass tubes that fill ---------------- */

/** bars = [{ name, value (0 to 1), text, color, tip }] */
export function tubes(place, bars, { tall = 3.4, gapX = 2.05, at = [0, 0, 0] } = {}) {
  island(place, Math.max(6.2, 1.6 + bars.length * gapX / 2 + 0.6), { squash: 0.5 });
  const root = group(place, at);
  const all = bars.map((b, i) => {
    const x = (i - (bars.length - 1) / 2) * gapX;
    const g = group(root, [x, 0, 0]);
    piece(g, disc(0.72, 0.32, 0.08, 36), HUE.grey, [0, 0.16, 0], { line: 0.04 });
    glass(g, disc(0.5, tall, 0.12, 36), [0, 0.32 + tall / 2, 0]);
    const fill = piece(g, disc(0.44, 1, 0.06, 32), b.color, [0, 0.36, 0], { line: 0, own: true });
    fill.geometry.translate(0, 0.5, 0); fill.scale.y = 0.001;
    const val = word(g, b.text, 0.48, [0, 0.62 + tall + 0.45, 0], { face: true, edge: '#fffaf2' });
    label(g, b.name, 1.8, 0.62, [0, 0.16, 0.73], { size: 26 });
    place.pick(g, b.tip || `${b.name}\n${b.text}`);
    return { g, fill, val, b };
  });
  const rise = () => all.forEach((t, i) => { t.fill.scale.y = 0.001; go(t.fill.scale, { y: Math.max(0.02, t.b.value) * (tall - 0.12), duration: 1.4, delay: i * 0.16, ease: 'power2.out' }); });
  return { all, rise, tick(dt, time) { all.forEach((t, i) => { t.val.position.y = 0.62 + tall + 0.45 + Math.sin(time * 1.6 + i) * 0.05; }); } };
}

/** A row of found-and-fixed cards that flip from a cross to a tick. items = [{ text, tip }] */
export function fixes(place, items, { at = [0, 0, 2.6], w = 2.1 } = {}) {
  const g = group(place, at);
  const cards = items.map((it, i) => {
    const x = (i - (items.length - 1) / 2) * (w + 0.22);
    const c = group(g, [x, 0.75, 0]);
    const front = sheet(c, w, 1.3, (ctx, W, H) => { ctx.fillStyle = HUE.mint; ctx.beginPath(); ctx.roundRect(0, 0, W, H, 16); ctx.fill(); tick(ctx, W * 0.14, H * 0.24, 26, '#fff', 7); ctx.fillStyle = '#ffffff'; ctx.textAlign = 'left'; ctx.font = font(20); const lines = []; let line = ''; for (const wd of it.text.split(' ')) { const t = line ? `${line} ${wd}` : wd; if (ctx.measureText(t).width > W - 22 && line) { lines.push(line); line = wd; } else line = t; } lines.push(line); lines.slice(0, 3).forEach((l, k) => ctx.fillText(l, 12, H * 0.5 + k * 22)); }, [0, 0, 0.03], { line: 0.035 });
    const back = sheet(c, w, 1.3, (ctx, W, H) => { ctx.fillStyle = HUE.punch; ctx.beginPath(); ctx.roundRect(0, 0, W, H, 16); ctx.fill(); cross(ctx, W / 2, H / 2, 40, '#fff', 9); }, [0, 0, -0.03], { line: 0.035, rot: [0, Math.PI, 0] });
    void front; void back;
    place.pick(c, it.tip || it.text);
    return c;
  });
  const flip = () => cards.forEach((c, i) => { c.rotation.y = Math.PI; go(c.rotation, { y: 0, duration: 0.7, delay: 0.5 + i * 0.22, ease: 'back.out(1.6)' }); });
  return { cards, flip };
}

/* ---------------- the conclusion ---------------- */

/** items = [{ title, icon, color, tip }]: badges that float round a heart. */
export function ending(place, items) {
  island(place, 5.8, { squash: 0.55 });
  const heart = group(place, [0, 0.4, 0]); icons.heart(heart); heart.scale.setScalar(2.6);
  piece(place, disc(0.9, 0.5, 0.1, 36), HUE.grey, [0, 0.25, 0], { line: 0.045 });
  const all = items.map((it, i) => {
    const g = group(place);
    piece(g, disc(0.66, 0.16, 0.06, 36), it.color, [0, 0, 0], { rot: [Math.PI / 2, 0, 0], line: 0.04 });
    const toy = group(g, [0, -0.36, 0.1]); (icons[it.icon] || icons.check)(toy); toy.scale.setScalar(0.9);
    const name = word(g, it.title, 0.27, [0, 0.98, 0], { face: true, edge: '#fffaf2' });
    place.pick(g, it.tip || it.title);
    return { g, name, a: (i / items.length) * Math.PI * 2 };
  });
  return { all, tick(dt, time) {
    heart.rotation.y = still ? 0 : Math.sin(time * 0.9) * 0.4; heart.position.y = 0.35 + (still ? 0 : Math.sin(time * 1.6) * 0.08);
    all.forEach((b, i) => { const t = b.a + (still ? 0 : time * 0.16); b.g.position.set(Math.cos(t) * 3.9, 1.9 + Math.sin(time * 1.3 + i) * (still ? 0 : 0.15), Math.sin(t) * 1.9); b.g.rotation.y = still ? 0 : Math.sin(time + i) * 0.3; });
  } };
}

export { flat };
