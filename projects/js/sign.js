/* Speech to sign, as a place. The words on the blocks come out of the project's own
   rules (sign-rules.js, checked against the Python); the hand is hand.js. */

import * as THREE from 'three';
import { createWorld, choices, go, later, still } from './world.js';
import { HUE, INK, piece, group, island, board, word, roundBox, ball, pill, disc, flat, font, tick, cross } from './kit.js';
import { translate, CLIPS } from './sign-rules.js';
import { makeHand, LETTERS } from './hand.js';

const $ = (s) => document.querySelector(s);
const MEANS = {
  'IX-ME': 'Point to yourself: “I” or “me”', 'IX-YOU': 'Point to the other person: “you”', 'IX-HE': 'Point to him', 'IX-SHE': 'Point to her',
  'IX-WE': 'Point round everyone: “we”', 'IX-THEY': 'Point to them', 'POSS-ME': 'A flat hand on yourself: “my”', 'POSS-YOU': 'A flat hand towards you: “your”',
};
const means = (g) => { const m = MEANS[g]; if (m) return m.split(': ').pop().replace(/[“”]/g, ''); return g.toLowerCase().replace('-', ' '); };
const nice = (g) => ({ 'IX-ME': 'ME', 'IX-YOU': 'YOU', 'IX-HE': 'HE', 'IX-SHE': 'SHE', 'IX-WE': 'WE', 'IX-THEY': 'THEY', 'POSS-ME': 'MY', 'POSS-YOU': 'YOUR' }[g] || g);

/* ---------------- the sentence everyone shares ---------------- */
let said = ''; let now = translate('');
const listeners = [];
function say(text) { said = text.trim().slice(0, 60); now = translate(said); listeners.forEach((f) => f()); }

/* ---------------- word blocks ---------------- */
const probe = document.createElement('canvas').getContext('2d');
const BH = 0.78;
const wide = (t) => { probe.font = font(100); return Math.max(0.72, (probe.measureText(t).width / 100) * 0.44 + 0.42); };

function block(parent, text, color = HUE.white, ink = INK) {
  const g = group(parent); const w = wide(text);
  g.w = w; g.text = text;
  g.body = piece(g, roundBox(w, BH, 0.44, 0.16, 4), color, [0, 0, 0], { line: 0.045, own: true });
  g.face = board(g, w, BH, (c, W, H) => { c.fillStyle = ink; c.font = font(44); c.textAlign = 'center'; c.fillText(text, W / 2, H * 0.54); }, [0, 0, 0.235], { res: 2.6 });
  return g;
}
/** Rows of blocks, centred. Returns a place for each. */
function rows(blocks, max = 8.2, gap = 0.16, lead = 1.06) {
  const lines = [[]]; let w = 0;
  for (const b of blocks) { if (w + b.w > max && lines.at(-1).length) { lines.push([]); w = 0; } lines.at(-1).push(b); w += b.w + gap; }
  const at = new Map();
  lines.forEach((l, r) => { const total = l.reduce((a, b) => a + b.w + gap, -gap); let x = -total / 2; for (const b of l) { at.set(b, [x + b.w / 2, ((lines.length - 1) / 2 - r) * lead]); x += b.w + gap; } });
  return at;
}
function clear(g) { for (const c of [...g.children]) { g.remove(c); c.traverse((o) => { if (o.isMesh) { window.gsap.killTweensOf(o.position); if (o.material.map) { o.material.map.dispose(); o.material.dispose(); } o.geometry.dispose(); } }); window.gsap.killTweensOf([c.position, c.rotation, c.scale]); } }

/** The shared shape of the four middle stops: rebuild when the sentence changes, play when seen. */
function stage(place, card, play) {
  const bin = group(place); let stale = true; let on = false; let timers = [];
  const wait = (s, fn) => { const t = later(s, fn); if (t) timers.push(t); };
  const run = () => { stale = false; timers.forEach((t) => t.kill()); timers = []; for (const p of [...place.children]) if (p.isBlock) place.remove(p); clear(bin); place.trim(); play(bin, wait); };
  const base = place.pickList().length; place.trim = () => { place.pickList().length = base; };
  listeners.push(() => { stale = true; if (on) run(); });
  card.querySelector('[data-again]')?.addEventListener('click', run);
  return { enter() { on = true; if (stale) run(); }, leave() { on = false; } };
}
const drop = (b, x, y, delay, z = 0) => { b.position.set(x, still ? y : y + 3.4, z); go(b.position, { y, duration: 0.5, delay, ease: 'bounce.out' }); b.scale.setScalar(still ? 1 : 0.001); go(b.scale, { x: 1, y: 1, z: 1, duration: 0.25, delay }); };

/* ---------------- 1 ---------------- */
function mic(parent, at, s = 1) {
  const m = group(parent, at); m.scale.setScalar(s);
  piece(m, disc(0.85, 0.24, 0.1), INK, [0, 0.12, 0], { line: 0.03 });
  piece(m, pill(0.11, 1.5), INK, [0, 0.95, 0], { line: 0.02 });
  const head = group(m, [0, 2.35, 0]);
  piece(head, pill(0.52, 0.62, 12, 28), HUE.punch, [0, 0, 0], { line: 0.055 });
  for (const y of [-0.2, 0.05, 0.3]) piece(head, new THREE.TorusGeometry(0.53, 0.035, 8, 32, Math.PI * 0.9), INK, [0, y, 0.02], { rot: [Math.PI / 2, 0, Math.PI * 0.05], line: 0 });
  piece(m, new THREE.TorusGeometry(0.82, 0.07, 10, 36, Math.PI), INK, [0, 2.3, 0], { rot: [0, 0, Math.PI], line: 0.02 });
  return m;
}
function bars(parent, n, step, color) {
  return Array.from({ length: n }, (_, i) => piece(parent, pill(0.1, 0.5, 6, 12), color, [(i - (n - 1) / 2) * step, 0, 0], { line: 0.04, own: true }));
}
const loud = (i, t) => 0.35 + 1.5 * Math.abs(Math.sin(i * 0.9 + t * 5.2) * Math.sin(i * 0.37 - t * 2.1));

function voice(place) {
  island(place, 5.7, { squash: 0.5 });
  const m = mic(place, [-3.5, 0, 0.2], 1.12);
  const wave = group(place, [-0.35, 2.4, 0]); const bs = bars(wave, 9, 0.34, HUE.violet);
  const hand = makeHand(place, [3.1, 2.55, 0], { scale: 1.42 });
  const tag = word(place, 'H', 0.8, [1.35, 4.2, 0.2], { face: true });
  let kick = 0; let i = -1; let t = 0; const W = 'HELLO';
  const next = () => { i = (i + 1) % (W.length + 1); if (i === W.length) { hand.pose('ily'); tag.visible = false; } else { hand.pose(W[i]); tag.visible = true; tag.say(W[i]); } };
  place.pick(m, 'Tap the microphone', () => { kick = 1.6; i = -1; t = 9; });
  place.pick(hand, 'It’s spelling H-E-L-L-O\nand then “I love you”', () => { i = -1; t = 9; });
  if (still) { hand.pose('ily', true); tag.visible = false; }
  return { tick(dt, time, on) {
    hand.tick(dt); kick = Math.max(0, kick - dt);
    bs.forEach((b, k) => { b.scale.y = (still ? 0.6 + 0.5 * Math.abs(Math.sin(k * 0.9)) : loud(k, time)) * (1 + kick); });
    if (!on || still) return; t += dt; if (t > (i === W.length ? 2 : 1.05)) { t = 0; next(); }
  } };
}

/* ---------------- 2: sound becomes words ---------------- */
function hear(place, world) {
  island(place, 5.6, { squash: 0.5 });
  mic(place, [-4.0, 0, 0.9], 0.85);
  const strip = group(place, [0.7, 1.15, 0.6]); const N = 22; const bs = bars(strip, N, 0.33, HUE.sky);
  const quiet = (i) => i < 2 || i > N - 4 || i === 9 || i === 10;
  bs.forEach((b, i) => { if (quiet(i)) b.material.color.set(HUE.grey); place.pick(b, quiet(i) ? 'Silence\nToo quiet, so this slice is dropped' : 'Speech\nLoud enough to keep'); });
  place.pickList = () => place.list;
  const ui = choices($('#says'), (v) => { $('#own-text').value = ''; say(v); });
  $('#own').addEventListener('submit', (e) => { e.preventDefault(); const v = $('#own-text').value; if (!v.trim()) return; for (const b of $('#says').children) b.setAttribute('aria-pressed', 'false'); say(v); });
  const st = stage(place, world.card, (bin) => {
    const bl = now.words.map((w) => block(bin, w.t)); const at = rows(bl, 8);
    bl.forEach((b, i) => { const [x, y] = at.get(b); drop(b, x, 3.6 + y, 0.15 + i * 0.16); place.pick(b, 'One word, as it was said'); });
  });
  return { ...st, enter() { if (!said) ui.pick($('#says').children[0].value); st.enter(); }, tick(dt, time) { bs.forEach((b, i) => { b.scale.y = quiet(i) ? 0.28 : (still ? 0.5 + 0.5 * Math.abs(Math.sin(i)) : loud(i, time) * 0.72); }); } };
}

/* ---------------- 3: the floor opens for the ums ---------------- */
function tidy(place, world) {
  island(place, 5.6, { squash: 0.5 });
  const hole = new THREE.Mesh(new THREE.CircleGeometry(1.25, 48), flat(INK)); hole.rotation.x = -Math.PI / 2; hole.position.set(0, 0.012, 0.9); hole.scale.y = 0.8; place.add(hole);
  const lid = piece(place, disc(1.25, 0.12, 0.05, 48), HUE.mint, [0, 0.03, 0.9], { line: 0.045 });
  place.pickList = () => place.list;
  return stage(place, world.card, (bin, wait) => {
    const bl = now.words.map((w) => Object.assign(block(bin, w.t), { w0: w })); const at = rows(bl, 8.4);
    lid.position.x = 0;
    bl.forEach((b, i) => { const [x, y] = at.get(b); b.position.set(x, 3.1 + y, 0.2); place.pick(b, b.w0.gone === 'filler' ? 'A filler\nIt means nothing, so it goes' : b.w0.gone === 'repeat' ? 'Said twice\nOnce is enough' : 'This one stays'); });
    const out = bl.filter((b) => b.w0.gone); const keep = bl.filter((b) => !b.w0.gone);
    $('#tidy-say').textContent = out.length ? `Gone: ${out.map((b) => `“${b.text}”`).join(', ')}.` : 'Nothing to tidy in this one.';
    if (out.length) {
      out.forEach((b) => b.body.material.color.set('#f3cbc4'));
      wait(1.0, () => { go(lid.position, { x: 2.7, duration: 0.45, ease: 'power2.inOut' }); });
      out.forEach((b, i) => wait(1.45 + i * 0.3, () => {
        go(b.position, { x: (i - (out.length - 1) / 2) * 0.35, z: 0.9, duration: 0.45, ease: 'power1.in' });
        go(b.position, { y: -3.4, duration: 0.85, delay: 0.1, ease: 'power2.in', onComplete: () => { b.visible = false; } }); go(b.rotation, { z: i % 2 ? 1.6 : -1.6, duration: 0.8 }); go(b.scale, { x: 0.55, y: 0.55, z: 0.55, duration: 0.9 });
      }));
      wait(2.7 + out.length * 0.3, () => go(lid.position, { x: 0, duration: 0.45 }));
    }
    const to = rows(keep, 8.4);
    wait(out.length ? 2.2 + out.length * 0.3 : 0.6, () => keep.forEach((b) => { const [x, y] = to.get(b); go(b.position, { x, y: 3.1 + y, duration: 0.55, ease: 'back.out(1.5)' }); }));
  });
}

/* ---------------- 4: a new order ---------------- */
function grammar(place, world) {
  island(place, 5.6, { squash: 0.5 });
  const flags = [['time first', -3.6, HUE.mango], ['questions last', 3.4, HUE.sky]].map(([t, x, c]) => { const f = group(place, [x, 0, 0.9]); piece(f, pill(0.07, 1.1), INK, [0, 0.6, 0], { line: 0.02 }); const w = t.length * 0.2 + 0.5; piece(f, roundBox(w, 0.62, 0.14, 0.12, 3), c, [0, 1.35, 0], { line: 0.045 }); board(f, w, 0.6, (k, W, H) => { k.fillStyle = INK; k.font = font(32); k.textAlign = 'center'; k.fillText(t, W / 2, H * 0.54); }, [0, 1.35, 0.09], { res: 2.6 }); return f; });
  place.pickList = () => place.list; place.pick(flags[0], 'Say when, then what'); place.pick(flags[1], 'Who, what, where and why go to the end');
  return stage(place, world.card, (bin, wait) => {
    const kept = now.words.filter((w) => !w.gone); const start = kept.map((w) => Object.assign(block(bin, w.t), { wid: w.id }));
    const at = rows(start, 8.4); start.forEach((b) => { const [x, y] = at.get(b); b.position.set(x, 3.2 + y, 0); });
    const ends = now.glosses.map((g) => Object.assign(block(bin, nice(g.gloss), g.moved === 'front' ? HUE.mango : g.moved === 'end' ? HUE.sky : g.spell ? '#f8dcd6' : '#dcefe4'), { g })); const to = rows(ends, 8.4);
    ends.forEach((b) => { b.visible = false; place.pick(b, `${b.g.gloss}\n${MEANS[b.g.gloss] || (b.g.spell ? 'A name, so it will be spelled' : `The sign for “${b.g.from.toLowerCase()}”`)}`); });
    const small = now.dropped.map((id) => kept.find((w) => w.id === id)?.t).filter(Boolean); const moved = now.glosses.filter((g) => g.moved && ends.length > 1);
    $('#grammar-say').textContent = [small.length ? `Dropped: ${small.map((t) => `“${t}”`).join(', ')}.` : '', ...moved.map((g) => `“${g.from.toLowerCase()}” moved to the ${g.moved}.`)].filter(Boolean).join(' ') || 'This one keeps its order.';
    start.filter((b) => now.dropped.includes(b.wid)).forEach((b, i) => wait(1.0 + i * 0.18, () => { go(b.scale, { x: 0.001, y: 0.001, z: 0.001, duration: 0.35, ease: 'back.in(2)', onComplete: () => { b.visible = false; } }); }));
    ends.forEach((b, i) => {
      const from = start.find((s) => s.wid === b.g.id); const [x, y] = to.get(b); const far = Math.abs(from.position.x - x) > 1.2;
      wait(1.7 + i * 0.12, () => {
        b.position.copy(from.position); b.visible = true; from.visible = false;
        if (!still) { b.rotation.x = -Math.PI; go(b.rotation, { x: 0, duration: 0.5 }); }
        go(b.position, { x, duration: 0.8, ease: 'power2.inOut' });
        if (b.g.moved && far && !still) { go(b.position, { y: 4.9, z: 0.8, duration: 0.4, ease: 'power2.out' }); go(b.position, { y: 3.2 + y, z: 0, duration: 0.45, delay: 0.42, ease: 'bounce.out' }); } else go(b.position, { y: 3.2 + y, duration: 0.7 });
      });
    });
  });
}

/* ---------------- 5: a clip, or letters ---------------- */
function choose(place, world) {
  island(place, 5.6, { squash: 0.5 });
  const shelf = (x, c, t, tip) => {
    const s = group(place, [x, 0, 0.7]); piece(s, roundBox(3.6, 0.9, 1.1, 0.18, 4), c, [0, 0.5, 0], { line: 0.055 });
    board(s, 3.2, 0.7, (k, W, H) => { k.fillStyle = INK; k.font = font(40); k.textAlign = 'center'; k.fillText(t, W / 2, H * 0.54); }, [0, 0.5, 0.57], { res: 2.4 }); place.pick(s, tip); return s;
  };
  place.pickList = () => place.list;
  shelf(-2.3, '#c3dfec', 'in dictionary', `The dictionary\n${CLIPS.size} signs so far`); shelf(2.3, '#f6d79e', 'fingerspell', 'Fingerspelling\nFor names, acronyms and new words');
  return stage(place, world.card, (bin, wait) => {
    const bl = now.glosses.map((g) => Object.assign(block(bin, nice(g.gloss), '#dcefe4'), { g })); const at = rows(bl, 8.4, 0.16, 0.95);
    const yes = now.glosses.filter((g) => g.how === 'clip'); const no = now.glosses.filter((g) => g.how === 'spell');
    $('#choose-say').textContent = `${yes.length ? `Signs from the dictionary: ${yes.map((g) => `${g.gloss} (“${means(g.gloss)}”)`).join(', ')}.` : 'No dictionary signs in this one.'}${no.length ? ` Fingerspelled: ${no.map((g) => [...g.gloss].join('-')).join(', ')}.` : ''}`;
    // where everything will sit on its shelf
    const clips = bl.filter((b) => b.g.how === 'clip'); const seats = rows(clips, 4.1, 0.14, 0.98); const low = Math.max(0, ...clips.map((b) => -seats.get(b)[1]));
    const letters = []; const total = now.units.filter((u) => u.kind === 'letter').length; const per = Math.min(6, total);
    bl.forEach((b, i) => {
      const [x, y] = at.get(b); b.position.set(x, 4.3 + y, 0);
      place.pick(b, `${b.g.gloss}\n${b.g.how === 'clip' ? `Means “${means(b.g.gloss)}”. In the dictionary` : 'Not in the dictionary: fingerspelled'}`);
      wait(0.9 + i * 0.22, () => {
        if (b.g.how === 'clip') {
          b.body.material.color.set(HUE.sky); const [sx, sy] = seats.get(b); const k = 0.82;
          go(b.position, { x: -2.35 + sx * k, y: 1.36 + (sy + low) * k, z: 0.7, duration: 0.6, ease: 'power2.inOut' }); go(b.scale, { x: k, y: k, z: k, duration: 0.5 });
        } else {
          const ls = now.units.filter((u) => u.kind === 'letter' && u.id === b.g.id); b.visible = false;
          ls.forEach((u) => { const l = block(bin, u.letter, HUE.mango); l.position.copy(b.position); letters.push(l); const n = letters.length - 1; place.pick(l, `The letter ${u.letter}`); go(l.position, { x: 2.35 + ((n % 6) - (per - 1) / 2) * 0.6, y: 1.33 + Math.floor(n / 6) * 0.72, z: 0.7, duration: 0.6, delay: (n % 9) * 0.05, ease: 'back.out(1.2)' }); l.scale.setScalar(0.74); });
        }
      });
    });
  });
}

/* ---------------- 6: the hand ---------------- */
function spell(place) {
  island(place, 4.4, { squash: 0.55 });
  const hand = makeHand(place, [0, 2.75, 0], { scale: 1.9 });
  const row = group(place, [0, 6.35, 0]); let tiles = []; let text = ''; let i = -1; let t = 0; let mine = false; let on = false;
  place.pick(hand, () => (i >= 0 && text[i] ? `The letter ${text[i]}` : 'Ready when you are'), () => start(text));
  function start(s) {
    text = s; clear(row); i = -1; t = still ? 0 : 0.6; tiles = [...text].map((c) => block(row, c)); const at = rows(tiles, 9, 0.12);
    tiles.forEach((b) => b.position.set(at.get(b)[0], 0, 0)); const w = tiles.reduce((a, b) => a + b.w + 0.12, 0); row.scale.setScalar(Math.min(1, 6.6 / Math.max(1, w)));
    if (still) { i = 0; light(); hand.pose(LETTERS.includes(text[0]) ? text[0] : 'rest', true); }
  }
  const light = () => tiles.forEach((b, k) => { b.body.material.color.set(k === i ? HUE.mango : k < i ? '#dcefe4' : HUE.white); go(b.position, { y: k === i ? 0.18 : 0, duration: 0.2 }); });
  const clean = (s) => s.toUpperCase().normalize('NFD').replace(/[^A-Z]/g, '').slice(0, 14);
  $('#name').addEventListener('submit', (e) => { e.preventDefault(); const s = clean($('#name-text').value); if (!s) return; mine = true; start(s); });
  const fromSentence = () => { const g = now.glosses.find((x) => x.how === 'spell'); const s = clean(g ? nice(g.gloss) : ''); return s || 'NIKITA'; };
  listeners.push(() => { if (!mine && on) start(fromSentence()); });
  return {
    enter() { on = true; if (!mine || !text) start(fromSentence()); }, leave() { on = false; },
    tick(dt, time, active) {
      hand.tick(dt); if (still || !active || !text) return;
      t -= dt; if (t > 0) return;
      i += 1; if (i > text.length) i = 0;
      if (i === text.length) { hand.pose('rest'); light(); t = 1.6; return; }
      const c = text[i]; hand.pose(c); light(); t = c === 'J' || c === 'Z' ? 1.7 : 1.15;
      if (i && text[i - 1] === c) { hand.wrist.position.x -= 0.35; }                      // a doubled letter slides
    },
  };
}

/* ---------------- 7: how it scored ---------------- */
function today(place) {
  island(place, 5.4, { squash: 0.55 });
  const sets = [['clean', 7, 7, 'Clear sentences'], ['messy', 4, 4, 'With ums and stutters'], ['new words', 3, 5, 'With names and words it hadn’t met']];
  const cells = [];
  sets.forEach(([name, ok, n, tip], s) => {
    const x = (s - 1) * 3.0; word(place, name, 0.46, [x, 0.1, 2.35], { face: true });
    for (let k = 0; k < n; k += 1) {
      const g = group(place, [x + ((k % 2) - 0.5) * 0.98, 0.45 + Math.floor(k / 2) * 0.9, 0.2]); const good = k < ok;
      piece(g, roundBox(0.86, 0.8, 0.7, 0.2, 4), good ? HUE.mint : HUE.punch, [0, 0, 0], { line: 0.05 });
      board(g, 0.6, 0.6, (c, w, h) => (good ? tick(c, w / 2, h / 2, w * 0.6) : cross(c, w / 2, h / 2, w * 0.56)), [0, 0, 0.37], { res: 3 });
      place.pick(g, `${tip}\n${ok} of ${n} exactly right`, () => go(g.rotation, { y: `+=${Math.PI * 2}`, duration: 0.6 })); cells.push(g);
    }
  });
  $('#restart').addEventListener('click', () => { document.querySelector('.rail a:nth-child(2)').click(); });
  return { enter(first) { if (first && !still) cells.forEach((c, i) => { const y = c.position.y; c.position.y = y + 6; go(c.position, { y, duration: 0.55, delay: i * 0.05, ease: 'bounce.out' }); }); } };
}

const D = 27;
await createWorld({
  robot: { knob: HUE.sky },
  stops: [
    { at: [0, 0, 0], size: [11.6, 6.8], aim: [0, 2.35, 0], pitch: 10, robot: [-1.0, 0, 1.6, 0.2], build: voice },
    { at: [D, 1, -3], size: [11.6, 7.2], aim: [0, 2.35, 0], pitch: 10, robot: [4.2, 0, 1.3, -0.5], build: hear },
    { at: [D * 2, 0, 2], size: [11.6, 6.8], aim: [0, 1.9, 0], pitch: 17, robot: [-3.7, 0, 1.0, 0.5], build: tidy },
    { at: [D * 3, 1, -2], size: [11.6, 7.0], aim: [0, 2.2, 0], pitch: 12, robot: [0, 0, 1.0, 0], build: grammar },
    { at: [D * 4, 0, 2], size: [11.6, 7.0], aim: [0, 2.25, 0], pitch: 12, robot: [0, 0, 2.05, 0], build: choose },
    { at: [D * 5, 1, -2], size: [9.4, 8.4], aim: [0, 3.2, 0], pitch: 6, robot: [-3.0, 0, 1.0, 0.5], build: spell },
    { at: [D * 6, 0, 0], size: [11.0, 6.4], aim: [0, 1.75, 0], pitch: 15, robot: [-4.55, 0, 0.9, 0.3], build: today },
  ],
});
