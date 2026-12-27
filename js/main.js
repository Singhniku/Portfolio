/* The day, and her way through it.

   The page is a set of rooms. Whichever one crosses the middle of the window is
   "here": the sky takes its colour, the dock's ball rolls to it, and she flies
   to her spot in it and starts doing something.

   ?still in the URL previews the reduced-motion version. */

import { createCharacter, SCENES } from './character.js';
import { createTips, createDisclosures } from './reveal.js';
import { createPit } from './pit.js';
import { createReels } from './reels.js';

const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  || new URLSearchParams(location.search).has('still');
document.documentElement.classList.toggle('still', still);

const { gsap, Lenis } = window;
const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wideQuery = window.matchMedia('(min-width: 900px) and (min-height: 600px)');

/* ============================================================ */
/* Where she goes                                                */
/* ============================================================ */

/* cx, cy: the centre of her shot in the window. s: how tall she is, as a share
   of its height. w: the most width her shot may take. No spot means she steps
   out, and nothing is drawn: on a phone the projects need all the room. */
const ROOMS = {
  top: {
    scene: 'work', cycle: SCENES,
    wide: { cx: 0.72, cy: 0.52, s: 0.6, w: 0.5 },
    tall: { cx: 0.5, cy: 0.37, s: 0.44, w: 0.9 },
  },
  life: {
    scene: 'dance', cycle: null,
    wide: { cx: 0.5, cy: 0.475, s: 0.52, w: 0.46 },
    tall: { cx: 0.5, cy: 0.49, s: 0.44, w: 0.94 },
  },
  wall: {},
  projects: {
    scene: 'guide', cycle: null,
    wide: { cx: 0.5, cy: 0.56, s: 0.46, w: 0.25 },
  },
  kit: {
    scene: 'fan', cycle: null,
    wide: { cx: 0.13, cy: 0.33, s: 0.36, w: 0.24 },
    tall: { cx: 0.24, cy: 0.33, s: 0.2, w: 0.42 },
  },
  contact: {
    scene: 'guide', cycle: null,
    wide: { cx: 0.29, cy: 0.52, s: 0.58, w: 0.46 },
    tall: { cx: 0.5, cy: 0.33, s: 0.38, w: 0.8 },
  },
};
/* In her time off she flies over whatever you point at, except that the Vagabond
   stands aside for her windows. */
const SPOT_X = { yoga: 0.2, travel: 0.18, hoops: 0.6, dance: 0.8 };

const LINES = {
  work: 'Shipping services that stay up',
  travel: 'Out being the vagabond engineer',
  hoops: 'Still got the dunk',
  dance: 'My favourite place to be',
};

let her = null;
let here = 'top';
let act = 'travel';

const say = $('say');
let saying = '';
let sayTimer = 0;
function speak(text, ms = 0) {
  clearTimeout(sayTimer);
  if (text) say.textContent = text;
  saying = text;
  say.classList.toggle('is-on', !!text);
  if (text && ms) sayTimer = setTimeout(() => speak(here === 'top' ? LINES[her?.current()] || '' : ''), ms);
  followHer(her?.bounds());
}

function spotFor(room) {
  const r = ROOMS[room];
  const wide = wideQuery.matches;
  const spot = wide ? r.wide : r.tall;
  if (!spot) return null;
  if (room === 'life' && !wide && act === 'travel') return { ...spot, cy: 0.565, s: 0.34 };        // room above her for the windows
  if (room === 'life' && wide) return { ...spot, cx: clamp(SPOT_X[act], 0.21, 0.79) };
  return spot;
}

/* The button that sits over her, and her speech bubble, go where she goes. */
const herBtn = $('her');
function followHer(b) {
  if (!b) {
    // no 3D here: keep the bubble where she would have been
    const spot = spotFor(here) || { cx: 0.5, cy: 0.4 };
    b = { x: spot.cx * innerWidth, top: innerHeight * (spot.cy - 0.12), foot: innerHeight * 0.6, half: 60 };
  }
  herBtn.style.transform = `translate(${(b.x - b.half).toFixed(1)}px, ${b.top.toFixed(1)}px)`;
  herBtn.style.width = `${(b.half * 2).toFixed(0)}px`;
  herBtn.style.height = `${Math.max(40, b.foot - b.top).toFixed(0)}px`;
  if (!saying) return;
  const w = say.offsetWidth;
  const h = say.offsetHeight;
  const left = here === 'top' && !wideQuery.matches && innerWidth < 600 ? 166 : 12;      // clear of the badge on a phone
  const x = clamp(b.x - w / 2, Math.min(left, innerWidth - w - 12), innerWidth - w - 12);
  const y = Math.max(wideQuery.matches ? 14 : 66, b.top - h - 20);
  say.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
  say.style.setProperty('--tail', `${clamp(b.x - (x + w / 2), -w / 2 + 26, w / 2 - 26).toFixed(0)}px`);
}

function goTo(room, { jump = false } = {}) {
  const r = ROOMS[room];
  const spot = spotFor(room);
  document.documentElement.classList.toggle('is-away', !spot);
  if (!her) { followHer(null); return; }
  const wasAway = !her.isActive;
  her.isActive = !!spot;
  if (!spot) { speak(''); her.setActive(false); return; }
  her.place(spot, { jump: jump || wasAway });
  her.cycle(r.cycle || null);
  her.setActive(true);
  const scene = room === 'life' ? act : r.scene;
  if (her.current() !== scene) her.play(scene);
  const focused = document.activeElement;
  if (room === 'top') speak(LINES[scene]);
  else if (room === 'life' && focused?.matches('.spot')) speak($(`n-${act}`).textContent);     // arrived by keyboard, already asking
  else speak('');
  if (room === 'contact') setTimeout(() => { if (here === 'contact') { her.react('wave'); speak('Hello!', 2300); } }, 700);
}

/* ============================================================ */
/* Which room is this?                                           */
/* ============================================================ */

const rooms = [...document.querySelectorAll('.room')];
const dockLinks = [...document.querySelectorAll('.dock a')];
const ball = $('dock-ball');
const sun = $('sun');
let pit = null;

function rollDock(i) {
  const x = i * 50;
  if (still) { ball.style.transform = `translateX(${x}px)`; return; }
  gsap.to(ball, { x, rotate: x * 4.8, duration: 0.6, ease: 'power2.inOut', overwrite: true });
  gsap.fromTo(ball, { y: 0 }, { y: -16, duration: 0.3, yoyo: true, repeat: 1, ease: 'power1.out' });
}

function enter(id, opts) {
  here = id;
  document.body.dataset.room = id;
  if (id === 'life') document.body.dataset.act = act; else delete document.body.dataset.act;
  for (const r of rooms) r.classList.toggle('is-here', r.id === id);
  dockLinks.forEach((a, i) => {
    const on = a.getAttribute('href') === `#${id}`;
    if (on) { a.setAttribute('aria-current', 'true'); rollDock(i); } else a.removeAttribute('aria-current');
  });
  tips.hide();
  pit?.setActive(id === 'kit');
  goTo(id, opts);
}

let ticking = false;
function onScroll() {
  ticking = false;
  const mid = innerHeight * 0.5;
  let found = here;
  for (const r of rooms) {
    if (r.hidden) continue;
    const b = r.getBoundingClientRect();
    if (b.top <= mid && b.bottom > mid) { found = r.id; break; }
  }
  const p = clamp(scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight), 0, 1);
  // sunrise low on the left, noon overhead, down on the right; the night borrows it for a moon
  const x = 0.1 + p * 0.8;
  const y = 0.74 - Math.sin(p * Math.PI) * 0.56;
  sun.style.transform = `translate(${(x * innerWidth).toFixed(0)}px, ${(y * innerHeight).toFixed(0)}px)`;
  if (found !== here) enter(found);
}
const tick = () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } };
window.addEventListener('scroll', tick, { passive: true });
window.addEventListener('resize', () => { tick(); goTo(here, { jump: true }); });
wideQuery.addEventListener('change', () => goTo(here, { jump: true }));

/* ============================================================ */
/* Scrolling and getting about                                   */
/* ============================================================ */

let lenis = null;
if (!still && Lenis) {
  lenis = new Lenis({ autoRaf: false, lerp: 0.11 });
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
/* Land inside a room's hold, so its content is in place rather than arriving. */
function landing(room) {
  const held = room.id !== 'projects' || wideQuery.matches;
  return room.offsetTop + Math.max(0, room.offsetHeight - innerHeight) * (held ? 0.4 : 0);
}
function travelTo(room, duration = 1.3) {
  const y = landing(room);
  if (lenis) lenis.scrollTo(y, { duration }); else window.scrollTo(0, y);
}
/* Tabbing into a room brings the whole room with it, not just its edge. */
document.addEventListener('focusin', (e) => {
  const room = e.target.closest?.('.room');
  if (!room || !e.target.matches(':focus-visible') || (room.id === 'projects' && !wideQuery.matches)) return;
  if (Math.abs(room.querySelector('.room__pin')?.getBoundingClientRect().top || 0) > 4) travelTo(room, 0.8);
});
for (const a of document.querySelectorAll('a[href^="#"]:not(.skip)')) {
  a.addEventListener('click', (e) => {
    const target = document.querySelector(a.getAttribute('href'));
    if (!target) return;
    e.preventDefault();
    travelTo(target);
    const heading = target.querySelector('h1, h2');
    if (heading) { heading.setAttribute('tabindex', '-1'); heading.style.outline = 'none'; heading.focus({ preventScroll: true }); }
    history.replaceState(null, '', a.getAttribute('href'));
  });
}

/* ============================================================ */
/* Hello: the name, cut out of sticker paper                     */
/* ============================================================ */

const HUES = ['#ff2e88', '#ff9f1c', '#00cfa6', '#7a3bff', '#2bb9ff'];
{
  const art = $('name-art');
  for (const layer of ['ink', 'cut', 'fill']) {
    const l = document.createElement('span');
    l.className = `name__layer name__layer--${layer}`;
    let n = 0;
    for (const word of ['Nikita', 'Singh']) {
      const w = document.createElement('span');
      w.className = 'name__word';
      for (const ch of word) {
        const i = document.createElement('i');
        i.textContent = ch;
        i.dataset.n = n;
        if (layer === 'fill') i.style.color = HUES[n % HUES.length];
        n += 1;
        w.append(i);
      }
      l.append(w);
    }
    art.append(l);
  }
  const at = (n) => art.querySelectorAll(`i[data-n="${n}"]`);
  if (!still) {
    for (let n = 0; n < 11; n += 1) {
      gsap.from(at(n), { y: -innerHeight * 0.7, rotate: (n % 2 ? 1 : -1) * 24, duration: 0.9, delay: 0.1 + n * 0.055, ease: 'bounce.out' });
    }
    art.addEventListener('pointerover', (e) => {
      const i = e.target.closest('.name__layer--fill i');
      if (!i || gsap.isTweening(i)) return;
      gsap.timeline()
        .to(at(i.dataset.n), { y: '-0.22em', rotate: (Math.random() - 0.5) * 26, duration: 0.16, ease: 'power2.out' })
        .to(at(i.dataset.n), { y: 0, rotate: 0, duration: 0.6, ease: 'bounce.out' });
    });
    // the badge hangs from the top of the window and swings when touched
    const swing = document.querySelector('.lanyard__swing');
    gsap.from(swing, { y: -340, duration: 0.8, delay: 0.7, ease: 'power3.out' });
    gsap.fromTo(swing, { rotate: 13 }, { rotate: 0, duration: 3.4, delay: 0.8, ease: 'elastic.out(1, 0.22)' });
    let lastX = 0;
    swing.addEventListener('pointermove', (e) => { lastX = e.movementX || lastX; });
    swing.addEventListener('pointerenter', (e) => {
      const dir = (e.movementX || lastX || 1) > 0 ? -1 : 1;
      gsap.timeline({ defaults: { overwrite: true } }).to(swing, { rotate: 9 * dir, duration: 0.18, ease: 'power2.out' }).to(swing, { rotate: 0, duration: 2.6, ease: 'elastic.out(1.1, 0.22)' });
    });
  }
}

/* ============================================================ */
/* Things that answer                                            */
/* ============================================================ */

function burst(x, y, n = 14) {
  if (still) return;
  for (let i = 0; i < n; i += 1) {
    const dot = document.createElement('i');
    dot.className = 'burst';
    const size = 6 + Math.random() * 9;
    Object.assign(dot.style, { width: `${size}px`, height: `${size}px`, background: HUES[i % HUES.length], borderRadius: i % 3 ? '50%' : '3px' });
    document.body.append(dot);
    const a = (i / n) * Math.PI * 2 + Math.random() * 0.5;
    const reach = 60 + Math.random() * 90;
    gsap.fromTo(dot, { x, y }, {
      x: x + Math.cos(a) * reach, y: y + Math.sin(a) * reach + 40, rotate: Math.random() * 400, opacity: 0, scale: 0.3,
      duration: 0.8 + Math.random() * 0.4, ease: 'power2.out', onComplete: () => dot.remove(),
    });
  }
}

const tips = createTips($('tip'));

/* her */
herBtn.addEventListener('click', () => {
  if (!her) return;
  const line = her.react() || 'Hello!';
  speak(line, 1900);
  $('live').textContent = line;
  const b = her.bounds();
  burst(b.x, b.top + 30);
});
herBtn.addEventListener('pointerenter', () => her?.hover(true));
herBtn.addEventListener('pointerleave', () => her?.hover(false));

/* off the clock: point at something and she goes and does it */
const spots = [...document.querySelectorAll('.spot')];
function doing(name, text) {
  const same = act === name;
  act = name;
  for (const s of spots) s.setAttribute('aria-pressed', String(s.dataset.act === name));
  if (here === 'life') {
    document.body.dataset.act = name;
    if (her) {
      if (!same || her.current() !== name) her.play(name);
      const spot = spotFor('life');
      if (spot) her.place(spot);
    } else followHer(null);
  }
  speak(text || '', text && name === 'travel' && !wideQuery.matches ? 3000 : 0);      // on a phone, then out of the windows' way
}
for (const s of spots) {
  s.setAttribute('aria-pressed', String(s.dataset.act === act));
  const text = $(`n-${s.dataset.act}`).textContent;
  let hushed = false;
  const on = () => { if (!hushed) { doing(s.dataset.act, text); } };
  const off = () => { hushed = false; if (saying === text) speak(''); };
  s.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') on(); });
  s.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && document.activeElement !== s) off(); });
  s.addEventListener('focus', on);
  s.addEventListener('blur', off);
  s.addEventListener('click', on);
  s.addEventListener('keydown', (e) => { if (e.key === 'Escape') { hushed = true; speak(''); setTimeout(() => { hushed = false; }, 0); } });
}
document.addEventListener('pointerdown', (e) => {
  if (here === 'life' && e.target instanceof Element && !e.target.closest('.spot, .her') && saying) speak('');
});

/* the windows: press one and its reel comes down */
createReels({
  gsap, still,
  onPop(view) {
    const b = view.getBoundingClientRect();
    burst(b.left + b.width / 2, b.top + b.height * 0.4, 20);
  },
  onOpen() { tips.hide(); speak(''); lenis?.stop(); her?.setActive(false); },
  onClose() { lenis?.start(); if (her && spotFor(here)) her.setActive(true); },
});

/* projects, the badge and the envelope */
createDisclosures((root) => {
  if (root.dataset.side) {
    root.style.setProperty('--lean', root.dataset.side);
    if (here === 'projects') her?.point(Number(root.dataset.side));
  }
  if (root.id === 'mail' && here === 'contact') her?.point(1);
}, () => her?.point(0));

/* the toolkit */
pit = createPit($('court'), $('pit'), $('hoop'), {
  still, tips,
  onSwish(name, x, y, score) {
    burst(x, y, 18);
    if (her && here === 'kit') { her.react('cheer'); speak(score === 1 ? `${name}. Nothing but net!` : `${name}!`, 1700); }
    $('live').textContent = `${name} went in. Score ${score}.`;
  },
});
tips.text((el) => el.dataset.tip || pit.note(el));
const legend = [...document.querySelectorAll('.legend__b')];
for (const b of legend) {
  b.addEventListener('click', () => {
    const on = b.getAttribute('aria-pressed') !== 'true';
    for (const o of legend) o.setAttribute('aria-pressed', String(o === b && on));
    pit.filter(on ? b.dataset.g : null);
  });
}
$('shake').addEventListener('click', () => pit.shake());
document.fonts?.ready.then(() => { if (here === 'kit' || still) pit.refresh(); });

/* copy the address */
$('copy-mail').addEventListener('click', async (e) => {
  const btn = e.currentTarget;
  const address = 'nikitasingh18dec@gmail.com';
  try {
    await navigator.clipboard.writeText(address);
    btn.textContent = 'Copied!';
    burst(btn.getBoundingClientRect().left + 50, btn.getBoundingClientRect().top + 14);
  } catch {
    btn.textContent = 'Press and hold it below';
  }
  $('live').textContent = btn.textContent;
  setTimeout(() => { btn.textContent = 'Copy address'; }, 2200);
});

/* photos, once there are some */
(async function photoWall() {
  let list = [];
  try {
    const res = await fetch('assets/photos/photos.json', { cache: 'no-cache' });
    if (res.ok) list = await res.json();
  } catch { return; }
  if (!Array.isArray(list) || !list.length) return;
  for (const [i, item] of list.entries()) {
    if (!item?.file) continue;
    const fig = document.createElement('figure');
    fig.className = 'snap';
    fig.style.setProperty('--tilt', `${(i % 2 ? 1 : -1) * (1 + (i % 3))}deg`);
    const img = document.createElement('img');
    Object.assign(img, { src: `assets/photos/${item.file}`, alt: item.caption || '', loading: 'lazy', decoding: 'async' });
    const cap = document.createElement('figcaption');
    cap.textContent = item.caption || '';
    fig.append(img, cap);
    $('wall-grid').append(fig);
  }
  $('wall').hidden = false;
}());

/* ============================================================ */
/* Begin                                                         */
/* ============================================================ */

enter('top');
onScroll();
createCharacter($('world'), {
  reduced: still,
  onScene(name, auto) { if (auto && here === 'top') speak(LINES[name]); },
}).then((made) => {
  her = made;
  if (!her) throw new Error('no WebGL');
  her.isActive = true;
  her.onFrame(followHer);
  goTo(here, { jump: true });
  if (here === 'top') speak('Hi! Tap me. Hover over anything.', 4200);
}).catch(() => {
  her = null;
  document.documentElement.classList.add('no-webgl');
  goTo(here);
});
