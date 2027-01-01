/* The engine behind every project page.

   A page is a row of stops. Each has a card (real text in the HTML) and a place
   in the 3D world. Scrolling flies the camera from one place to the next while
   the robot rolls along; each place can also be hovered, pressed and dragged.

   A page calls createWorld({ stops }) with one entry per <section class="stop">:
     at        where the place is in the world
     size      [width, height] the camera must fit, in world units
     yaw,pitch where the camera looks from, in degrees
     robot     [x, y, z, turn] where the robot waits, or null to hide it
     build     (place, world) => { enter, leave, tick, spin }  */

import * as THREE from 'three';
import { INK, repaint, robot as makeRobot } from './kit.js';

const params = new URLSearchParams(location.search);
export const still = params.has('still') || matchMedia('(prefers-reduced-motion: reduce)').matches;
const gsap = window.gsap;

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ease = (t) => t * t * t * (t * (t * 6 - 15) + 10);
const mix = (a, b, t) => a + (b - a) * t;

/** Animate, unless this visitor asked for stillness: then arrive at once. */
export function go(target, vars) {
  if (!still) return gsap.to(target, vars);
  const { duration, delay, ease: _e, stagger, onStart, onComplete, onUpdate, overwrite, yoyo, repeat, ...end } = vars;
  if (repeat) return null;
  gsap.set(target, end); onUpdate?.(); onComplete?.(); wake();
  return null;
}
export const later = (s, fn) => (still ? (fn(), null) : gsap.delayedCall(s, fn));

let wakeFor = 60;
const wake = () => { wakeFor = 40; };

export async function createWorld({ stops, robot: robotLook = {}, onReady = () => {} }) {
  const $ = (s, r = document) => r.querySelector(s);
  const sections = [...document.querySelectorAll('.stop')];
  const cards = sections.map((s) => $('.card', s));
  buildRail(sections);

  // Words are drawn into textures, so wait (briefly) for the page's own fonts.
  const letters = Promise.all(['700 40px Cabin', '600 40px Cabin', '500 30px Cabin', '400 30px Cabin'].map((f) => document.fonts.load(f)));
  const late = await Promise.race([letters.then(() => false, () => false), new Promise((r) => { setTimeout(r, 1800, true); })]);
  if (late) letters.then(() => { repaint(); wake(); }, () => {});

  const canvas = $('#gl');
  let renderer = null;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch { /* no 3D here */ }
  if (!renderer?.getContext()) { document.body.classList.add('flat'); const p = document.createElement('p'); p.className = 'aside'; p.textContent = 'This browser can’t show the 3D version, so here it is in words.'; sections[0].querySelector('.row')?.before(p); tour(sections, () => 0); return null; }

  let ratio = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(ratio);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, 0.5, 400);
  const air = new THREE.HemisphereLight('#ffffff', '#e9e2f4', 1.7);
  scene.add(air);
  const sun = new THREE.DirectionalLight('#fff4e6', 2.1);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536); sun.shadow.radius = 2; sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 60 });
  scene.add(sun, sun.target);
  /* by day the sun; after dark (js/theme.js) the same places by moonlight */
  const light = () => {
    const dark = document.documentElement.dataset.theme === 'dark';
    air.color.set(dark ? '#d5d6ff' : '#ffffff'); air.groundColor.set(dark ? '#8d86c4' : '#e9e2f4'); air.intensity = dark ? 1.45 : 1.7;
    sun.color.set(dark ? '#eeeaff' : '#fff4e6'); sun.intensity = dark ? 1.75 : 2.1;
    repaint(true); wake();
  };
  light(); window.addEventListener('themechange', light);

  const world = { scene, camera, THREE, still, go, later, wake, stops: [], pointer: new THREE.Vector2(9, 9), time: 0, active: 0 };

  /* ---- places ---- */
  stops.forEach((s, i) => {
    const place = new THREE.Group();
    place.position.set(...s.at);
    scene.add(place);
    const picks = [];
    const st = { ...s, i, place, picks, pose: null };
    place.list = picks;
    /** Make something answer to the mouse: a note, a press, or both. */
    place.pick = (obj, tip, press) => { obj.userData.tip = tip; obj.userData.press = press; picks.push(obj); return obj; };
    st.api = s.build?.(place, { ...world, card: cards[i] }) || {};
    world.stops.push(st);
  });
  const bot = makeRobot(scene, [0, 0, 0], robotLook);
  world.bot = bot;
  bot.userData.press = () => { bot.hop(); bot.mood('oh'); later(0.7, () => bot.mood('smile')); };

  const faces = [];
  scene.traverse((o) => { if (o.userData.face) faces.push(o); });

  /* ---- fitting each place beside (or above) its card ---- */
  let W = 1; let H = 1;
  function layout() {
    W = window.innerWidth; H = window.innerHeight;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    const wide = W >= 900 || W / H > 1.25;
    document.body.classList.toggle('wide', wide);
    const barH = 74;
    world.stops.forEach((st, i) => {
      const c = cards[i].getBoundingClientRect();
      const free = wide
        ? { l: Math.min(c.width + W * 0.05 + 12, W * 0.56), r: W - 54, t: H < 520 ? 12 : barH * 0.7, b: H - 14 }
        : { l: 10, r: W - 10, t: barH + 6, b: H - c.height - 30 };
      const fw = Math.max(60, free.r - free.l); const fh = Math.max(60, free.b - free.t);
      const ppu = Math.min((fw * 0.96) / st.size[0], (fh * 0.94) / st.size[1]);
      const dist = H / (2 * Math.tan((camera.fov * Math.PI) / 360) * ppu);
      const yaw = ((st.yaw || 0) * Math.PI) / 180; const pitch = ((st.pitch ?? 12) * Math.PI) / 180;
      const aim = new THREE.Vector3(...st.at).add(new THREE.Vector3(...(st.aim || [0, 0, 0])));
      const dir = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
      st.pose = { aim, dir, dist, ox: (free.l + free.r) / 2 - W / 2, oy: (free.t + free.b) / 2 - H / 2 };
    });
    wake();
  }

  /* ---- where the reader is: 2 means "at the third stop", 2.4 "leaving it" ---- */
  let marks = [];
  const measure = () => { marks = sections.map((s) => ({ top: s.offsetTop, h: s.offsetHeight })); };
  function progress() {
    const y = window.scrollY;
    for (let i = marks.length - 1; i >= 0; i -= 1) {
      if (y >= marks[i].top - 1) {
        const end = marks[i].top + marks[i].h - H;
        if (i === marks.length - 1) return i;
        return i + clamp((y - end) / Math.max(1, marks[i + 1].top - end));
      }
    }
    return 0;
  }

  /* ---- mouse, finger ---- */
  const ray = new THREE.Raycaster();
  const tip = $('#tip');
  let hot = null; let dragging = null; let spun = 0;
  const outside = (e) => !(e.target instanceof Element) || !e.target.closest('.card, .bar, .rail, .th, a, button, input, select');
  const ndc = (e) => world.pointer.set((e.clientX / W) * 2 - 1, -(e.clientY / H) * 2 + 1);
  function hit() {
    const st = world.stops[world.active];
    ray.setFromCamera(world.pointer, camera);
    const list = [...st.picks, bot].filter((o) => o.visible);
    const found = ray.intersectObjects(list, true)[0];
    if (!found) return null;
    let o = found.object;
    while (o && o.userData.tip === undefined && !o.userData.press) o = o.parent;
    return o && { o, id: found.instanceId, at: found.point };
  }
  const noteOf = (h) => (typeof h?.o.userData.tip === 'function' ? h.o.userData.tip(h.id) : h?.o.userData.tip);
  function note(text, x, y) {
    if (!text) { tip.hidden = true; return; }
    tip.hidden = false;
    if (tip.dataset.t !== text) { tip.dataset.t = text; tip.replaceChildren(...text.split('\n').map((l, i) => { const p = document.createElement(i ? 'span' : 'b'); p.textContent = l; return p; })); }
    const w = tip.offsetWidth; const h = tip.offsetHeight;
    const top = y - h - 18 > 6 ? y - h - 18 : Math.min(H - h - 6, y + 22);
    tip.style.transform = `translate(${Math.round(clamp(x - w / 2, 8, W - w - 8))}px, ${Math.round(top)}px)`;
  }
  let mouse = null; let down = null;
  window.addEventListener('pointermove', (e) => {
    wake();
    if (dragging) { const dx = e.clientX - dragging.x; dragging.x = e.clientX; dragging.moved += Math.abs(dx); spun = dx * 0.0075; return; }
    if (e.pointerType !== 'mouse') return;
    ndc(e); mouse = outside(e) ? { x: e.clientX, y: e.clientY } : null;
    if (!mouse) { hot = null; note(''); document.body.style.cursor = ''; }
  });
  window.addEventListener('pointerdown', (e) => {
    if (!outside(e)) { note(''); return; }
    down = { x: e.clientX, y: e.clientY };
    if (world.stops[world.active].api.spin) dragging = { x: e.clientX, moved: 0 };
  });
  window.addEventListener('pointerup', (e) => {
    const slid = dragging?.moved > 8; dragging = null;
    if (!down || !outside(e) || slid || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 10) { down = null; return; }
    down = null; ndc(e); wake();
    const h = hit();
    if (h?.o.userData.press) h.o.userData.press(h.id);
    note(noteOf(h), e.clientX, e.clientY);
  });
  window.addEventListener('pointercancel', () => { dragging = null; down = null; });
  document.addEventListener('pointerleave', () => { mouse = null; note(''); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') note(''); wake(); });
  document.addEventListener('input', wake); document.addEventListener('click', wake);
  window.addEventListener('scroll', () => { wake(); if (!mouse) note(''); }, { passive: true });

  /* ---- the loop ---- */
  const pos = new THREE.Vector3(); const aim = new THREE.Vector3(); const right = new THREE.Vector3(); const dirv = new THREE.Vector3();
  const sway = new THREE.Vector2(); const botWas = new THREE.Vector3();
  let first = true; let slow = 0; let last = performance.now(); let f = 0;
  const entered = new Set();

  function frame() {
    const now = performance.now(); const real = (now - last) / 1000; last = now;
    if (document.hidden) return;
    if (still && wakeFor <= 0) return;
    wakeFor -= 1;
    const dt = Math.min(real, 0.05);
    world.time += still ? 0 : dt;
    const goal = progress();
    f = first || still ? goal : mix(f, goal, Math.min(1, dt * 9));
    const i = Math.min(world.stops.length - 1, Math.floor(f + 1e-4)); const j = Math.min(world.stops.length - 1, i + 1);
    const t = ease(clamp(f - i));
    const a = world.stops[i].pose; const b = world.stops[j].pose;

    const active = Math.round(f);
    if (active !== world.active || first) {
      if (!first) world.stops[world.active].api.leave?.();
      world.active = active; hot = null; note('');
      markRail(active);
      world.stops[active].api.enter?.(!entered.has(active)); entered.add(active);
    }

    if (!still) { sway.x = mix(sway.x, mouse ? world.pointer.x : 0, dt * 2.5); sway.y = mix(sway.y, mouse ? world.pointer.y : 0, dt * 2.5); }
    aim.lerpVectors(a.aim, b.aim, t);
    dirv.lerpVectors(a.dir, b.dir, t).normalize();
    const lift = Math.sin(t * Math.PI);
    const dist = mix(a.dist, b.dist, t) * (1 + lift * 0.22);
    pos.copy(aim).addScaledVector(dirv, dist);
    right.crossVectors(new THREE.Vector3(0, 1, 0), dirv).normalize();
    pos.addScaledVector(right, sway.x * dist * 0.055); pos.y += (sway.y * 0.035 + lift * 0.05) * dist;
    camera.position.copy(pos); camera.lookAt(aim);
    camera.setViewOffset(W, H, -mix(a.ox, b.ox, t), -mix(a.oy, b.oy, t), W, H);
    sun.position.copy(aim).add(new THREE.Vector3(-7, 15, 11)); sun.target.position.copy(aim);

    // the robot rolls from place to place
    const ra = world.stops[i].robot; const rb = world.stops[j].robot;
    if (ra && rb) {
      const pa = world.stops[i].place.position; const pb = world.stops[j].place.position;
      const x = mix(pa.x + ra[0], pb.x + rb[0], t);
      bot.position.set(x, mix(pa.y + ra[1], pb.y + rb[1], t) + lift * 0.4, mix(pa.z + ra[2], pb.z + rb[2], t));
      const v = still ? 0 : clamp((bot.position.x - botWas.x) / Math.max(dt, 1e-3) / 12, -1, 1); botWas.copy(bot.position);
      const turn = mix(ra[3] || 0, rb[3] || 0, t) + v * 0.9;
      bot.rotation.y = mix(bot.rotation.y, turn, first ? 1 : Math.min(1, dt * 8));
      bot.look.set(mouse ? sway.x : 0, mouse ? sway.y : 0);
      bot.tick(still ? 0 : dt, v);
    }
    bot.visible = !!(ra && rb);

    world.stops.forEach((st, k) => {
      st.place.visible = Math.abs(k - f) < 1.6;
      if (st.place.visible) st.api.tick?.(still ? 0 : dt, world.time, k === active);
    });
    const spinner = world.stops[active].api.spin;
    if (spinner) { spinner.rotation.y += spun; if (!dragging) spun *= 0.94; else spun = 0; }
    for (const o of faces) if (o.parent) { o.parent.getWorldQuaternion(q0).invert(); o.quaternion.copy(q0).multiply(camera.quaternion); }

    if (mouse && !dragging && t < 0.02 && now - picked > 45) {
      picked = now; hot = hit();
      const text = noteOf(hot);
      note(text, mouse.x, mouse.y);
      document.body.style.cursor = hot?.o.userData.press ? 'pointer' : spinner ? 'grab' : '';
    }
    renderer.render(scene, camera);
    if (first) { first = false; document.body.classList.add('ready'); onReady(world); }

    // a slower machine gets a softer picture rather than a slower one
    if (real > 0.026 && real < 0.4) slow += 1; else slow = Math.max(0, slow - 0.5);
    if (slow > 50 && ratio > 1) { ratio = Math.max(1, ratio - 0.35); renderer.setPixelRatio(ratio); renderer.setSize(W, H, false); slow = 0; }
  }
  const q0 = new THREE.Quaternion(); let picked = 0;

  const refit = () => { measure(); layout(); };
  new ResizeObserver(refit).observe(document.body);
  for (const c of cards) new ResizeObserver(refit).observe(c);
  window.addEventListener('resize', refit);
  refit();
  renderer.setAnimationLoop(frame);
  tour(sections, () => world.active);
  world.refit = refit;
  window.__world = world;                       // for the checks in tools/
  return world;
}

/* ---------------- getting about ---------------- */

function buildRail(sections) {
  const rail = document.querySelector('.rail');
  rail.replaceChildren(...sections.map((s) => {
    const a = document.createElement('a');
    a.href = `#${s.id}`; a.setAttribute('aria-label', s.dataset.name);
    const n = document.createElement('span'); n.textContent = s.dataset.name; a.append(n);
    a.addEventListener('click', (e) => { e.preventDefault(); jump(s); });
    return a;
  }));
  for (const b of document.querySelectorAll('[data-next]')) {
    b.addEventListener('click', () => { const i = sections.indexOf(b.closest('.stop')); jump(sections[i + 1]); });
  }
}
function markRail(i) {
  document.querySelectorAll('.rail a').forEach((a, k) => { if (k === i) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current'); a.classList.toggle('past', k < i); });
}
export function jump(section) {
  if (!section) return;
  const y = section.offsetTop + Math.max(0, section.offsetHeight - window.innerHeight) * 0.3;
  window.scrollTo({ top: y, behavior: still ? 'auto' : 'smooth' });
}

/** The tour: scrolls itself, waits at each stop, and lets go the moment you touch anything. */
function tour(sections, where) {
  const b = document.querySelector('#tour');
  if (!b) return;
  if (still) { b.hidden = true; return; }
  let timer = 0;
  const set = (on) => { b.setAttribute('aria-pressed', String(on)); b.querySelector('span').textContent = on ? 'Pause tour' : 'Play tour'; };
  const stop = () => { clearTimeout(timer); timer = 0; set(false); };
  const step = () => {
    const i = where();
    if (i >= sections.length - 1) { stop(); return; }
    jump(sections[i + 1]);
    timer = setTimeout(step, (Number(sections[i + 1].dataset.stay) || 9) * 1000 + 1400);
  };
  b.addEventListener('click', () => {
    if (timer) { stop(); return; }
    set(true);
    if (where() >= sections.length - 1) { jump(sections[0]); timer = setTimeout(step, 6000); } else timer = setTimeout(step, 350);
  });
  for (const ev of ['wheel', 'touchstart']) window.addEventListener(ev, () => { if (timer) stop(); }, { passive: true });
  window.addEventListener('keydown', (e) => { if (timer && ['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', ' ', 'Home', 'End', 'Escape'].includes(e.key) && e.target !== b) stop(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && timer) stop(); });
}

/** A row of choices in a card. Calls back with the chosen value. */
export function choices(root, fn) {
  const all = [...root.querySelectorAll('button')];
  const pick = (b) => { for (const x of all) x.setAttribute('aria-pressed', String(x === b)); fn(b.value, b); wake(); };
  for (const b of all) b.addEventListener('click', () => pick(b));
  const value = () => all.find((b) => b.getAttribute('aria-pressed') === 'true')?.value;
  // `start` is the opening choice: it never overrules one the visitor has already made
  return { start: (v) => { if (value() === undefined) pick(all.find((b) => b.value === String(v))); }, pick: (v) => pick(all.find((b) => b.value === String(v))), value };
}

export { INK };
