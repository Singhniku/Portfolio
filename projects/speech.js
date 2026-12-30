/* A sentence, travelling.

   The three sentences and everything that happens to them are the output of the
   project's own demo run: same words dropped, same order, same spelling out.
   Each stage is a function from the tiles so far to the tiles after it. */

import { createTips } from '../js/reveal.js';

const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches || new URLSearchParams(location.search).has('still');
document.documentElement.classList.toggle('still', still);
const { gsap } = window;
const $ = (id) => document.getElementById(id);

const HAND = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M14 24V12a3 3 0 0 1 6 0V8a3 3 0 0 1 6 0v3a3 3 0 0 1 6 0v5a3 3 0 0 1 6 0v14c0 8-5 12-12 12-6 0-9-3-12-8l-6-9c-1-3 3-5 5-2z" fill="#e9b184"/></svg>';
const MEANS = {
  'IX-ME': 'IX means point. This one points at me.',
  'IX-WE': 'IX means point. This one means “we”.',
  'POSS-ME': 'POSS means it belongs to someone. This one is “my”.',
  'fs:NIKITA': 'fs means fingerspelled: one letter at a time.',
};

/* words: what the microphone heard. tidy: indexes that survive the clean-up.
   gloss: [index, sign] in signing order. */
const SAID = {
  learn: {
    words: ['um', 'I', 'I', 'want', 'to', 'learn', 'sign', 'language', 'please'],
    tidy: [1, 3, 4, 5, 6, 7, 8],
    gloss: [[1, 'IX-ME'], [3, 'WANT'], [5, 'LEARN'], [6, 'SIGN'], [7, 'LANGUAGE'], [8, 'PLEASE']],
    notes: ['', '', '', 'The “um” and the extra “I” are gone.', '“to” has no sign, so it goes.', '', ''],
  },
  name: {
    words: ['hello', 'my', 'name', 'is', 'Nikita'],
    tidy: [0, 1, 2, 3, 4],
    gloss: [[0, 'HELLO'], [1, 'POSS-ME'], [2, 'NAME'], [4, 'fs:NIKITA']],
    notes: ['', '', '', 'Nothing to tidy. “Nikita” is marked as a name.', '“is” goes. A name has no sign of its own.', 'So it gets spelled out, letter by letter.', ''],
  },
  help: {
    words: ['we', 'need', 'help', 'tomorrow'],
    tidy: [0, 1, 2, 3],
    gloss: [[3, 'TOMORROW'], [0, 'IX-WE'], [1, 'NEED'], [2, 'HELP']],
    notes: ['', '', '', 'Nothing to tidy.', 'Time comes first in sign language, so “tomorrow” jumps the queue.', '', ''],
  },
};
const NOTES = ['Sound comes in, slice by slice.', 'Somebody is talking. The silence is dropped.', 'The sound becomes words.', 'The ums and repeats go.', 'The words become signs, in signing order.', 'It finds a clip for every sign.', 'Now it plays them in order.'];

const tilesEl = $('tiles');
const wave = $('wave');
const steps = [...document.querySelectorAll('#line li')];
let who = 'learn';
let at = 0;
let timer = 0;

for (let i = 0; i < 34; i += 1) {
  const bar = document.createElement('i');
  // quiet at both ends, a voice in the middle
  const loud = i > 5 && i < 28;
  bar.style.scale = `1 ${loud ? (0.28 + Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.6)) * 0.72).toFixed(2) : 0.08}`;
  bar.dataset.loud = loud ? '1' : '';
  wave.append(bar);
}

function tilesAt(stage) {
  const s = SAID[who];
  if (stage < 2) return [];
  if (stage === 2) return s.words.map((t, i) => ({ id: `w${i}`, t }));
  if (stage === 3) return s.tidy.map((i) => ({ id: `w${i}`, t: s.words[i] }));
  const gloss = s.gloss.map(([i, t]) => ({ id: `w${i}`, t, cls: 'is-gloss', tip: MEANS[t] }));
  if (stage === 4) return gloss;
  return gloss.flatMap((g) => (g.t.startsWith('fs:')
    ? [...g.t.slice(3)].map((ch, n) => ({ id: n ? `${g.id}-${n}` : g.id, t: ch, cls: 'is-letter', tip: 'One letter, on one hand.' }))
    : [{ ...g, cls: 'is-clip', hand: true }]));
}

function show(stage) {
  clearTimeout(timer);
  at = stage;
  tips.hide();
  steps.forEach((li, i) => {
    li.classList.toggle('is-now', i === stage);
    li.classList.toggle('is-done', i < stage);
    li.firstElementChild.setAttribute('aria-current', i === stage ? 'step' : 'false');
  });
  $('now').textContent = SAID[who].notes[stage] || NOTES[stage];

  /* the sound */
  const waving = stage < 2;
  wave.style.visibility = waving ? 'visible' : 'hidden';
  for (const b of wave.children) b.classList.toggle('is-hush', stage === 1 && !b.dataset.loud);
  if (!still && waving) {
    gsap.from(wave.children, { scaleY: 0, duration: 0.5, stagger: 0.016, ease: 'back.out(2)', overwrite: true });
  }

  /* the tiles: keep the ones that stay, move them, let the others drop */
  const old = new Map([...tilesEl.children].map((el) => [el.dataset.id, { el, r: el.getBoundingClientRect() }]));
  const next = tilesAt(stage);
  const keep = new Set(next.map((t) => t.id));
  for (const [id, { el, r }] of old) {
    if (keep.has(id)) continue;
    if (still || !next.length) { el.remove(); continue; }
    const ghost = el.cloneNode(true);
    const o = tilesEl.getBoundingClientRect();
    Object.assign(ghost.style, { position: 'absolute', left: `${r.left - o.left + tilesEl.offsetLeft}px`, top: `${r.top - o.top + tilesEl.offsetTop}px`, transform: 'none' });
    ghost.setAttribute('aria-hidden', 'true');
    $('table').append(ghost);
    el.remove();
    gsap.to(ghost, { y: 240, rotate: 40, opacity: 0, duration: 0.8, ease: 'power2.in', onComplete: () => ghost.remove() });
  }
  for (const t of next) {
    let el = old.get(t.id)?.el;
    if (!el) { el = document.createElement('li'); el.dataset.id = t.id; }
    el.className = `tile ${t.cls || ''}`;
    el.innerHTML = t.hand ? `${HAND}<span></span>` : '<span></span>';
    el.querySelector('span').textContent = t.t;
    if (t.tip) { el.dataset.tip = t.tip; el.tabIndex = 0; } else { delete el.dataset.tip; el.removeAttribute('tabindex'); }
    tilesEl.append(el);
  }
  if (!still) {
    [...tilesEl.children].forEach((el, i) => {
      const was = old.get(el.dataset.id)?.r;
      gsap.killTweensOf(el);
      gsap.set(el, { clearProps: 'transform,opacity' });
      const r = el.getBoundingClientRect();
      if (was) gsap.from(el, { x: was.left - r.left, y: was.top - r.top, duration: 0.7, ease: 'back.out(1.4)' });
      else gsap.from(el, { y: -60, scale: 0.4, opacity: 0, duration: 0.45, delay: i * 0.06, ease: 'back.out(2)' });
    });
  }
  if (stage === 6) {
    if (still) return;
    [...tilesEl.children].forEach((el, i) => {
      gsap.delayedCall(0.3 + i * 0.42, () => { if (at === 6) el.classList.add('is-playing'); });
      gsap.to(el, { y: -22, duration: 0.2, delay: 0.3 + i * 0.42, yoyo: true, repeat: 1, ease: 'power2.out' });
      gsap.delayedCall(0.3 + (i + 1) * 0.42, () => el.classList.remove('is-playing'));
    });
  }
}

function play() {
  show(0);
  if (still) { show(6); return; }
  const go = () => { if (at < 6) { show(at + 1); timer = setTimeout(go, at === 4 || at === 3 ? 2600 : 1700); } };
  timer = setTimeout(go, 1300);
}

const tips = createTips($('tip'));
tips.text((el) => el.dataset.tip);
const says = [...document.querySelectorAll('.says__b')];
function say(name) {
  who = name;
  for (const b of says) b.setAttribute('aria-pressed', String(b.dataset.say === name));
  tilesEl.replaceChildren();
  play();
}
for (const b of says) b.addEventListener('click', () => say(b.dataset.say));
steps.forEach((li, i) => li.firstElementChild.addEventListener('click', (e) => {
  show(i);
  tips.show(e.currentTarget, e.currentTarget.dataset.tip);
}));
say('learn');
