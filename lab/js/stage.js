/* The two WebGL views, on one renderer so the browser only ever holds one context.

   Scene A: a bright studio floor. Work comes in at the centre, travels out as a
   printed docket carrying the actual request, lands on the desk for that task,
   and returns carrying the verdict. A person stands on a raised lane and waves
   when the gate hands them a case.

   Scene B: every run of one task as a lane, with retries drawn as back-edges.

   Model: RobotExpressive by Tomás Laulhé, CC0, modified by Don McCurdy (three.js). */

import * as THREE from 'three';
import { GLTFLoader } from '../../vendor/three-addons/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from '../../vendor/three-addons/utils/SkeletonUtils.js';
import { EffectComposer } from '../../vendor/three-addons/postprocessing/EffectComposer.js';
import { RenderPass } from '../../vendor/three-addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from '../../vendor/three-addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from '../../vendor/three-addons/postprocessing/OutputPass.js';
import { held, handedOff, shortAgent } from './data.js';

const KIND_Y = { thought: 0.0, tool_call: 0.34, message: -0.34, escalate: 0.78 };

const INK = '#1b1a2e';
const INK_FAINT = '#8a86a3';
const CARD = '#ffffff';
const EDGE = { out: '#cfc8bb', good: '#0f9d78', bad: '#e2543f', hand: '#7b4fe0' };

function cssColor(name, fallback) {
  const raw = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  try { return new THREE.Color(raw || fallback); } catch { return new THREE.Color(fallback); }
}

export function palette() {
  return {
    flow: cssColor('--ok', '#0f9d78'),
    fault: cssColor('--bad', '#e2543f'),
    hand: cssColor('--human', '#7b4fe0'),
    muted: cssColor('--ink-soft', '#55526e'),
    rule: cssColor('--rule-strong', '#cfc8bb'),
    paper: cssColor('--paper', '#faf7f2'),
  };
}

/* ------------------------------------------------------------------ */
/* Renderer, bloom, robot model                                        */
/* ------------------------------------------------------------------ */

export function createRenderer() {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch { return null; }
  if (!renderer || !renderer.getContext()) return null;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  return renderer;
}

/** A light scene needs only a whisper of bloom: enough to make the rims glow. */
export function makeComposer(renderer, scene, camera, strength = 0.16) {
  const size = new THREE.Vector2(1, 1);
  renderer.getSize(size);
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new UnrealBloomPass(size, strength, 0.5, 0.75));
  composer.addPass(new OutputPass());
  return composer;
}

let robotCache = null;

/** Load the robot once. Every view clones it; a failure just means no robots. */
export async function loadRobot(url = '../assets/models/RobotExpressive.glb') {
  if (robotCache !== null) return robotCache;
  try {
    robotCache = await new GLTFLoader().loadAsync(url);
  } catch {
    robotCache = false;
  }
  return robotCache;
}

/** One robot: cloned skeleton, its own mixer, and a way to ask for a reaction. */
function makeRobot(gltf, { scale = 0.4, colour = null } = {}) {
  const root = cloneSkinned(gltf.scene);
  root.scale.setScalar(scale);
  root.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true;
    if (o.material) {
      o.material = o.material.clone();
      o.material.metalness = 0.25;
      o.material.roughness = 0.55;
      if (colour && o.material.color) o.material.color.lerp(colour, 0.35);
      if (o.material.emissive) {
        o.material.emissive = (colour || new THREE.Color('#ffffff')).clone();
        o.material.emissiveIntensity = 0.06;
      }
    }
  });

  const mixer = new THREE.AnimationMixer(root);
  const byName = new Map(gltf.animations.map((c) => [c.name, c]));
  const pick = (...names) => names.map((n) => byName.get(n)).find(Boolean) || gltf.animations[0];

  const idleClip = pick('Idle', 'Standing');
  let current = idleClip ? mixer.clipAction(idleClip) : null;
  current?.play();
  let busy = 0;

  function react(kind) {
    const clip = pick(
      kind === 'good' ? 'ThumbsUp' : kind === 'bad' ? 'No' : kind === 'wave' ? 'Wave' : 'Yes',
      'Yes', 'Idle',
    );
    if (!clip || !current) return;
    const next = mixer.clipAction(clip);
    next.reset();
    next.setLoop(THREE.LoopOnce, 1);
    next.clampWhenFinished = true;
    current.crossFadeTo(next, 0.2, false);
    next.play();
    current = next;
    busy = clip.duration;
  }

  function update(dt) {
    mixer.update(dt);
    if (busy > 0) {
      busy -= dt;
      if (busy <= 0 && idleClip) {
        const idle = mixer.clipAction(idleClip);
        idle.reset();
        idle.setLoop(THREE.LoopRepeat, Infinity);
        current.crossFadeTo(idle, 0.3, false);
        idle.play();
        current = idle;
      }
    }
  }

  return { root, update, react };
}

/* ------------------------------------------------------------------ */
/* The dockets: a card that carries the real request through the scene  */
/* ------------------------------------------------------------------ */

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  if (ctx.roundRect) { ctx.roundRect(x, y, w, h, r); return; }
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Lay out up to `lines` lines of text, breaking on words and ellipsing the rest. */
function wrapText(ctx, text, x, y, maxWidth, lineHeight, lines = 2) {
  const words = String(text).split(/\s+/);
  let line = '';
  let row = 0;
  for (let i = 0; i < words.length; i++) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width > maxWidth && line) {
      if (row === lines - 1) { ctx.fillText(`${line}…`, x, y + row * lineHeight); return; }
      ctx.fillText(line, x, y + row * lineHeight);
      row += 1;
      line = words[i];
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, y + row * lineHeight);
}

const VERDICT = { good: 'finished correctly', bad: 'got it wrong', hand: 'asked a person' };

function paintDocket(ticket, { title, agent, state }) {
  const { ctx, canvas } = ticket;
  const w = canvas.width;
  const h = canvas.height;
  const edge = EDGE[state] || EDGE.out;

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = CARD;
  roundRect(ctx, 5, 5, w - 10, h - 10, 14);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = edge;
  ctx.stroke();

  ctx.fillStyle = edge;                                   // coloured spine
  roundRect(ctx, 5, 5, 16, h - 10, 8);
  ctx.fill();

  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = INK_FAINT;
  ctx.font = '600 18px "IBM Plex Mono", ui-monospace, monospace';
  ctx.fillText(agent, 36, 36);

  ctx.fillStyle = INK;
  ctx.font = '500 22px "IBM Plex Sans", system-ui, sans-serif';
  wrapText(ctx, title, 36, 70, w - 56, 27, 2);

  if (VERDICT[state]) {
    ctx.fillStyle = edge;
    ctx.font = '600 18px "IBM Plex Sans", system-ui, sans-serif';
    ctx.fillText(VERDICT[state], 36, h - 20);
  }
  ticket.tex.needsUpdate = true;
}

function makeDocketPool(scene, size) {
  const geo = new THREE.PlaneGeometry(1.0, 0.45);
  const pool = [];
  for (let i = 0; i < size; i++) {
    const canvas = document.createElement('canvas');
    canvas.width = 320;
    canvas.height = 144;
    const tex = new THREE.CanvasTexture(canvas);
    if ('colorSpace' in tex) tex.colorSpace = THREE.SRGBColorSpace;
    const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
      map: tex, transparent: true, side: THREE.DoubleSide, depthWrite: false,
    }));
    mesh.visible = false;
    mesh.renderOrder = 2;
    scene.add(mesh);
    pool.push({ mesh, canvas, ctx: canvas.getContext('2d'), tex });
  }
  return pool;
}

/* ------------------------------------------------------------------ */
/* Shared furniture                                                    */
/* ------------------------------------------------------------------ */

function buildFloor(scene, pal, radius = 9) {
  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(radius, 64),
    new THREE.MeshStandardMaterial({ color: 0xfffdfa, roughness: 0.92, metalness: 0.0 }),
  );
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = -0.02;
  disc.receiveShadow = true;
  scene.add(disc);

  const grid = new THREE.PolarGridHelper(radius, 12, 6, 72, pal.rule, pal.rule);
  grid.material.transparent = true;
  grid.material.opacity = 0.5;
  scene.add(grid);
}

function buildLights(scene) {
  scene.add(new THREE.HemisphereLight(0xffffff, 0xe6ded0, 1.5));

  const key = new THREE.DirectionalLight(0xffffff, 1.9);
  key.position.set(5, 10, 6);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 30;
  key.shadow.camera.left = -10;
  key.shadow.camera.right = 10;
  key.shadow.camera.top = 10;
  key.shadow.camera.bottom = -10;
  key.shadow.bias = -0.0015;
  scene.add(key);

  const fill = new THREE.DirectionalLight(0xfff4e6, 0.5);
  fill.position.set(-6, 4, -5);
  scene.add(fill);
}

/** A desk pad whose rim lights up to say how the last run on it ended. */
function buildPad(pal, radius = 1.0) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius * 1.05, 0.16, 48),
    new THREE.MeshStandardMaterial({ color: 0xf2ece1, roughness: 0.7, metalness: 0.05 }),
  );
  base.position.y = 0.08;
  base.receiveShadow = true;
  base.castShadow = true;
  g.add(base);

  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 1.02, 0.038, 10, 60),
    new THREE.MeshStandardMaterial({
      color: pal.rule, emissive: pal.rule.clone(), emissiveIntensity: 0.35,
      roughness: 0.35, metalness: 0.1,
    }),
  );
  rim.rotation.x = -Math.PI / 2;
  rim.position.y = 0.17;
  g.add(rim);
  return { group: g, rim };
}

function orbit(host, state) {
  let dragging = false, lastX = 0, lastY = 0;
  const down = (e) => { dragging = true; lastX = e.clientX; lastY = e.clientY; host.setPointerCapture?.(e.pointerId); };
  const move = (e) => {
    if (!dragging) return;
    state.az -= (e.clientX - lastX) * 0.006;
    state.el = Math.max(0.12, Math.min(1.1, state.el + (e.clientY - lastY) * 0.004));
    lastX = e.clientX; lastY = e.clientY;
  };
  const up = () => { dragging = false; };
  const pairs = [['pointerdown', down], ['pointermove', move], ['pointerup', up], ['pointercancel', up], ['pointerleave', up]];
  for (const [ev, fn] of pairs) host.addEventListener(ev, fn);
  return () => { for (const [ev, fn] of pairs) host.removeEventListener(ev, fn); };
}

/* ------------------------------------------------------------------ */
/* Scene A: the live sweep                                             */
/* ------------------------------------------------------------------ */

export function sweepScene(db, host, onTally, gltf) {
  const pal = palette();
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(pal.paper.getHex(), 15, 30);
  const camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 100);
  const cam = { az: 0.75, el: 0.34, r: 12.6 };
  const stopOrbit = orbit(host, cam);

  buildLights(scene);
  buildFloor(scene, pal);

  const robots = [];
  const addRobot = (position, facing, colour) => {
    if (!gltf) return null;
    const r = makeRobot(gltf, { colour });
    r.root.position.copy(position);
    r.root.lookAt(facing);
    scene.add(r.root);
    robots.push(r);
    return r;
  };

  const corePad = buildPad(pal, 1.15);
  scene.add(corePad.group);
  corePad.rim.material.emissive.copy(pal.flow);
  corePad.rim.material.emissiveIntensity = 1.1;
  addRobot(new THREE.Vector3(0, 0.16, 0), new THREE.Vector3(0, 0.16, 8), pal.flow);

  // One desk per task reads well for a small suite. Past eight tasks a desk per
  // task would mean a crowd of robots, so group by category instead.
  const taskIds = db.taskIds.length ? db.taskIds : [...db.runsByTask.keys()];
  const byCategory = taskIds.length > 8;
  const categoryOf = (id) => db.tasksById.get(id)?.category || 'other';
  const keyOf = (run) => (byCategory ? categoryOf(run.task_id) : run.task_id);
  const keys = byCategory ? [...new Set(taskIds.map(categoryOf))].sort() : taskIds;
  const labelOf = (key) => (byCategory
    ? `${String(key).replace(/_/g, ' ')} tasks`
    : (db.tasksById.get(key)?.title || key));

  const R = 4.6;
  const nodes = new Map();
  const pads = new Map();
  keys.forEach((key, i) => {
    const a = (i / Math.max(keys.length, 1)) * Math.PI * 2 + 0.4;
    const pos = new THREE.Vector3(Math.cos(a) * R, 0, Math.sin(a) * R);
    nodes.set(key, pos.clone().setY(0.9));
    const pad = buildPad(pal, 0.85);
    pad.group.position.copy(pos);
    scene.add(pad.group);
    pads.set(key, {
      ...pad, flash: 0, colour: pal.rule.clone(),
      robot: addRobot(pos.clone().setY(0.16), new THREE.Vector3(0, 0.16, 0), pal.muted),
    });
  });

  // The human lane: set apart, lifted, on a column so it reads as a platform.
  const humanPos = new THREE.Vector3(0, 2.6, -6.4);
  const humanPad = buildPad(pal, 0.95);
  humanPad.group.position.set(humanPos.x, 1.9, humanPos.z);
  humanPad.rim.material.emissive.copy(pal.hand);
  humanPad.rim.material.emissiveIntensity = 1.0;
  scene.add(humanPad.group);
  const humanRobot = addRobot(
    new THREE.Vector3(humanPos.x, 2.06, humanPos.z),
    new THREE.Vector3(0, 2.06, 0), pal.hand,
  );
  const column = new THREE.Mesh(
    new THREE.CylinderGeometry(0.17, 0.22, 1.9, 18),
    new THREE.MeshStandardMaterial({ color: 0xe9e2d5, roughness: 0.7, metalness: 0.05 }),
  );
  column.position.set(humanPos.x, 0.95, humanPos.z);
  column.castShadow = true;
  scene.add(column);

  const edgePts = [];
  for (const pos of nodes.values()) edgePts.push(new THREE.Vector3(0, 0.3, 0), pos.clone().setY(0.3));
  edgePts.push(new THREE.Vector3(0, 0.3, 0), new THREE.Vector3(humanPos.x, 2.1, humanPos.z));
  scene.add(new THREE.LineSegments(
    new THREE.BufferGeometry().setFromPoints(edgePts),
    new THREE.LineBasicMaterial({ color: pal.rule, transparent: true, opacity: 0.65 }),
  ));

  const runs = db.ordered;
  const ORIGIN = new THREE.Vector3(0, 0.8, 0);
  const HAND_END = new THREE.Vector3(humanPos.x, 2.3, humanPos.z);
  const TRAVEL = 1.5;
  // Keep one pass over the runs near a minute, and the number of dockets in the
  // air small enough that each one stays readable.
  const SLOT = Math.max(0.075, Math.min(0.3, 60 / Math.max(runs.length, 1)));
  const total = runs.length * SLOT + TRAVEL * 2 + 1.4;

  const flight = runs.map((run, i) => ({
    run,
    start: i * SLOT,
    target: nodes.get(keyOf(run)) || ORIGIN.clone(),
    good: held(run),
    hand: handedOff(run),
    title: db.tasksById.get(run.task_id)?.title || run.task_id,
    agent: shortAgent(run.agent_id),
    counted: false,
    ticket: null,
    phase: null,
  }));

  const pool = makeDocketPool(scene, Math.min(64, Math.ceil((TRAVEL * 2) / SLOT) + 6));
  const free = pool.map((_, i) => i);

  let clock = 0;
  const tally = { pass: 0, fail: 0, hand: 0, done: 0 };
  const tmpFrom = new THREE.Vector3(), tmpTo = new THREE.Vector3();

  function releaseTicket(f) {
    if (f.ticket == null) return;
    pool[f.ticket].mesh.visible = false;
    free.push(f.ticket);
    f.ticket = null;
    f.phase = null;
  }

  function resetTally() {
    tally.pass = tally.fail = tally.hand = tally.done = 0;
    for (const f of flight) { f.counted = false; releaseTicket(f); }
    onTally?.(tally, total, clock);
  }

  function update(dt, speed = 1) {
    clock += dt * speed;
    if (clock > total) { clock = 0; resetTally(); }

    for (let i = 0; i < flight.length; i++) {
      const f = flight[i];
      const local = clock - f.start;

      if (local < 0 || local > TRAVEL * 2) { releaseTicket(f); continue; }

      const outbound = local <= TRAVEL;
      const wanted = outbound ? 'out' : (f.hand ? 'hand' : (f.good ? 'good' : 'bad'));

      if (f.ticket == null) {
        if (!free.length) continue;                 // more in the air than cards; skip this one
        f.ticket = free.pop();
        f.phase = null;
        pool[f.ticket].mesh.visible = true;
      }
      const ticket = pool[f.ticket];
      if (f.phase !== wanted) {
        paintDocket(ticket, { title: f.title, agent: f.agent, state: wanted });
        f.phase = wanted;
      }

      const p = outbound ? local / TRAVEL : (local - TRAVEL) / TRAVEL;
      const ease = p * p * (3 - 2 * p);
      if (outbound) { tmpFrom.copy(ORIGIN); tmpTo.copy(f.target); }
      else { tmpFrom.copy(f.target); tmpTo.copy(f.hand ? HAND_END : ORIGIN); }

      const lift = Math.sin(p * Math.PI) * 0.85;
      ticket.mesh.position.set(
        tmpFrom.x + (tmpTo.x - tmpFrom.x) * ease,
        tmpFrom.y + (tmpTo.y - tmpFrom.y) * ease + lift + 0.12,
        tmpFrom.z + (tmpTo.z - tmpFrom.z) * ease,
      );
      ticket.mesh.quaternion.copy(camera.quaternion);   // always face the reader

      if (!f.counted && !outbound) {
        f.counted = true;
        tally.done += 1;
        const pad = pads.get(keyOf(f.run));
        if (f.hand) {
          tally.hand += 1;
          humanRobot?.react('wave');
          if (pad) { pad.flash = 1; pad.colour.copy(pal.hand); }
        } else if (f.good) {
          tally.pass += 1;
          pad?.robot?.react('good');
          if (pad) { pad.flash = 1; pad.colour.copy(pal.flow); }
        } else {
          tally.fail += 1;
          pad?.robot?.react('bad');
          if (pad) { pad.flash = 1; pad.colour.copy(pal.fault); }
        }
        onTally?.(tally, total, clock);
      }
    }

    for (const pad of pads.values()) {
      if (pad.flash > 0) {
        pad.flash = Math.max(0, pad.flash - dt * 1.3);
        pad.rim.material.emissive.copy(pal.rule).lerp(pad.colour, pad.flash);
        pad.rim.material.emissiveIntensity = 0.35 + pad.flash * 2.0;
      }
    }
    corePad.group.rotation.y += dt * 0.35;
    for (const r of robots) r.update(dt);

    cam.az += dt * 0.025;
    camera.position.set(
      Math.cos(cam.az) * Math.cos(cam.el) * cam.r,
      Math.sin(cam.el) * cam.r + 1.6,
      Math.sin(cam.az) * Math.cos(cam.el) * cam.r,
    );
    camera.lookAt(0, 1.1, 0);
  }

  function labels() {
    const out = [...nodes].map(([key, pos]) => (
      { pos: pos.clone().setY(2.2), html: `<b>${escapeHtml(labelOf(key))}</b>` }
    ));
    out.push({ pos: new THREE.Vector3(humanPos.x, 3.5, humanPos.z), html: 'a person takes over' });
    out.push({ pos: new THREE.Vector3(0, 2.5, 0), html: 'work comes in here' });
    return out;
  }

  resetTally();
  return { scene, camera, update, labels, dispose() { stopOrbit(); disposeTree(scene); } };
}

/* ------------------------------------------------------------------ */
/* Scene B: trajectories for one task                                  */
/* ------------------------------------------------------------------ */

export function trajectoryScene(db, host, taskId, onPick) {
  const pal = palette();
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(pal.paper.getHex(), 17, 34);
  const camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 100);
  const cam = { az: 1.05, el: 0.42, r: 12.8 };
  const stopOrbit = orbit(host, cam);

  scene.add(new THREE.HemisphereLight(0xffffff, 0xe6ded0, 1.3));
  const key = new THREE.DirectionalLight(0xffffff, 1.1);
  key.position.set(4, 8, 6);
  scene.add(key);

  const runs = (db.runsByTask.get(taskId) || []).slice()
    .sort((a, b) => String(a.agent_id).localeCompare(String(b.agent_id)) || (a.trial_index - b.trial_index));

  const maxSteps = Math.max(2, ...runs.map((r) => (r.steps?.length || 0)));
  const xAt = (i) => (i / (maxSteps - 1)) * 8 - 4;
  const zAt = (lane) => (lane - (runs.length - 1) / 2) * 0.78;

  const lanes = [];
  const bead = new THREE.SphereGeometry(0.075, 12, 10);

  runs.forEach((run, lane) => {
    const steps = run.steps || [];
    const z = zAt(lane);
    const colour = handedOff(run) ? pal.hand : (held(run) ? pal.flow : pal.fault);

    const pts = steps.map((s, i) => new THREE.Vector3(xAt(i), KIND_Y[s.kind] ?? 0, z));
    if (pts.length < 2) pts.push(new THREE.Vector3(xAt(0) + 0.01, 0, z));

    scene.add(new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({ color: colour, transparent: true, opacity: 0.85 }),
    ));

    pts.forEach((p, i) => {
      const s = steps[i];
      const bad = s?.tool_call && s.tool_call.ok === false;
      const c = bad ? pal.fault : (s?.kind === 'escalate' ? pal.hand : colour);
      const mesh = new THREE.Mesh(bead, new THREE.MeshStandardMaterial({
        color: c, emissive: c.clone(), emissiveIntensity: bad ? 1.1 : 0.45, roughness: 0.45,
      }));
      mesh.position.copy(p);
      if (s?.kind === 'tool_call') mesh.scale.setScalar(1.35);
      scene.add(mesh);
    });

    steps.forEach((s, i) => {
      if (s.retry_of == null || !pts[s.retry_of] || !pts[i]) return;
      const a = pts[s.retry_of], b = pts[i];
      const curve = new THREE.QuadraticBezierCurve3(
        b.clone(),
        new THREE.Vector3((a.x + b.x) / 2, Math.max(a.y, b.y) + 0.9, z),
        a.clone(),
      );
      scene.add(new THREE.Mesh(
        new THREE.TubeGeometry(curve, 24, 0.022, 6, false),
        new THREE.MeshStandardMaterial({ color: pal.fault, emissive: pal.fault.clone(), emissiveIntensity: 0.8, roughness: 0.4 }),
      ));
    });

    lanes.push({ run, z, mid: new THREE.Vector3(0, 0, z) });
  });

  function onClick(e) {
    if (!lanes.length) return;
    const rect = host.getBoundingClientRect();
    const mx = e.clientX - rect.left, my = e.clientY - rect.top;
    let best = null, bestD = Infinity;
    for (const lane of lanes) {
      const v = lane.mid.clone().project(camera);
      const sx = (v.x * 0.5 + 0.5) * rect.width;
      const sy = (-v.y * 0.5 + 0.5) * rect.height;
      const d = (sx - mx) ** 2 + (sy - my) ** 2;
      if (d < bestD) { bestD = d; best = lane; }
    }
    if (best) onPick?.(best.run);
  }
  host.addEventListener('click', onClick);

  function update(dt) {
    cam.az += dt * 0.025;
    camera.position.set(
      Math.cos(cam.az) * Math.cos(cam.el) * cam.r,
      Math.sin(cam.el) * cam.r + 1.4,
      Math.sin(cam.az) * Math.cos(cam.el) * cam.r,
    );
    camera.lookAt(0, 0, 0);
  }

  function labels() {
    const out = lanes.map((lane) => ({
      pos: new THREE.Vector3(-4.8, KIND_Y.thought, lane.z),
      html: `${escapeHtml(shortAgent(lane.run.agent_id))} <b>#${lane.run.trial_index}</b>`,
    }));
    if (maxSteps > 1) out.push({ pos: new THREE.Vector3(0, -1.6, 0), html: `step 1 to ${maxSteps}` });
    return out;
  }

  return {
    scene, camera, update, labels,
    dispose() { stopOrbit(); host.removeEventListener('click', onClick); disposeTree(scene); },
  };
}

/* ------------------------------------------------------------------ */

function disposeTree(root) {
  root.traverse((o) => {
    o.geometry?.dispose?.();
    const m = o.material;
    if (Array.isArray(m)) m.forEach((x) => { x.map?.dispose?.(); x.dispose?.(); });
    else { m?.map?.dispose?.(); m?.dispose?.(); }
  });
}

export function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}
