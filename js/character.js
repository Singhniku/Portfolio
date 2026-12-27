/* Nikita, as a small cartoon.

   Built from primitives and cel-shaded, so there is no model to licence and
   every joint can be posed in code. She does not live in a box: her canvas is
   the whole viewport, and the page tells her where to stand (`place`) and what
   to be doing (`play`) as the reader moves through it.

   The rig is a plain scene graph. Each joint carries a `.target` euler; every
   frame the scene writes targets and the loop eases joints toward them, so
   scenes blend instead of snapping.

   Two conventions worth knowing before posing anything:
     - an arm hangs down, so +z rotation times `side` swings it OUT and up;
     - a negative x rotation at the elbow bends it the way elbows bend. */

import * as THREE from 'three';
import { makeFace, facePatch, hairOmbre, hairShell, hairStrands } from './face.js';

const INK = 0xb06a86;          // a rose pencil line, never black

const C = {
  skin: 0xf0bd97, skinDark: 0xdb9f77,
  hair: 0x2a1a12, hairLit: 0x4a3020,
  ink: INK,
  white: 0xfdfbff,
  shirt: 0xffadc7,     // desk: a baby pink shirt
  jacket: 0xffffff,    // trail: a white shell
  jersey: 0xff94b6,    // court: pink jersey
  skirt: 0xffc3d6,     // stage: a tulle pink skirt
  choli: 0xf07ba2,
  sleeve: 0xfff0f5,    // stage sleeves and dupatta: white, so arms read against the pink
  calm: 0xffc4d7,      // mornings: blush
  pants: 0xe894b0,
  shorts: 0xffffff,
  shoe: 0xffffff,
  pack: 0xee86a8,
  ball: 0xffa3c0,
  wood: 0xfff6f9,
};

/* Five soft bands of light: the cheapest route to a drawn look. */
const gradient = (() => {
  const data = new Uint8Array([150, 196, 228, 248, 255]);
  const tex = new THREE.DataTexture(data, data.length, 1, THREE.RedFormat);
  tex.minFilter = tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return tex;
})();

const toon = (color, extra = {}) => new THREE.MeshToonMaterial({ color, gradientMap: gradient, ...extra });
const outlineMat = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });

function piece(parent, geo, mat, x = 0, y = 0, z = 0, { line = 0, shadow = true } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = shadow;
  parent.add(m);
  if (line) {
    const o = new THREE.Mesh(geo, outlineMat);
    o.scale.setScalar(1 + (line - 1) * 0.62);        // a fine line
    o.castShadow = false;
    m.add(o);
  }
  return m;
}

function joint(parent, x = 0, y = 0, z = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.target = new THREE.Euler(0, 0, 0);
  parent.add(g);
  return g;
}

/* The four she cycles through on her own. `yoga` and `guide` are only ever asked for. */
export const SCENES = ['work', 'travel', 'hoops', 'dance'];

export async function createCharacter(host, { reduced = false, onScene = () => {} } = {}) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch { return null; }
  if (!renderer || !renderer.getContext()) return null;

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  host.append(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 80);

  scene.add(new THREE.HemisphereLight(0xffcddd, 0xffbcd2, 1.9));
  const key = new THREE.DirectionalLight(0xffffff, 1.8);
  key.position.set(3.4, 8, 5.6);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.near = 1; key.shadow.camera.far = 28;
  key.shadow.camera.left = -7; key.shadow.camera.right = 7;
  key.shadow.camera.top = 8; key.shadow.camera.bottom = -4;
  key.shadow.bias = -0.0017;
  scene.add(key);
  const rimA = new THREE.PointLight(0xffa9c4, 7, 16, 2);
  rimA.position.set(-3.6, 2.4, 2);
  scene.add(rimA);
  const rimB = new THREE.PointLight(0xffe3ec, 6, 16, 2);
  rimB.position.set(3.6, 3.2, -1.2);
  scene.add(rimB);

  // Her cloud, and everything standing on it, so the lot can lean as it flies.
  const deck = new THREE.Group();
  scene.add(deck);
  const cloud = new THREE.Group();
  deck.add(cloud);
  const fluff = toon(0xffffff);
  const top = piece(cloud, new THREE.CylinderGeometry(2.72, 2.4, 0.5, 48), fluff, 0, -0.25, 0, { shadow: false });
  top.receiveShadow = true;
  const puffs = [];
  const puffGeo = new THREE.SphereGeometry(1, 20, 14);
  const puff = (x, y, z, r, flat = 0.74) => {
    const m = piece(cloud, puffGeo, fluff, x, y, z, { shadow: false });
    m.scale.set(r, r * flat, r);
    m.userData = { r, flat, seed: puffs.length * 1.7 };
    puffs.push(m);
  };
  for (let i = 0; i < 18; i += 1) {
    const a = (i / 18) * Math.PI * 2;
    const r = 0.52 + 0.24 * Math.abs(Math.sin(i * 2.4));
    puff(Math.cos(a) * 2.62, -0.34 - r * 0.16, Math.sin(a) * 2.62, r);
  }
  for (const [x, z, r] of [[-1.7, 1.5, 0.8], [0, 1.9, 0.95], [1.7, 1.5, 0.82], [-0.9, 0.6, 1.1], [1, 0.6, 1.1]]) puff(x, -0.95, z, r, 0.62);

  /* ================================================================ */
  /* Rig                                                               */
  /* ================================================================ */

  const root = new THREE.Group();
  deck.add(root);
  const body = new THREE.Group();
  root.add(body);
  const hips = joint(body, 0, 1.12, 0);

  const skinMat = toon(C.skin);
  const hairMat = toon(C.hair);
  // Long hair carries the ombre; the crown stays at root colour.
  const ombreMat = toon(0xffffff, { map: hairOmbre() });
  const topMat = toon(C.shirt);       // recoloured per scene
  const sleeveMat = toon(C.shirt);    // its own colour: an arm the same pink as the top disappears into it
  const legMat = toon(C.pants);       // recoloured per scene
  const shinMat = toon(C.pants);      // bare below the knee for shorts
  const shoeMat = toon(C.shoe);

  // legs
  const legs = [];
  for (const side of [1, -1]) {
    const thigh = joint(hips, 0.17 * side, -0.02, 0);
    piece(thigh, new THREE.CapsuleGeometry(0.125, 0.3, 6, 14), legMat, 0, -0.26, 0, { line: 1.09 });
    const knee = joint(thigh, 0, -0.5, 0);
    piece(knee, new THREE.CapsuleGeometry(0.105, 0.28, 6, 14), shinMat, 0, -0.24, 0, { line: 1.1 });
    const ankle = joint(knee, 0, -0.46, 0);
    piece(ankle, new THREE.BoxGeometry(0.24, 0.15, 0.44), shoeMat, 0, -0.07, 0.1, { line: 1.07 });
    legs.push({ thigh, knee, ankle, side });
  }

  const torso = joint(hips, 0, 0, 0);
  const chest = piece(torso, new THREE.CapsuleGeometry(0.36, 0.42, 8, 20), topMat, 0, 0.44, 0, { line: 1.07 });
  piece(torso, new THREE.CylinderGeometry(0.37, 0.33, 0.14, 20), toon(0xe58aa8), 0, 0.1, 0, { line: 1.06 });

  // the stage skirt, hidden until it is needed
  const skirt = piece(torso, new THREE.ConeGeometry(0.78, 1.1, 22, 1, true), toon(C.skirt, { side: THREE.DoubleSide }), 0, 0.02, 0, { shadow: false });
  skirt.visible = false;
  const dupatta = piece(torso, new THREE.TorusGeometry(0.37, 0.07, 8, 24, Math.PI * 1.3), toon(C.sleeve), 0, 0.62, 0, { shadow: false });
  dupatta.rotation.set(0.5, 0, 0.6);
  dupatta.visible = false;

  // arms
  const arms = [];
  for (const side of [1, -1]) {
    const shoulder = joint(torso, 0.42 * side, 0.74, 0);
    // A ball at every pivot. Without them the capsules pull apart as the arm
    // bends and the hand reads as a blob floating near the sleeve.
    piece(shoulder, new THREE.SphereGeometry(0.108, 12, 10), sleeveMat, 0, -0.02, 0, { line: 1.09 });
    const sleeve = piece(shoulder, new THREE.CapsuleGeometry(0.1, 0.24, 6, 14), sleeveMat, 0, -0.16, 0, { line: 1.1 });
    const elbow = joint(shoulder, 0, -0.36, 0);
    piece(elbow, new THREE.SphereGeometry(0.098, 12, 10), skinMat, 0, 0, 0, { line: 1.1, shadow: false });
    piece(elbow, new THREE.CapsuleGeometry(0.088, 0.26, 6, 14), skinMat, 0, -0.16, 0, { line: 1.11 });
    const hand = joint(elbow, 0, -0.32, 0);
    piece(hand, new THREE.SphereGeometry(0.104, 14, 12), skinMat, 0, -0.02, 0, { line: 1.12 });
    const bangles = piece(hand, new THREE.TorusGeometry(0.1, 0.022, 6, 14), toon(0xf4d6a6), 0, 0.08, 0, { shadow: false });
    bangles.rotation.x = Math.PI / 2;
    bangles.visible = false;
    arms.push({ shoulder, elbow, hand, sleeve, bangles, side });
  }
  const [armL, armR] = arms;            // armL is on the viewer's right, toward the hoop

  // head
  const neck = joint(torso, 0, 0.92, 0);
  piece(neck, new THREE.CylinderGeometry(0.115, 0.125, 0.14, 12), skinMat, 0, 0.04, 0);
  const head = joint(neck, 0, 0.12, 0);
  head.scale.setScalar(1.14);           // chibi: the head is the point
  const skull = piece(head, new THREE.SphereGeometry(0.5, 32, 26), skinMat, 0, 0.42, 0, { line: 1.05 });
  skull.scale.set(0.95, 1.07, 0.94);
  // a jaw, so the profile is a face and not a ball
  const jaw = piece(head, new THREE.SphereGeometry(0.36, 22, 18), skinMat, 0, 0.21, 0.07, { line: 1.06 });
  jaw.scale.set(0.90, 0.76, 0.95);
  // nose and ears: small, but they are what a side view is made of
  // Barely a bump. On a painted face the nose's whole job is to exist in the
  // three-quarter view; any bigger and it reads as a snout from the front.
  const nose = piece(head, new THREE.SphereGeometry(0.030, 10, 8), skinMat, 0, 0.352, 0.452, { shadow: false });
  nose.scale.set(0.9, 0.85, 1.1);
  for (const side of [1, -1]) {
    const ear = piece(head, new THREE.SphereGeometry(0.1, 12, 10), skinMat, 0.47 * side, 0.4, -0.02, { shadow: false });
    ear.scale.set(0.45, 1, 0.75);
  }

  // Hair: a close-fitting shell cut to a centre-parted hairline, one long tapered
  // lock each side, and the length down her back. The shell is a surface with its
  // own edge rather than a slice of a sphere, so it follows the head instead of
  // sitting on it like a helmet.
  const hairParts = [];
  const shell = piece(head, hairShell(0.475 * 1.075, 0.535 * 1.06, 0.47 * 1.12), toon(0xffffff, { map: hairStrands(), side: THREE.DoubleSide }), 0, 0.42, -0.012);
  const shellInk = new THREE.Mesh(hairShell(0.475 * 1.115, 0.535 * 1.095, 0.47 * 1.16, 0.035), outlineMat);
  shell.add(shellInk);
  const lockShape = new THREE.LatheGeometry([
    [0, -0.86], [0.05, -0.83], [0.115, -0.66], [0.155, -0.38], [0.165, -0.05], [0.155, 0.22], [0.12, 0.42], [0.06, 0.52], [0, 0.54],
  ].map(([r, y]) => new THREE.Vector2(r, y)), 18);
  for (const side of [1, -1]) {
    const lock = piece(head, lockShape, ombreMat, 0.40 * side, 0.02, 0.02, { line: 1.06 });
    lock.scale.set(0.92, 1, 0.62);
    hairParts.push(lock);
  }
  const fallShape = new THREE.LatheGeometry([
    [0, -0.95], [0.16, -0.93], [0.30, -0.78], [0.36, -0.45], [0.37, 0], [0.34, 0.35], [0.22, 0.6], [0, 0.68],
  ].map(([r, y]) => new THREE.Vector2(r, y)), 24);
  const fall = piece(head, fallShape, ombreMat, 0, 0.0, -0.26, { line: 1.04 });
  fall.scale.set(1.12, 1, 0.5);
  hairParts.push(fall);

  // Small studs, as in the photo.
  for (const side of [1, -1]) {
    piece(head, new THREE.SphereGeometry(0.035, 8, 8), toon(0xf6e4c0), 0.475 * side, 0.3, 0.02, { shadow: false });
  }
  const flower = piece(head, new THREE.SphereGeometry(0.1, 12, 10), toon(0xffffff), 0.42, 0.62, 0.12, { shadow: false });
  flower.visible = false;

  // The face is painted, not sculpted: eyes, brows, lashes, mouth and blush all
  // live on one canvas mapped to a patch bent onto the front of the skull, on an
  // unlit material. Spheres and capsules stuck to a ball never read as a face at
  // this size and fall into shadow the moment she turns; a drawing cannot.
  const face = makeFace();
  const faceMat = new THREE.MeshBasicMaterial({
    map: face.texture,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
  });
  const facePlate = new THREE.Mesh(facePatch(0.80, [0.475, 0.535, 0.47]), faceMat);
  facePlate.position.set(0, 0.42, 0.006);
  facePlate.renderOrder = 6;
  head.add(facePlate);

  // The temple arms of the specs still have to be geometry: they wrap around the
  // side of the head, where a front-facing drawing cannot reach.
  const specArms = new THREE.Group();
  for (const side of [1, -1]) {
    // Out at the temple and swept back, or the box surfaces through her cheek.
    piece(specArms, new THREE.BoxGeometry(0.016, 0.016, 0.34), toon(0xb8587a), 0.432 * side, 0.45, -0.02, { shadow: false });
  }
  specArms.visible = false;
  head.add(specArms);

  // kit that comes and goes
  const pack = new THREE.Group();
  piece(pack, new THREE.BoxGeometry(0.56, 0.64, 0.32), toon(C.pack), 0, 0.46, -0.44, { line: 1.06 });
  piece(pack, new THREE.BoxGeometry(0.44, 0.18, 0.18), toon(0xd97095), 0, 0.24, -0.54, { shadow: false });
  for (const side of [1, -1]) piece(pack, new THREE.CapsuleGeometry(0.035, 0.42, 4, 8), toon(0xd97095), 0.2 * side, 0.5, -0.2, { shadow: false });
  pack.visible = false;
  torso.add(pack);

  const pole = new THREE.Group();
  piece(pole, new THREE.CylinderGeometry(0.022, 0.016, 1.5, 8), toon(0xf3b6c9), 0, -0.6, 0, { shadow: false });
  piece(pole, new THREE.SphereGeometry(0.05, 10, 8), toon(0xf07ba2), 0, 0.12, 0, { shadow: false });
  pole.visible = false;
  armR.hand.add(pole);

  const headband = piece(head, new THREE.TorusGeometry(0.47, 0.05, 8, 26), toon(0xf07ba2), 0, 0.665, -0.005, { shadow: false });
  headband.rotation.x = 1.42;                 // across the forehead, above the brows, lower at the back
  headband.scale.set(1.0, 1.04, 1.25);
  headband.visible = false;

  /* ================================================================ */
  /* Sets                                                              */
  /* ================================================================ */

  const sets = {};
  const addSet = (name, group, tick = () => {}) => {
    group.visible = false;
    group.scale.setScalar(0.001);
    deck.add(group);
    sets[name] = { group, tick, wanted: 0 };
  };

  // --- the desk ---
  const laptopLid = new THREE.Group();
  {
    const g = new THREE.Group();
    const top = piece(g, new THREE.BoxGeometry(2.5, 0.12, 1.2), toon(C.wood), 0, 0.92, 1.15, { line: 1.03 });
    top.receiveShadow = true;
    for (const [x, z] of [[1.1, 1.55], [-1.1, 1.55], [1.1, 0.75], [-1.1, 0.75]]) {
      piece(g, new THREE.CylinderGeometry(0.06, 0.06, 1.0, 10), toon(0xf6c5d5), x, 0.5, z, { shadow: false });
    }
    piece(g, new THREE.BoxGeometry(0.95, 0.06, 0.66), toon(0xffe1ea), 0, 1.01, 1.0, { line: 1.04 });
    laptopLid.position.set(0, 1.01, 1.33);
    piece(laptopLid, new THREE.BoxGeometry(0.95, 0.62, 0.05), toon(0xffe1ea), 0, 0.31, 0, { line: 1.04 });
    piece(laptopLid, new THREE.BoxGeometry(0.84, 0.52, 0.02), toon(0xffffff, { emissive: 0xffc6d8, emissiveIntensity: 0.35 }), 0, 0.31, 0.035, { shadow: false });
    laptopLid.rotation.x = 0.3;
    g.add(laptopLid);
    piece(g, new THREE.CylinderGeometry(0.13, 0.11, 0.24, 14), toon(0xf07ba2), 0.95, 1.1, 0.95, { line: 1.06 });
    piece(g, new THREE.TorusGeometry(0.08, 0.022, 6, 14), toon(0xf07ba2), 1.1, 1.1, 0.95, { shadow: false }).rotation.y = Math.PI / 2;
    // chair, behind her
    piece(g, new THREE.BoxGeometry(0.82, 0.12, 0.8), toon(0xf6b8cb), 0, 0.56, -0.05, { line: 1.04 });
    piece(g, new THREE.BoxGeometry(0.82, 0.95, 0.12), toon(0xf6b8cb), 0, 1.05, -0.42, { line: 1.04 });
    piece(g, new THREE.CylinderGeometry(0.07, 0.07, 0.5, 10), toon(0xe79ab4), 0, 0.3, -0.05, { shadow: false });
    piece(g, new THREE.CylinderGeometry(0.42, 0.42, 0.07, 16), toon(0xe79ab4), 0, 0.06, -0.05, { shadow: false });
    g.position.set(0, 0, 0);
    addSet('work', g, (t) => { laptopLid.rotation.x = 0.3 + Math.sin(t * 0.5) * 0.015; });
  }

  // --- the mountains ---
  {
    const g = new THREE.Group();
    for (const [x, h, c] of [[-4.6, 2.6, 0xffc9da], [-2.4, 3.6, 0xffb0c9], [-0.1, 2.3, 0xffd6e3], [2.5, 3.1, 0xffbbd0], [4.7, 2.2, 0xffd6e3]]) {
      const m = piece(g, new THREE.ConeGeometry(h * 0.72, h, 4), toon(c), x, h / 2 - 0.1, -5.4, { shadow: false });
      m.rotation.y = Math.PI / 4;
      const snow = piece(g, new THREE.ConeGeometry(h * 0.26, h * 0.34, 4), toon(0xffffff), x, h - h * 0.17 - 0.1, -5.4, { shadow: false });
      snow.rotation.y = Math.PI / 4;
    }
    const clouds = new THREE.Group();
    for (let i = 0; i < 4; i++) {
      const c = new THREE.Group();
      for (let j = 0; j < 3; j++) piece(c, new THREE.SphereGeometry(0.4 + Math.random() * 0.2, 12, 10), toon(0xffffff), j * 0.5 - 0.5, Math.random() * 0.12, 0, { shadow: false });
      c.position.set(-5 + i * 3.2, 4.2 + Math.random() * 0.8, -4.6);
      c.userData.drift = 0.1 + Math.random() * 0.08;
      clouds.add(c);
    }
    g.add(clouds);
    addSet('travel', g, () => {
      for (const c of clouds.children) { c.position.x += c.userData.drift * 0.016; if (c.position.x > 7.5) c.position.x = -7.5; }
    });
  }

  // --- the court ---
  const ball = new THREE.Group();
  piece(ball, new THREE.SphereGeometry(0.3, 26, 20), toon(C.ball), 0, 0, 0, { line: 1.05 });
  for (let i = 0; i < 3; i++) {
    const seam = piece(ball, new THREE.TorusGeometry(0.3, 0.015, 8, 36), toon(INK), 0, 0, 0, { shadow: false });
    seam.rotation.set(i === 0 ? Math.PI / 2 : 0, 0, (i * Math.PI) / 3);
  }
  ball.visible = false;
  deck.add(ball);
  {
    const g = new THREE.Group();
    piece(g, new THREE.CylinderGeometry(0.09, 0.12, 4.2, 12), toon(0xf3b1c6), 0, 2.1, 0, { shadow: false });
    piece(g, new THREE.BoxGeometry(1.75, 1.14, 0.09), toon(0xffffff), 0, 3.7, 0.33, { line: 1.03, shadow: false });
    piece(g, new THREE.BoxGeometry(0.64, 0.48, 0.03), toon(0xff94b6), 0, 3.52, 0.39, { shadow: false });
    const rim = piece(g, new THREE.TorusGeometry(0.42, 0.045, 10, 28), toon(0xe8708f), 0, 3.3, 0.88, { shadow: false });
    rim.rotation.x = Math.PI / 2;
    piece(g, new THREE.CylinderGeometry(0.4, 0.26, 0.6, 14, 3, true),
      new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.8 }), 0, 3.0, 0.88, { shadow: false });
    g.position.set(2.9, 0, -0.7);
    g.rotation.y = -0.45;
    addSet('hoops', g);
  }

  // --- the stage ---
  {
    const g = new THREE.Group();
    for (let i = 0; i < 9; i++) {
      const n = new THREE.Group();
      const col = [0xff94b6, 0xf07ba2, 0xffb9cf][i % 3];
      piece(n, new THREE.SphereGeometry(0.15, 14, 12), toon(col), 0, 0, 0, { shadow: false });
      piece(n, new THREE.BoxGeometry(0.045, 0.46, 0.045), toon(col), 0.13, 0.26, 0, { shadow: false });
      n.userData.seed = Math.random() * 6.3;
      n.userData.x = (Math.random() - 0.5) * 4.6;
      n.userData.z = (Math.random() - 0.5) * 1.8;
      g.add(n);
    }
    addSet('dance', g, (t, grp) => {
      for (const n of grp.children) {
        const p = (t * 0.6 + n.userData.seed) % 3;
        n.position.set(n.userData.x + Math.sin(t * 1.4 + n.userData.seed) * 0.3, p * 1.6 + 0.5, n.userData.z);
        n.rotation.z = Math.sin(t * 2 + n.userData.seed) * 0.5;
        n.scale.setScalar(Math.max(0.001, 1 - p / 3));
      }
    });
  }

  // --- the morning mat ---
  {
    const g = new THREE.Group();
    const mat = piece(g, new THREE.BoxGeometry(2.3, 0.06, 1.35), toon(0xf07ba2), 0, 0.03, 0.2, { line: 1.03, shadow: false });
    mat.receiveShadow = true;
    const sun = new THREE.Mesh(new THREE.CircleGeometry(1.55, 48), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    const halo = new THREE.Mesh(new THREE.RingGeometry(1.72, 1.8, 48), new THREE.MeshBasicMaterial({ color: 0xffb3cb }));
    sun.position.set(0, 1.35, -2.4); halo.position.set(0, 1.35, -2.42);
    g.add(sun, halo);
    addSet('yoga', g, (t) => {
      const b = 1 + Math.sin(t * 0.9) * 0.035;
      sun.scale.setScalar(b); halo.scale.setScalar(2 - b + 0.05);
    });
  }

  // --- the prize: a bow for her hair, once all the hidden ones are found ---
  const bow = new THREE.Group();
  for (const side of [1, -1]) {
    const loop = piece(bow, new THREE.SphereGeometry(0.17, 18, 12), toon(0xff86ab), 0.17 * side, 0.02, 0, { line: 1.08, shadow: false });
    loop.scale.set(1.15, 0.8, 0.5);
    loop.rotation.z = 0.35 * side;
    const tail = piece(bow, new THREE.CapsuleGeometry(0.045, 0.2, 4, 8), toon(0xff86ab), 0.09 * side, -0.18, 0, { shadow: false });
    tail.rotation.z = 0.4 * side;
  }
  piece(bow, new THREE.SphereGeometry(0.075, 14, 10), toon(0xf06a95), 0, 0, 0.05, { shadow: false });
  bow.position.set(0.3, 0.93, 0.22);
  bow.rotation.set(-0.25, 0.2, -0.38);
  bow.visible = false;
  head.add(bow);

  /* ---- wardrobe ---- */
  const OUTFIT = {
    work: { top: C.shirt, leg: C.pants, specs: true, mouth: 'line', shoe: 0xffffff },
    travel: { top: C.jacket, leg: 0xe894b0, mouth: 'soft', pack: true, pole: true, shoe: 0xc9738f },
    hoops: { top: C.jersey, sleeve: C.skin, leg: C.shorts, shin: C.skin, mouth: 'wide', band: true, shoe: 0xffffff },
    dance: { top: C.choli, sleeve: C.sleeve, leg: C.skirt, shin: C.skin, mouth: 'wide', skirt: true, bangles: true, flower: true, shoe: 0xf4a9c0 },
    yoga: { top: C.calm, sleeve: C.skin, leg: C.pants, mouth: 'soft', shoe: C.skin },
    guide: { top: C.shirt, leg: C.pants, specs: true, mouth: 'soft', shoe: 0xffffff },
    fan: { top: C.jersey, sleeve: C.skin, leg: C.shorts, shin: C.skin, mouth: 'wide', band: true, shoe: 0xffffff },
  };
  let baseMouth = 'soft';
  function wear(name) {
    const o = OUTFIT[name] || OUTFIT.work;
    topMat.color.setHex(o.top);
    sleeveMat.color.setHex(o.sleeve ?? o.top);   // bare arms are skin, never missing
    legMat.color.setHex(o.leg);
    shinMat.color.setHex(o.shin ?? o.leg);
    shoeMat.color.setHex(o.shoe);
    face.state.specs = !!o.specs;
    specArms.visible = !!o.specs;
    baseMouth = o.mouth || 'soft';
    skirt.visible = !!o.skirt;
    dupatta.visible = !!o.skirt;
    pack.visible = !!o.pack;
    pole.visible = !!o.pole;
    headband.visible = !!o.band;
    flower.visible = !!o.flower;
    for (const a of arms) a.bangles.visible = !!o.bangles;
    for (const l of legs) l.ankle.visible = name !== 'yoga';   // feet tucked under
  }

  /* ================================================================ */
  /* Scene scripts                                                     */
  /* ================================================================ */

  const state = { bodyY: 0, bodyX: 0, rootY: 0, headX: 0, eye: 1, breathe: 1, spin: 0, hover: 0, gazeY: 0, point: 0 };

  function rest() {
    for (const j of [hips, torso, neck, head]) j.target.set(0, 0, 0);
    for (const a of arms) { a.shoulder.target.set(0, 0, 0.1 * a.side); a.elbow.target.set(0, 0, 0); a.hand.target.set(0, 0, 0); }
    for (const l of legs) { l.thigh.target.set(0, 0, 0); l.knee.target.set(0, 0, 0); l.ankle.target.set(0, 0, 0); }
    state.bodyY = 0; state.bodyX = 0; state.rootY = 0; state.headX = 0;
    state.eye = 1; state.breathe = 1; state.spin = 0; state.gazeY = 0;   // hover persists across frames
  }

  function work(t) {
    // sitting at the desk, typing, with the odd stretch and a sip
    state.bodyY = -0.4;
    state.spin = 0.1;
    for (const l of legs) {
      l.thigh.target.set(-1.5, 0.08 * l.side, 0.06 * l.side);
      l.knee.target.x = 1.55;
      l.ankle.target.x = -0.1;
    }
    const cycle = t % 14;
    if (cycle < 9) {                                     // typing
      const k = t * 9;
      for (const a of arms) {
        const off = a.side > 0 ? 0 : 1.7;
        a.shoulder.target.set(-0.95, -0.22 * a.side, 0.3 * a.side);
        a.elbow.target.set(-0.75 + Math.sin(k + off) * 0.06, 0, -0.25 * a.side);
        a.hand.target.x = Math.sin(k * 1.6 + off) * 0.25;
      }
      head.target.x = 0.045 + Math.sin(t * 0.6) * 0.03;
      head.target.y = Math.sin(t * 0.3) * 0.12;
      torso.target.x = 0.10;
      state.gazeY = 0.34;
    } else if (cycle < 11.2) {                           // lean back and think
      const k = (cycle - 9) / 2.2;
      const e = Math.sin(k * Math.PI);
      torso.target.x = 0.14 - 0.45 * e;
      head.target.x = 0.14 - 0.6 * e;
      armR.shoulder.target.set(-0.95 - 1.5 * e, -0.2, 0.3 * armR.side);
      armR.elbow.target.set(-0.75 - 1.1 * e, 0, -0.2);
      armL.shoulder.target.set(-0.95, -0.2 * armL.side, 0.3 * armL.side);
      armL.elbow.target.set(-0.75, 0, -0.25 * armL.side);
      state.bodyY = -0.4 + 0.05 * e;
    } else {                                             // reach for the mug
      const k = (cycle - 11.2) / 2.8;
      const e = Math.sin(k * Math.PI);
      armL.shoulder.target.set(-1.0, 0, 0.3 + 0.55 * e);
      armL.elbow.target.set(-0.6 + 0.25 * e, 0, -0.2 * (1 - e));
      armR.shoulder.target.set(-0.95, -0.2 * armR.side, 0.3 * armR.side);
      armR.elbow.target.set(-0.75, 0, -0.25 * armR.side);
      head.target.y = 0.3 * e;
      head.target.x = 0.14 - 0.18 * e;
      torso.target.x = 0.14 - 0.1 * e;
    }
    state.breathe = 1 + Math.sin(t * 1.4) * 0.02;
  }

  function travel(t) {
    const w = t * 3.3;
    for (const l of legs) {
      const off = l.side > 0 ? 0 : Math.PI;
      l.thigh.target.x = Math.sin(w + off) * 0.6 - 0.1;
      l.knee.target.x = Math.max(0, -Math.sin(w + off + 0.7)) * 1.0;
      l.ankle.target.x = Math.sin(w + off + 1.2) * 0.25;
    }
    armL.shoulder.target.set(Math.sin(w + Math.PI) * 0.5, 0, 0.18 * armL.side);
    armL.elbow.target.x = -0.35 - Math.max(0, Math.sin(w)) * 0.35;
    // the pole hand: forearm forward, wrist turned back so the pole stays upright
    const plant = Math.sin(w) * 0.16;
    armR.shoulder.target.set(-0.42 + plant, 0, 0.32 * armR.side);
    armR.elbow.target.x = -0.85;
    armR.hand.target.set(1.12 - plant * 1.6, 0, -0.3 * armR.side);
    state.bodyY = Math.abs(Math.sin(w)) * 0.055 - 0.02;
    torso.target.x = 0.15;
    torso.target.y = Math.sin(w) * 0.1;
    head.target.x = -0.12;
    head.target.y = Math.sin(t * 0.55) * 0.35;        // taking in the view
    hips.target.y = Math.sin(w) * 0.12;
    for (const h of hairParts) h.rotation.x = 0.05 + Math.sin(t * 2.2) * 0.05;   // wind
  }

  const DUNK = 4.6;
  const rimAt = new THREE.Vector3(2.52, 3.3, 0.09);
  const handAt = new THREE.Vector3();
  function hoops(t) {
    const p = t % DUNK;
    const near = armL;                                    // the hoop-side arm does the work
    const far = armR;
    ball.visible = true;
    if (p < 1.7) {                                        // dribble
      const h = Math.abs(Math.sin(p * 1.85 * Math.PI)) * 0.72 + 0.3;
      ball.position.set(0.98, h, 0.5);
      ball.rotation.x += 0.12;
      state.bodyY = -0.13 + Math.sin(p * 11) * 0.02;
      near.shoulder.target.set(-0.4, 0, 0.55);
      near.elbow.target.x = -0.35 - (h - 0.3) * 0.75;
      far.shoulder.target.set(-0.25, 0, 0.5 * far.side);
      far.elbow.target.x = -0.9;
      for (const l of legs) { l.thigh.target.set(-0.42, 0, 0.14 * l.side); l.knee.target.x = 0.8; l.ankle.target.x = -0.35; }
      torso.target.x = 0.12;
      head.target.y = 0.15;
    } else if (p < 2.1) {                                 // gather
      const k = (p - 1.7) / 0.4;
      state.bodyY = -0.13 - 0.32 * k;
      for (const l of legs) { l.thigh.target.x = -0.42 - 0.6 * k; l.knee.target.x = 0.8 + 1.0 * k; l.ankle.target.x = -0.35 - 0.3 * k; }
      torso.target.x = 0.12 + 0.2 * k;
      for (const a of arms) { a.shoulder.target.set(-0.75, 0, 0.05 * a.side); a.elbow.target.x = -0.9; }
      ball.position.set(0.98 - 0.98 * k, 0.75 + 0.2 * k, 0.5 + 0.12 * k);
    } else if (p < 3.25) {                                // up, over, and hang there
      const k = (p - 2.1) / 1.15;
      const rise = Math.min(1, k / 0.55);
      state.rootY = Math.sin(rise * Math.PI / 2) * 1.32;
      root.position.x = rise * rise * (3 - 2 * rise) * 1.72;
      root.position.z = -0.1 * rise;
      state.bodyY = 0;
      for (const l of legs) { l.thigh.target.x = l.side > 0 ? -1.15 : -0.35; l.knee.target.x = l.side > 0 ? 1.5 : 0.95; l.ankle.target.x = 0.35; }
      near.shoulder.target.set(-0.12, 0, 2.86);
      far.shoulder.target.set(0, 0, 1.15 * far.side);
      far.elbow.target.z = 0.35 * far.side;
      head.target.x = -0.22;
      head.target.y = 0.2;
      if (k < 0.62) {
        near.hand.getWorldPosition(handAt);
        deck.worldToLocal(handAt);
        ball.position.set(handAt.x + 0.08, handAt.y + 0.26, handAt.z + 0.05);
      } else {
        const d = (k - 0.62) / 0.38;
        ball.position.set(rimAt.x, rimAt.y + 0.35 - d * d * 3.3, rimAt.z);
        ball.rotation.x += 0.2;
      }
    } else if (p < 3.85) {                                // land it
      const k = (p - 3.25) / 0.6;
      state.rootY = Math.max(0, 1.32 * (1 - k * k * 5));
      root.position.x = 1.72 - 0.35 * k;
      root.position.z = -0.1 * (1 - k);
      const squash = Math.sin(Math.min(1, Math.max(0, k - 0.3) * 1.5) * Math.PI) * 0.34;
      state.bodyY = -squash;
      for (const l of legs) { l.thigh.target.x = -squash * 2.2; l.knee.target.x = squash * 4.2; l.ankle.target.x = -squash * 2; }
      for (const a of arms) { a.shoulder.target.set(-0.2, 0, (0.55 + squash) * a.side); a.elbow.target.x = -0.4; }
      ball.position.set(rimAt.x, Math.abs(Math.cos(k * 5)) * 0.75 * (1 - k * 0.5) + 0.3, rimAt.z + 0.3 * k);
      ball.rotation.x += 0.12;
    } else {                                              // jog back, one fist up
      const k = (p - 3.85) / 0.75;
      root.position.x = 1.37 * (1 - k);
      state.bodyY = Math.abs(Math.sin(t * 9)) * 0.05;
      near.shoulder.target.set(-0.1, 0, 2.5);
      near.elbow.target.z = 0.35;
      far.shoulder.target.set(Math.sin(t * 9) * 0.5, 0, 0.2 * far.side);
      far.elbow.target.x = -0.8;
      for (const l of legs) { l.thigh.target.x = Math.sin(t * 9 + (l.side > 0 ? 0 : Math.PI)) * 0.55 - 0.1; l.knee.target.x = 0.5; }
      ball.position.set(rimAt.x - k * (rimAt.x - 0.98), 0.3 + Math.abs(Math.sin(k * 6)) * 0.4, rimAt.z + 0.3 + k * 0.1);
    }
  }

  function dance(t) {
    const beat = t * 2.9;
    const sway = Math.sin(beat);
    hips.target.y = sway * 0.42;
    hips.target.z = sway * 0.07;
    torso.target.y = -sway * 0.3;
    torso.target.z = -sway * 0.1;
    state.bodyY = Math.abs(Math.sin(beat * 2)) * 0.11;
    state.bodyX = sway * 0.12;
    state.headX = Math.sin(beat * 2) * 0.055;
    head.target.z = Math.sin(beat * 2) * 0.16;
    head.target.y = sway * 0.22;

    const up = Math.sin(beat) * 0.5 + 0.5;
    for (const a of arms) {
      const lift = a.side > 0 ? up : 1 - up;
      a.shoulder.target.set(-0.22, 0, (0.62 + 2.0 * lift) * a.side);
      a.elbow.target.set(-0.1, 0, (0.95 - 0.35 * lift) * a.side);
      a.hand.target.z = Math.sin(beat * 4 + a.side) * 0.6;
    }

    for (const l of legs) {
      const off = l.side > 0 ? 0 : Math.PI;
      l.thigh.target.x = Math.sin(beat + off) * 0.16 - 0.1;
      l.knee.target.x = 0.24 + Math.abs(Math.sin(beat + off)) * 0.3;
      l.thigh.target.z = 0.12 * l.side;
    }
    skirt.rotation.z = sway * 0.12;
    skirt.scale.x = 1 + Math.abs(sway) * 0.07;
    for (const h of hairParts) h.rotation.z = sway * 0.07;

    // a quarter turn and back on the eighth beat: enough to read as a turn,
    // never long enough to show the back of her head
    const cycle = t % 8;
    state.spin = cycle > 6.2 && cycle < 7.6 ? Math.sin((cycle - 6.2) / 1.4 * Math.PI) * 1.15 : 0;
  }

  // Mornings: cross-legged, a hand's width off the mat, breathing.
  function yoga(t) {
    const breath = Math.sin(t * 0.9);
    state.bodyY = -0.66 + breath * 0.045;
    state.breathe = 1 + breath * 0.03;
    for (const l of legs) {
      l.thigh.target.set(-1.42 - (l.side > 0 ? 0.1 : 0), 0, 0.92 * l.side);
      l.knee.target.set(0, 0, -2.12 * l.side);
    }
    for (const a of arms) {
      a.shoulder.target.set(-0.42, 0, 0.5 * a.side);
      a.elbow.target.set(-0.55, 0, 0.1 * a.side);
    }
    head.target.x = -0.03 + breath * 0.02;
    state.eye = 0;
  }

  // Standing about, showing people around. `point` aims an arm at something.
  function guide(t) {
    const sway = Math.sin(t * 1.1);
    state.bodyX = sway * 0.035;
    state.bodyY = Math.abs(Math.sin(t * 2.2)) * 0.012;
    state.breathe = 1 + Math.sin(t * 1.6) * 0.015;
    hips.target.z = sway * 0.03;
    torso.target.z = -sway * 0.03;
    for (const l of legs) l.thigh.target.z = 0.05 * l.side;
    for (const a of arms) {
      if (state.point && Math.sign(state.point) === a.side) {
        a.shoulder.target.set(-0.35, 0, (1.75 + Math.sin(t * 6) * 0.06) * a.side);
        a.elbow.target.set(0, 0, 0.12 * a.side);
      } else {
        a.shoulder.target.set(Math.sin(t * 1.1 + a.side) * 0.05, 0, 0.17 * a.side);
        a.elbow.target.x = -0.25;
      }
    }
    if (state.point) head.target.y = 0.28 * Math.sign(state.point);
  }

  /* ---- reactions: short performances triggered by the visitor ---- */

  function rWave(t) {
    const k = Math.min(1, t * 4);
    armR.shoulder.target.set(-0.1, 0, 2.25 * k * armR.side);
    armR.elbow.target.z = (0.45 + Math.sin(t * 11) * 0.5) * armR.side;
    armL.shoulder.target.z = 0.78 * armL.side * k;          // the other hand on her hip
    armL.elbow.target.z = -1.75 * armL.side * k;
    head.target.z = 0.12 * k;
    state.bodyY = Math.abs(Math.sin(t * 5)) * 0.05 * k;
  }

  function rJump(t) {
    const p = Math.min(1, t / 1.1);
    const crouch = p < 0.22 ? Math.sin((p / 0.22) * Math.PI) * 0.4 : 0;
    const air = p >= 0.22 && p < 0.88 ? Math.sin(((p - 0.22) / 0.66) * Math.PI) : 0;
    state.bodyY = -crouch * 0.45;
    state.rootY = air * 0.95;
    for (const l of legs) {
      l.thigh.target.x = -crouch * 1.4 - air * 0.3;
      l.knee.target.x = crouch * 2.4 + air * 1.3;
    }
    for (const a of arms) {
      a.shoulder.target.set(0, 0, (0.3 + 2.2 * air) * a.side);
      a.elbow.target.z = 0.2 * a.side;
    }
    head.target.x = -0.2 * air;
  }

  function rCheer(t) {
    const k = Math.min(1, t * 5);
    const pump = Math.sin(t * 12) * 0.18;
    for (const a of arms) {
      a.shoulder.target.set(0, 0, (2.35 + pump * a.side) * k * a.side);
      a.elbow.target.z = 0.4 * a.side * k;
    }
    state.bodyY = Math.abs(Math.sin(t * 9)) * 0.12;
    head.target.x = -0.12 * k;
  }

  function rSpin(t) {
    const p = Math.min(1, t / 1.0);
    state.spin = p * p * (3 - 2 * p) * Math.PI * 2;
    state.bodyY = Math.sin(p * Math.PI) * 0.18;
    for (const a of arms) a.shoulder.target.set(0, 0, (0.25 + 1.25 * Math.sin(p * Math.PI)) * a.side);
  }

  function rShy(t) {
    const k = Math.min(1, t * 4);
    for (const a of arms) {                                 // hands together under her chin
      a.shoulder.target.set(-1.0 * k, 0, -0.42 * a.side * k);
      a.elbow.target.x = -1.95 * k;
    }
    head.target.x = 0.1 * k;
    head.target.z = 0.2 * k;
    state.eye = 1 - 0.5 * k;
  }

  const REACTIONS = {
    wave: { run: rWave, hold: 2.2, says: 'Hello!' },
    jump: { run: rJump, hold: 1.3, says: 'Whee!' },
    cheer: { run: rCheer, hold: 1.6, says: 'Yes!' },
    spin: { run: rSpin, hold: 1.2, says: 'Ta-da!' },
    shy: { run: rShy, hold: 1.7, says: 'Oh, hi.' },
  };
  const REACTION_ORDER = ['wave', 'jump', 'cheer', 'spin', 'shy'];
  let reactionIdx = 0;
  let reaction = null;
  let reactionT = 0;

  /* She has to be on her feet to wave: a reaction from the desk or the mat
     would swing her arms through the furniture, so those stand up first. */
  function react(name) {
    if (reduced) return '';
    const pick = REACTIONS[name] ? name : REACTION_ORDER[reactionIdx++ % REACTION_ORDER.length];
    pole.visible = false;            // no trekking pole waving over her head
    ball.visible = false;
    root.position.x = 0; root.position.z = 0;
    reaction = REACTIONS[pick];
    reactionT = 0;
    start();
    return reaction.says;
  }

  const SCRIPTS = { work, travel, hoops, dance, yoga, guide, fan: guide };

  /* ================================================================ */
  /* Where she stands                                                  */
  /* ================================================================ */

  /* What each scene needs around her, in world units (she is about 3 tall):
     how wide the shot must be, how big she may be relative to the station's
     size, and the point the shot is centred on. `deck` shrinks her platform where
     there is no set to stand on it. */
  const SHOT = {
    work: { w: 3.0, k: 1, x: 0, y: 1.5 },
    travel: { w: 3.0, k: 1, x: 0, y: 1.6 },
    hoops: { w: 5.4, k: 0.78, x: 1.0, y: 2.1 },
    dance: { w: 3.4, k: 1, x: 0, y: 1.6 },
    yoga: { w: 3.4, k: 1.08, x: 0, y: 1.45 },
    guide: { w: 2.4, k: 1, x: 0, y: 1.6, deck: 0.5 },
    fan: { w: 2.4, k: 1, x: 0, y: 1.6, deck: 0.5 },
  };
  const HOLD = { work: 13, travel: 9, hoops: 13.8, dance: 10, yoga: 9 };
  const TAN = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));

  let W = 1;
  let H = 1;
  const station = { cx: 0.5, cy: 0.5, s: 0.5, w: 0.9 };      // where the page wants her
  const shot = { cx: 0.5, cy: 0.5, ppu: 100, x: 0, y: 1.5, vx: 0 };   // where the camera has got to

  const goal = () => {
    const f = SHOT[sceneName] || SHOT.work;
    return { ppu: Math.min((station.s * f.k * H) / 3, (station.w * W) / f.w), x: f.x, y: f.y };
  };
  function snap() {
    const g = goal();
    shot.cx = station.cx; shot.cy = station.cy; shot.ppu = g.ppu; shot.x = g.x; shot.y = g.y; shot.vx = 0;
  }
  function aim(dt) {
    const g = goal();
    const k = 1 - Math.exp(-dt * 3.4);
    const before = shot.cx;
    shot.cx += (station.cx - shot.cx) * k;
    shot.cy += (station.cy - shot.cy) * k;
    shot.ppu += (g.ppu - shot.ppu) * k;
    shot.x += (g.x - shot.x) * k;
    shot.y += (g.y - shot.y) * k;
    shot.vx += ((shot.cx - before) / Math.max(dt, 1e-3) - shot.vx) * Math.min(1, dt * 8);

    const d = H / (2 * TAN * shot.ppu);
    camera.position.set(shot.x + 0.02 * d + Math.sin(t * 0.15) * 0.05 * d, shot.y + 0.1 * d, d);
    camera.lookAt(shot.x, shot.y, 0);
    camera.setViewOffset(W, H, (0.5 - shot.cx) * W, (0.5 - shot.cy) * H, W, H);
  }

  /* Her outline on screen, for the button that sits over her and her speech bubble. */
  function bounds() {
    const x = shot.cx * W + (root.position.x - shot.x) * shot.ppu;
    const top = shot.cy * H - (3.16 - shot.y + Math.min(0, body.position.y) + root.position.y) * shot.ppu;
    const foot = shot.cy * H + shot.y * shot.ppu;
    return { x, top, foot, half: 0.72 * shot.ppu };
  }

  let sceneName = 'work';
  let sceneT = 0;
  let cycle = SCENES;

  function show(name, { auto = false } = {}) {
    if (!SCRIPTS[name]) return;
    sceneName = name;
    sceneT = 0;
    reaction = null;
    state.point = 0;
    root.position.set(0, 0, 0);
    ball.visible = name === 'hoops';
    for (const h of hairParts) h.rotation.set(0, 0, 0);
    wear(name);
    for (const [key, set] of Object.entries(sets)) set.wanted = key === name ? 1 : 0;
    onScene(name, auto);
    if (reduced) settle();
  }

  const look = { x: 0, y: 0, tx: 0, ty: 0 };
  window.addEventListener('pointermove', (e) => {
    look.tx = Math.max(-1, Math.min(1, (e.clientX - shot.cx * W) / (W * 0.4)));
    look.ty = Math.max(-1, Math.min(1, (e.clientY - (shot.cy * H - 0.8 * shot.ppu)) / (H * 0.4)));
  }, { passive: true });

  let last = 0;                 // timestamp of the previous frame
  let slow = 0;                 // how long frames have been running long
  let raf = 0;
  let t = 0;
  let active = true;
  let blink = 0;
  let nextBlink = 2.5;

  function resize() {
    W = host.clientWidth || window.innerWidth;
    H = host.clientHeight || window.innerHeight;
    renderer.setSize(W, H, false);
    camera.aspect = W / Math.max(H, 1);
    snap();
    if (reduced) settle();
  }

  const ease = (j, k) => {
    j.rotation.x += (j.target.x - j.rotation.x) * k;
    j.rotation.y += (j.target.y - j.rotation.y) * k;
    j.rotation.z += (j.target.z - j.rotation.z) * k;
  };

  function step(dt) {
    t += dt;
    sceneT += dt;
    if (cycle && !reaction && !reduced && sceneT > (HOLD[sceneName] || 10)) {
      show(cycle[(cycle.indexOf(sceneName) + 1) % cycle.length], { auto: true });
    }

    rest();
    if (reaction) {
      reactionT += dt;
      reaction.run(reactionT);
      if (reactionT > reaction.hold) {
        reaction = null;
        pole.visible = sceneName === 'travel';
        ball.visible = sceneName === 'hoops';
        sceneT = 0;
      }
    } else {
      (SCRIPTS[sceneName] || work)(sceneT);
    }

    // noticing you: a lift of the brows, a wider smile, a small rise
    if (state.hover) {
      state.bodyY += 0.03;
      head.target.x -= 0.05;
      face.state.brow = 1;
    } else {
      face.state.brow = 0;
    }
    face.state.mouth = state.hover || reaction ? 'wide' : baseMouth;

    // Flying to the next spot: lean into it, arms out for balance.
    const glide = Math.min(1, Math.abs(shot.vx) * 1.5);
    if (glide > 0.08 && !reaction) {
      for (const a of arms) a.shoulder.target.z += (1.2 * a.side - a.shoulder.target.z) * glide * 0.8;
    }
    deck.rotation.z += (-Math.max(-0.2, Math.min(0.2, shot.vx * 0.32)) - deck.rotation.z) * Math.min(1, dt * 7);

    // Her head turns toward the reader, a neck's worth and no more. This has to go
    // into the target before easing: added afterwards it piles up frame on frame
    // and swings her into profile, where a drawn face stops working.
    const away = root.rotation.y + hips.rotation.y + torso.rotation.y;
    const mind = state.eye === 0 ? 0 : 1;           // eyes shut: leave her be
    const neckTurn = head.target.y + look.x * 0.42 * mind - away * 0.6;
    head.target.y = Math.max(-0.6, Math.min(0.6, Math.max(-0.5 - away, Math.min(0.5 - away, neckTurn))));
    head.target.x += look.y * 0.16 * mind;

    const k = 1 - Math.exp(-dt * 13);
    for (const j of [hips, torso, neck, head]) ease(j, k);
    for (const a of arms) { ease(a.shoulder, k); ease(a.elbow, k); ease(a.hand, k); }
    for (const l of legs) { ease(l.thigh, k); ease(l.knee, k); ease(l.ankle, k); }

    body.position.y += (state.bodyY - body.position.y) * k;
    body.position.x += (state.bodyX - body.position.x) * k;
    root.position.y += (state.rootY - root.position.y) * k;
    head.position.x += (state.headX - head.position.x) * k;
    chest.scale.y += (state.breathe - chest.scale.y) * k;

    look.x += (look.tx - look.x) * Math.min(1, dt * 6);
    look.y += (look.ty - look.y) * Math.min(1, dt * 6);
    root.rotation.y += ((look.x * (state.eye === 0 ? 0 : 0.16) + state.spin) - root.rotation.y) * Math.min(1, dt * 7);
    blink -= dt;
    if (blink < -0.12 && t > nextBlink) { blink = 0.17; nextBlink = t + 2.4 + Math.random() * 4; }
    // Eased rather than switched, so a lid closes and opens instead of snapping.
    const lid = blink > 0 ? Math.sin((blink / 0.17) * Math.PI) : 0;

    // The head already turns toward the cursor; the irises take the rest of the
    // way, which is the difference between facing you and looking at you.
    face.state.lookX = Math.max(-0.75, Math.min(0.75, look.x * 0.75));
    face.state.lookY = Math.max(-1, Math.min(1, look.y * 0.9 + state.gazeY));
    face.state.blink = Math.max(lid, 1 - state.eye);
    face.commit();

    for (const set of Object.values(sets)) {
      const s = set.group.scale.x;
      const next = s + ((set.wanted ? 1 : 0) - s) * Math.min(1, dt * 6);
      set.group.scale.setScalar(Math.max(0.001, next));
      set.group.visible = next > 0.02;
      if (set.group.visible) set.tick(t, set.group);
    }

    const wide = (SHOT[sceneName] || SHOT.work).deck || 1;
    const dk = cloud.scale.x + (wide - cloud.scale.x) * Math.min(1, dt * 5);
    cloud.scale.set(dk, 0.4 + 0.6 * dk, dk);
    for (const m of puffs) {
      const { r, flat, seed } = m.userData;
      const b = r * (1 + Math.sin(t * 1.1 + seed) * 0.035);        // the cloud breathes
      m.scale.set(b, b * flat, b);
    }
    aim(dt);
  }

  /* While she stands up for a reaction the desk or mat drops away, and comes back after. */
  function furniture() {
    for (const key of ['work', 'yoga', 'hoops']) sets[key].wanted = key === sceneName && !reaction ? 1 : 0;
  }

  let onFrame = () => {};
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = (now - last) / 1000;
    last = now;
    // Her canvas is the whole window. If this machine cannot keep up at full
    // sharpness, trade sharpness for smoothness, once or twice.
    slow = dt > 0.024 && dt < 0.2 ? slow + 1 : Math.max(0, slow - 2);
    if (slow > 50 && renderer.getPixelRatio() > 1) {
      slow = 0;
      renderer.setPixelRatio(Math.max(1, renderer.getPixelRatio() - 0.4));
      renderer.setSize(W, H, false);
    }
    furniture();
    step(Math.min(0.05, dt));
    renderer.render(scene, camera);
    onFrame(bounds());
  }

  function settle() {
    snap();
    for (let i = 0; i < 110; i++) step(1 / 60);
    snap(); aim(0);
    renderer.render(scene, camera);
    onFrame(bounds());
  }

  function start() { if (!raf && active && !reduced && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; }

  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else start(); });
  window.addEventListener('resize', resize);

  resize();
  show('work');
  start();

  return {
    play: show,
    react,
    current: () => sceneName,
    bounds,
    /* Which scenes she drifts through on her own; null holds the current one. */
    cycle(list) { cycle = list; },
    /* cx, cy: centre of the shot as a fraction of the viewport. s: her height as a
       fraction of the viewport's. w: the most width the shot may take. */
    place(next, { jump = false } = {}) {
      Object.assign(station, next);
      if (jump || reduced) snap();
      if (reduced) settle();
    },
    hover(on) { state.hover = on ? 1 : 0; },
    prize(on) { bow.visible = on; if (reduced) settle(); },
    point(dir) { state.point = dir; if (reduced) settle(); },
    onFrame(fn) { onFrame = fn; fn(bounds()); },
    /* Off screen means off: no frames are drawn while she is hidden. */
    setActive(on) { active = on; if (on) { start(); if (reduced) settle(); } else stop(); },
  };
}
