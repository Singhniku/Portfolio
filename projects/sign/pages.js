/* The boards on the other pages. Each is built the first time its page is opened. */
import { h, s, swap, chips, icon, bindTip, lamp, setLamp, onScreen, narrow, STILL } from '../kit/kit.js';
import { space, THREE } from '../kit/space.js';
import { robot, piece, group, sheet, board, roundBox, pill, ball, disc, ring, HUE, INK, font } from '../kit/toy.js';
import { makeHand, LETTERS, DIGITS } from '../js/hand.js';
import { ready } from './try.js';
import { fetchClip } from './film.js';
import { poster } from './cross.js';

const gs = () => window.gsap;
const box = (root, ...kids) => { const b = h('div', { class: 'board' }, kids); root.append(b); return b; };
const sayLine = () => h('p', { class: 'says', 'aria-live': 'polite' });
const shot = (file) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = poster(file); });
const inTry = (text) => { location.hash = '#try'; const go = () => (window.signPage ? (document.getElementById('sentence').value = text, window.signPage.run(text)) : setTimeout(go, 200)); setTimeout(go, 80); };

/* ---------- how it works: a belt with five machines ---------- */
const STOPS = [
  ['Listen', 'Your browser writes down what you say. If it can’t, a speech model on your own device does it.'],
  ['Drop small words', 'Words like “is” and “the” have no sign of their own, so they fall off the belt.'],
  ['Change the order', 'Time words hop to the front. Question words hop to the end.'],
  ['Find each sign', 'Every word is looked up in a set of 224 signs. A word that isn’t there gets spelled.'],
  ['Make one video', 'The sign videos are joined on one screen, with captions.'],
];
export async function how(root) {
  const D = await ready(); const g = gs(); const b = box(root); const slim = narrow(); const X = [-6.2, -3.1, 0, 3.1, 6.2];
  const S = space(b, { alt: 'Word cards ride on a belt past five machines and end up as one video on a screen', height: 370, wide: slim ? 5.4 : 15.4, high: 4.9, look: [0, 1.62, 0], from: [0, 3.6, 16], turn: 0.3, shadow: 11 });
  const world = group(S.scene); const belt = piece(world, roundBox(15.4, 0.34, 1.5, 0.16, 4), HUE.lilac, [0, 0.35, 0.5]); belt.castShadow = false;
  for (let x = -7; x <= 7; x += 2) piece(world, disc(0.24, 1.2, 0.06, 24), HUE.grey, [x, 0.02, 0.5], { rot: [Math.PI / 2, 0, 0] });
  const gate = (x, color) => { const m = group(world, [x, 0, -1.1]); for (const k of [-1, 1]) piece(m, roundBox(0.34, 2.3, 0.5, 0.14), color, [k * 0.95, 1.15, 0]); piece(m, roundBox(2.3, 0.6, 0.64, 0.2), color, [0, 2.45, 0]); return m; };
  const mic = group(world, [X[0], 0, -1.1]); piece(mic, disc(0.75, 0.24), HUE.slate, [0, 0.12, 0]); piece(mic, pill(0.09, 1.1), INK, [0, 0.9, 0], { line: 0 }); const capsule = piece(mic, pill(0.52, 0.55), HUE.punch, [0, 2.1, 0]); for (const y of [1.85, 2.1, 2.35]) piece(mic, ring(0.53, 0.035), HUE.white, [0, y, 0], { rot: [Math.PI / 2, 0, 0], line: 0 });
  const tidy = gate(X[1], HUE.violet); const brush = piece(tidy, roundBox(1.5, 0.34, 0.34, 0.15), HUE.mango, [0, 1.85, 0.1]); const pail = group(world, [X[1], -0.35, 1.85]); piece(pail, disc(0.7, 0.7, 0.12), HUE.sky, [0, 0.3, 0]); piece(pail, disc(0.56, 0.04, 0.02), HUE.slate, [0, 0.66, 0], { line: 0 });
  const swapper = group(world, [X[2], 0, -1.2]); piece(swapper, roundBox(1.9, 0.5, 1.1, 0.16), HUE.mint, [0, 0.55, 0]); const bot = robot(swapper, [0, 0.8, 0.1], { scale: 1.05 });
  const shelf = group(world, [X[3], 0, -1.1]); piece(shelf, roundBox(2.3, 2.7, 0.8, 0.2), HUE.mango, [0, 1.4, 0]); const drawers = []; for (let r = 0; r < 3; r += 1) for (let c = 0; c < 2; c += 1) { const d = group(shelf, [-0.5 + c, 0.75 + r * 0.72, 0.42]); piece(d, roundBox(0.88, 0.58, 0.14, 0.07), HUE.white, [0, 0, 0], { line: 0.03 }); piece(d, ball(0.07, 12, 8), INK, [0, 0, 0.1], { line: 0 }); drawers.push(d); }
  const tv = group(world, [X[4], 0, -1.1]); piece(tv, roundBox(2.7, 2.15, 0.34, 0.2), HUE.slate, [0, 1.95, 0]); piece(tv, disc(0.7, 0.2), HUE.slate, [0, 0.12, 0]); piece(tv, pill(0.12, 0.5), INK, [0, 0.6, 0], { line: 0 });
  let onTv = null; const glass = board(tv, 2.36, 1.77, (c, w, hh) => { c.fillStyle = '#14706c'; c.fillRect(0, 0, w, hh); if (onTv) c.drawImage(onTv, 0, 0, w, hh); }, [0, 1.95, 0.19]);
  const tags = [mic, tidy, swapper, shelf, tv].map((m, i) => { const tag = S.label(m, STOPS[i][0], { up: [3.25, 3.25, 3.1, 3.25, 3.45][i] }); S.pick(m, STOPS[i][0], () => only(i)); return tag; });

  const train = group(world, [X[0], 0.95, 0.62]); let tl = null; let turn = 0; const info = sayLine(); let spin = 0;
  const label = (c, w, hh, t) => { c.fillStyle = INK; c.font = font(40, { weight: 700 }); c.textAlign = 'center'; c.fillText(t, w / 2, hh / 2 + 2); };
  async function load(text) {
    const my = turn += 1; tl?.kill(); const p = D.plan(text); const pics = await Promise.all(p.units.map((u) => (u.kind === 'sign' ? shot(D.signs[u.key].file) : null))); if (my !== turn) return; train.clear(); onTv = null; glass.redraw();
    const wide = p.words.map((w) => 0.42 + w.t.length * 0.2); const line = (list, size, gap = 0.16) => { const all = list.reduce((a, k) => a + size(k) + gap, -gap); let x = -all / 2; return list.map((k) => { const at = x + size(k) / 2; x += size(k) + gap; return at; }); };
    const cards = p.words.map((w, k) => { const c = sheet(train, wide[k], 0.72, (ctx, cw, ch) => label(ctx, cw, ch, w.t), [0, 0, 0], { rot: [-0.18, 0, 0] }); return c; });
    const units = p.units.filter((u) => u.src.length); const film = units.map((u, k) => { const im = pics[p.units.indexOf(u)]; const c = sheet(train, 1.16, 1.02, (ctx, cw, ch) => { ctx.fillStyle = '#14706c'; ctx.fillRect(0, 0, cw, ch * 0.76); if (im) ctx.drawImage(im, 0, 0, cw, ch * 0.76); ctx.fillStyle = INK; ctx.font = font(17, { weight: 700 }); ctx.textAlign = 'center'; ctx.fillText(u.label, cw / 2, ch * 0.89, cw); }, [0, 0.14, 0], { rot: [-0.18, 0, 0] }); c.visible = false; return c; });
    const at0 = line(cards.map((_, k) => k), (k) => wide[k]); const kept = cards.map((_, k) => k).filter((k) => !p.words[k].out); const at1 = line(kept, (k) => wide[k]); const signOrder = units.map((u) => u.src[0]); const at2 = line(signOrder, (k) => wide[k]); const at3 = line(units.map((_, k) => k), () => 1.16, 0.12);
    tl = g.timeline({ paused: true, onUpdate: () => S.draw(), onComplete: () => mark(-1) });
    tl.add('s0').set(train.position, { x: X[0] }, 0); cards.forEach((c, k) => { c.scale.setScalar(0.001); c.position.set(0, 1.1, -1.4); tl.to(capsule.scale, { x: 1.12, y: 0.94, z: 1.12, duration: 0.12, yoyo: true, repeat: 1 }, 0.1 + k * 0.28).to(c.scale, { x: 1, y: 1, z: 1, duration: 0.3, ease: 'back.out(1.6)' }, 0.14 + k * 0.28).to(c.position, { x: at0[k], y: 0, z: 0, duration: 0.45, ease: 'power2.out' }, 0.14 + k * 0.28); });
    tl.add('s1', '+=0.25').to(train.position, { x: X[1], duration: 1, ease: 'power1.inOut' }, 's1'); let n = 0;
    cards.forEach((c, k) => { if (!p.words[k].out) return; tl.to(c.position, { x: 0, y: -0.75, z: 1.55, duration: 0.5, ease: 'power2.in' }, `s1+=${1 + n * 0.16}`).to(c.scale, { x: 0.35, y: 0.35, z: 0.35, duration: 0.5 }, '<').to(c.rotation, { z: 0.9, duration: 0.5 }, '<').set(c, { visible: false }); n += 1; });
    kept.forEach((k, i) => tl.to(cards[k].position, { x: at1[i], duration: 0.4, ease: 'power1.inOut' }, `s1+=${1.35 + n * 0.16}`));
    tl.add('s2', '+=0.2').to(train.position, { x: X[2], duration: 1, ease: 'power1.inOut' }, 's2'); const moved = signOrder.filter((k, i) => kept[i] !== k); let m = 0;
    signOrder.forEach((k, i) => { const up = units[i].moved; const t = `s2+=${1.05 + (up ? 0.25 * m++ : 0)}`; tl.to(cards[k].position, { x: at2[i], duration: 0.7, ease: 'power1.inOut' }, t); if (up) tl.to(cards[k].position, { y: 1.05, duration: 0.35, yoyo: true, repeat: 1, ease: 'power1.out' }, t); }); if (!moved.length) tl.to({}, { duration: 0.3 }); tl.call(() => bot.hop());
    tl.add('s3', '+=0.35').to(train.position, { x: X[3], duration: 1, ease: 'power1.inOut' }, 's3');
    signOrder.forEach((k, i) => { const t = `s3+=${1 + i * 0.3}`; const d = drawers[(i * 3 + 1) % 6]; tl.to(d.position, { z: 0.85, duration: 0.16, yoyo: true, repeat: 1 }, t).to(cards[k].scale, { x: 0.02, duration: 0.16 }, t).set(cards[k], { visible: false }).set(film[i], { visible: true }).fromTo(film[i].scale, { x: 0.02 }, { x: 1, duration: 0.2, ease: 'back.out(2)' }); film[i].position.x = at2[i]; tl.to(film[i].position, { x: at3[i], duration: 0.3 }, `s3+=${1.2 + signOrder.length * 0.3}`); });
    tl.add('s4', '+=0.3').to(train.position, { x: X[4], duration: 1, ease: 'power1.inOut' }, 's4');
    film.forEach((c, i) => { const t = `s4+=${1.05 + i * 0.75}`; tl.to(c.position, { x: 0, y: 1, z: -1.4, duration: 0.45, ease: 'power2.in' }, t).to(c.scale, { x: 0.9, y: 0.9, z: 0.9, duration: 0.45 }, t).set(c, { visible: false }); const u = units[i]; const im = pics[p.units.indexOf(u)]; tl.call(() => { onTv = im; glass.redraw(im ? undefined : (q, w, hh) => { q.fillStyle = '#14706c'; q.fillRect(0, 0, w, hh); q.fillStyle = '#fff'; q.font = font(30, { weight: 700 }); q.textAlign = 'center'; q.fillText(u.label, w / 2, hh / 2, w - 20); }); if (im) glass.redraw((q, w, hh) => q.drawImage(im, 0, 0, w, hh)); }); });
    tl.call(() => bot.hop(), null, '+=0.3').add('s5');
    for (let i = 0; i < 5; i += 1) tl.call(() => mark(i), null, `s${i}+=0.01`);
    if (STILL) { tl.progress(0.74); mark(3); S.draw(); } else { mark(0); wait(); }
  }
  const mark = (i) => { steps.set(i); if (slim) tags.forEach((t, k) => t.show(k === (i < 0 ? 4 : i))); info.textContent = i < 0 ? 'Done: one sentence, one video.' : STOPS[i][1]; }; let hold = true; const wait = () => { hold = true; };
  const only = (i) => { if (!tl) return; mark(i); hold = false; tl.pause(); if (STILL) { tl.seek(`s${i + 1}-=0.05`); mark(i); S.draw(); return; } tl.tweenFromTo(`s${i}`, `s${i + 1}`, { onComplete: () => mark(i) }); mark(i); };
  S.tick((dt) => { spin += dt; brush.rotation.x = spin * 5; bot.look.x = Math.max(-1, Math.min(1, (train.position.x - X[2]) / 4)); bot.look.y = -0.4; bot.tick(dt); if (slim) world.position.x = -train.position.x; if (hold && tl && dt && onScreen(S.box)) { hold = false; tl.play(0); } });
  const sentences = chips([['Where is the bathroom?', 'Where is the bathroom?'], ['I will visit my friend tomorrow', 'I will visit my friend tomorrow'], ['What is your name?', 'What is your name?']], 'Where is the bathroom?', (v) => load(v), 'Sentence');
  const steps = chips(STOPS.map(([t], i) => [i, t]), 0, (i) => only(Number(i)), 'Step'); const again = h('button', { class: 'btn', type: 'button', onclick: () => { onTv = null; glass.redraw(); hold = false; if (STILL) return; tl.pause(); tl.restart(); } }, icon('again'), 'Run it again');
  b.prepend(sentences); b.append(h('div', { class: 'how-keys' }, steps, again), info); root.closest('.page').addEventListener('hidden', () => tl?.pause()); root.closest('.page').addEventListener('shown', () => { if (tl && !STILL && tl.progress() < 1 && !hold) tl.play(); });
  load('Where is the bathroom?');
}

/* ---------- word order: a small game on the real rules ---------- */
const PUZZLES = ['Where is the bathroom?', 'I work at the hospital today.', 'I am not ready.', 'What time is the meeting today?', 'My sister is a teacher.', 'Why are you sad?'];
export async function order(root) {
  const D = await ready(); const b = box(root); let pz = 0; const line = h('ol', { class: 'cards-line', 'aria-label': 'Signs, in your order' }); const bin = h('ol', { class: 'cards-line bin', 'aria-label': 'Left out' }); const info = sayLine();
  const rules = [['time', 'Time goes first', 'clock'], ['small', 'Small words drop out', 'cross'], ['wh', 'Question words go last', 'search'], ['not', 'NOT follows its word', 'swap']].map(([k, t, i]) => h('li', { 'data-k': k }, icon(i), t));
  let want = []; let out = []; const text = (c) => c.dataset.t; const flip = (act) => { const all = [...b.querySelectorAll('.wcard')]; const was = new Map(all.map((c) => [c, c.getBoundingClientRect()])); act(); if (STILL) return; for (const c of all) { if (c.classList.contains('held')) continue; const a = was.get(c); const z = c.getBoundingClientRect(); const dx = a.left - z.left; const dy = a.top - z.top; if (dx || dy) c.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: 340, easing: 'cubic-bezier(.3,0,.2,1)' }); } };
  const clean = () => { for (const c of b.querySelectorAll('.wcard')) c.classList.remove('ok', 'bad'); for (const r of rules) r.classList.remove('on'); };
  function card(t, i) {
    const c = h('button', { class: 'wcard', type: 'button', 'data-t': t, 'data-i': i, 'aria-label': `${t}. Arrow keys move it, and Delete leaves it out.` }, t); const li = h('li', null, c); let off = null;
    c.onpointerdown = (e) => { if (e.button) return; c.setPointerCapture(e.pointerId); const r = c.getBoundingClientRect(); off = { x: e.clientX - r.left, y: e.clientY - r.top, sx: e.clientX, sy: e.clientY }; clean(); };
    const follow = (e) => { c.style.transform = 'none'; const r = c.getBoundingClientRect(); c.style.transform = `translate(${e.clientX - off.x - r.left}px, ${e.clientY - off.y - r.top}px)`; };
    c.onpointermove = (e) => {
      if (!off || Math.hypot(e.clientX - off.sx, e.clientY - off.sy) < 4) return; c.classList.add('held');
      const zone = [line, bin].find((z) => { const r = z.getBoundingClientRect(); return e.clientY > r.top - 8 && e.clientY < r.bottom + 8; }) || li.parentElement; const near = [...zone.children].filter((x) => x !== li).map((x) => [x, x.getBoundingClientRect()]).find(([, r]) => e.clientY < r.bottom + 6 && e.clientX < r.left + r.width / 2);
      const next = near ? near[0] : null; if (li.parentElement !== zone || (li.nextElementSibling !== next && li !== next)) flip(() => zone.insertBefore(li, next)); follow(e);
    };
    c.onpointerup = () => { off = null; c.classList.remove('held'); c.style.transform = ''; };
    c.onpointercancel = c.onpointerup;
    c.onkeydown = (e) => { const z = li.parentElement; const act = { ArrowLeft: () => li.previousElementSibling && z.insertBefore(li, li.previousElementSibling), ArrowRight: () => li.nextElementSibling && z.insertBefore(li.nextElementSibling, li), Delete: () => bin.append(li), Backspace: () => bin.append(li), ArrowDown: () => bin.append(li), ArrowUp: () => line.append(li) }[e.key]; if (act) { e.preventDefault(); e.stopPropagation(); clean(); flip(act); c.focus(); } };
    return li;
  }
  function load(k) { pz = k; const p = D.plan(PUZZLES[k]); out = p.words.map((w, i) => (w.out ? i : -1)).filter((i) => i >= 0); want = p.units.flatMap((u) => u.src); swap(line, p.words.map((w, i) => card(w.t, i))); swap(bin); info.textContent = ''; clean(); order.plan = p; }
  const mine = () => [...line.querySelectorAll('.wcard')].map((c) => Number(c.dataset.i));
  const why = () => { const p = order.plan; const on = { time: p.units.some((u) => u.moved === 'front'), small: out.length > 0, wh: p.units.some((u) => u.moved === 'end'), not: p.units.some((u) => u.moved === 'after') }; for (const r of rules) r.classList.toggle('on', on[r.dataset.k]); };
  const check = () => { const got = mine(); let ok = 0; line.querySelectorAll('.wcard').forEach((c, i) => { const good = want[i] === Number(c.dataset.i); ok += good; c.classList.add(good ? 'ok' : 'bad'); }); bin.querySelectorAll('.wcard').forEach((c) => c.classList.add(out.includes(Number(c.dataset.i)) ? 'ok' : 'bad')); const all = ok === want.length && got.length === want.length; info.textContent = all ? 'That is the order the page signs it in.' : 'Not yet. The marked cards belong somewhere else.'; if (all) why(); };
  const show = () => { clean(); flip(() => { const by = new Map([...b.querySelectorAll('.wcard')].map((c) => [Number(c.dataset.i), c.parentElement])); for (const i of want) line.append(by.get(i)); for (const i of out) bin.append(by.get(i)); }); why(); info.textContent = `${order.plan.units.map((u) => u.label).join(' ')}`; };
  b.append(chips(PUZZLES.map((t, i) => [i, t]), 0, (v) => load(Number(v)), 'Sentence'), h('div', { class: 'order-in' }, h('div', null, h('h3', null, 'Sign order'), line), h('div', null, h('h3', null, 'Left out'), bin)), h('div', { class: 'row' }, h('button', { class: 'btn', type: 'button', onclick: check }, icon('check'), 'Check'), h('button', { class: 'btn quiet', type: 'button', onclick: show }, 'Show me'), h('button', { class: 'btn quiet', type: 'button', onclick: () => inTry(PUZZLES[pz]) }, icon('play'), 'Watch it signed')), info, h('ul', { class: 'rules', 'aria-label': 'The rules. The ones this sentence uses light up.' }, rules));
  load(0);
}

/* ---------- fingerspelling ---------- */
export async function spell(root) {
  const b = box(root); const slim = narrow(); const S = space(b, { alt: 'A hand that spells letters', height: 420, wide: slim ? 3.6 : 6, high: 4.1, look: [0, 0.1, 0], from: [0, 0.5, 12], turn: 1.3, shadow: 5 });
  const hand = makeHand(S.scene, [0, 0.1, 0], { scale: 1.05 }); const big = h('div', { class: 'spell-now', 'aria-hidden': 'true' }); S.box.append(big); let list = [...'NIKITA']; let at = 0; let run = !STILL; let left = 0.9;
  const field = h('input', { class: 'findbox', id: 'spellbox', value: 'Nikita', maxlength: '14', autocomplete: 'off', 'aria-label': 'A name to spell' }); const row = h('div', { class: 'letters', role: 'group', 'aria-label': 'Letters of the name' }); const play = h('button', { class: 'btn', type: 'button' }); const info = h('div', { class: 'sr', 'aria-live': 'polite' });
  const face = () => swap(play, icon(run ? 'pause' : 'play'), run ? 'Pause' : 'Play'); const set = (c) => { big.textContent = c; hand.pose(c, STILL); if (STILL) { for (let i = 0; i < 60; i += 1) hand.tick(1 / 60); S.draw(); } for (const x of all.children) x.setAttribute('aria-pressed', String(x.textContent === c)); };
  const go = (i) => { at = (i + list.length) % Math.max(1, list.length); [...row.children].forEach((x, k) => x.setAttribute('aria-pressed', String(k === at))); if (list.length) set(list[at]); left = /[JZ]/.test(list[at]) ? 1.5 : 1; };
  const fill = () => { list = [...field.value.normalize('NFD').toUpperCase()].filter((c) => /[A-Z0-9]/.test(c)); swap(row, list.map((c, i) => h('button', { class: 'letter', type: 'button', onclick: () => { run = false; face(); go(i); info.textContent = c; } }, c))); go(0); };
  const all = h('div', { class: 'letters abc', role: 'group', 'aria-label': 'All letters and numbers' }, [...LETTERS, ...DIGITS].map((c) => h('button', { class: 'letter', type: 'button', onclick: () => { run = false; face(); for (const x of row.children) x.setAttribute('aria-pressed', 'false'); set(c); } }, c)));
  const turn = h('input', { type: 'range', min: '-170', max: '170', value: '0', 'aria-label': 'Turn the hand', oninput: () => { hand.rotation.y = (Number(turn.value) * Math.PI) / 180; S.draw(); } });
  field.oninput = () => { run = !STILL; face(); fill(); }; play.onclick = () => { run = !run; face(); if (run) go(at); };
  S.tick((dt) => { hand.tick(dt); if (run && dt && list.length) { left -= dt; if (left < 0) go(at + 1); } });
  b.prepend(h('div', { class: 'spell-top' }, field, play, h('button', { class: 'btn quiet', type: 'button', onclick: () => { run = false; face(); go(at - 1); } }, 'Back'), h('button', { class: 'btn quiet', type: 'button', onclick: () => { run = false; face(); go(at + 1); } }, 'Next')), row); b.append(h('label', { class: 'turner' }, h('span', null, 'Turn the hand'), turn), all, info); face(); fill();
}

/* ---------- the dictionary ---------- */
const GROUPS = [
  ['Greetings', 'HELLO THANK-YOU PLEASE SORRY YES NO NICE'], ['People', 'IX-ME IX-YOU IX-WE IX-THEY POSS-ME POSS-YOU FRIEND FAMILY MOTHER FATHER SISTER BROTHER BABY CHILD CHILDREN TEACHER STUDENT DOCTOR NURSE PEOPLE MAN WOMAN BOY GIRL DEAF HEARING INTERPRETER NAME'],
  ['Questions', 'WHO WHAT WHEN WHERE WHY HOW QUESTION'], ['Time', 'MORNING AFTERNOON TODAY TOMORROW YESTERDAY NOW LATER SOON WEEK DAY TIME YEAR MONTH ALWAYS NEVER SOMETIMES AGAIN FUTURE BIRTHDAY EVERY'],
  ['Feelings', 'HAPPY SAD TIRED HUNGRY THIRSTY SICK LOVE LIKE HOPE WORRY CRY LAUGH SMILE FEEL WANT NEED FINE'], ['Places', 'HOME HOUSE SCHOOL HOSPITAL CITY COUNTRY WORLD SHOP OFFICE COLLEGE UNIVERSITY LIBRARY RESTAURANT AIRPORT CHURCH BATHROOM HERE CLASS'],
  ['Things', 'WATER COFFEE TEA MILK APPLE DOG CAT BOOK TELEPHONE COMPUTER CAR BUS TRAIN MONEY DOOR TABLE BED MUSIC MOVIE GAME PARTY PROBLEM WEATHER RAIN SNOW MEETING LANGUAGE SIGN'],
  ['Describing', 'GOOD BAD HOT COLD BIG SMALL NEW OLD BEAUTIFUL BUSY READY IMPORTANT EASY HARD FAST SLOW RIGHT WRONG SAME DIFFERENT MORE MANY ALL ALSO NOT'], ['Numbers', 'ONE FOUR FIVE SIX SEVEN EIGHT NINE TEN'],
];
export async function signs(root) {
  const D = await ready(); const taken = new Set(GROUPS.flatMap(([, l]) => l.split(' '))); const groups = [...GROUPS.map(([t, l]) => [t, l.split(' ').filter((k) => D.signs[k])]), ['Doing', Object.keys(D.signs).filter((k) => !/^(IX-HE|IX-SHE|THERE)$/.test(k) && !taken.has(k))]];
  const find = h('input', { class: 'findbox', type: 'search', placeholder: 'Find a sign', 'aria-label': 'Find a sign', autocomplete: 'off' }); const now = h('p', { class: 'muted', role: 'status' }); const list = h('div', { class: 'dict' }); let only = 'All'; let cur = null;
  const quiet = () => { if (!cur) return; cur.video?.remove(); cur.el.classList.remove('live'); cur = null; };
  const play = async (el, k, loud) => {
    if (cur?.el === el) { if (loud && cur.video) { cur.video.currentTime = 0; cur.video.play().catch(() => {}); } if (loud) tell(k); return; } quiet(); const me = cur = { el }; el.classList.add('live'); if (loud) tell(k);
    try { const v = h('video', { playsinline: true, 'aria-hidden': 'true' }); v.muted = true; v.src = await fetchClip(D.signs[k].file); if (cur !== me) return; me.video = v; v.onplaying = () => { if (cur === me) el.querySelector('.dpic').append(v); }; await v.play(); } catch { if (cur === me && loud) now.textContent = 'This video didn’t load. Press it again.'; }
  };
  const name = (k) => ({ 'IX-YOU': 'you', 'IX-ME': 'I, me', 'POSS-YOU': 'your', FUTURE: 'will' }[k] || D.signs[k].means);
  const tell = (k) => swap(now, `“${name(k)}” is playing. `, h('a', { href: `https://aslsignbank.com/dictionary/gloss/${D.signs[k].id}.html`, target: '_blank', rel: 'noopener' }, 'See it on ASL Signbank'));
  const secs = groups.map(([t, keys]) => { const grid = h('div', { class: 'dgrid' }, keys.map((k) => { const el = h('button', { class: 'dsign', type: 'button', 'data-key': k, 'data-find': `${k} ${name(k)} ${Object.entries(D.M.words).filter(([, v]) => v === k).map(([w]) => w).join(' ')}`.toLowerCase() }, h('span', { class: 'dpic' }, h('img', { src: poster(D.signs[k].file), alt: '', loading: 'lazy', width: 240, height: 180 })), h('b', null, name(k))); el.onpointerenter = (e) => { if (e.pointerType === 'mouse' && !STILL) play(el, k); }; el.onpointerleave = (e) => { if (e.pointerType === 'mouse') quiet(); }; el.onclick = () => play(el, k, true); return el; })); return h('section', { 'data-g': t }, h('h3', null, t), grid); }); swap(list, secs);
  const sift = () => { const q = find.value.trim().toLowerCase(); const same = q.length > 2 ? D.plan.lookup(q) : null; let n = 0; for (const sec of secs) { let some = 0; for (const el of sec.querySelectorAll('.dsign')) { const ok = (!q || el.dataset.find.split(' ').some((w) => w.startsWith(q)) || el.dataset.key === same) && (only === 'All' || sec.dataset.g === only); el.hidden = !ok; some += ok; } sec.hidden = !some; n += some; } now.textContent = n ? `${n} ${n === 1 ? 'sign' : 'signs'}` : 'That word has no sign here yet, so the page spells it.'; };
  find.oninput = sift; box(root, h('div', { class: 'dict-top' }, find, now), chips(['All', ...groups.map(([t]) => t)].map((t) => [t, t]), 'All', (v) => { only = v; sift(); }, 'Group'), list); sift(); root.closest('.page').addEventListener('hidden', quiet);
}

/* ---------- tests ---------- */
const PLAIN = { 'IX-ME': 'I', 'POSS-ME': 'MY', 'IX-YOU': 'YOU', 'POSS-YOU': 'YOUR', 'IX-WE': 'WE', 'IX-HE': 'HE', 'IX-SHE': 'SHE', 'IX-THEY': 'THEY', 'THANK-YOU': 'THANK YOU' };
const plain = (g) => g.split(' ').map((w) => PLAIN[w] || (w.startsWith('fs:') ? [...w.slice(3)].join('-') : w)).join(' ');
export async function tests(root) {
  const D = await ready(); const get = (f) => fetch(new URL(f, import.meta.url)).then((r) => r.json()); const [T, G, E] = await Promise.all([get('tests.json'), get('../data/sign-guide.json'), get('everyday.json')]);
  const page = T.tests.map((t) => { const p = D.plan(t.en ?? t.say); const got = p.units.map((u) => u.label).join(' '); return { say: t.say || '(nothing typed)', en: t.en, want: t.want.split('|').find((w) => w === got) || t.want.split('|')[0], got, ok: t.want.split('|').includes(got), unsure: t.unsure }; });
  const ref = (rows) => rows.map(([, say, want, got]) => ({ say, want: plain(want), got: plain(got), ok: want === got })); const day = E.sentences.map((say) => { const u = D.plan(say).units; return { say, units: u, have: u.filter((x) => x.kind === 'sign' || x.hand).length, all: u.length }; });
  const b = box(root); const grid = h('div', { class: 'lamps' }); const info = h('div', { class: 'panel-info tested', 'aria-live': 'polite' }); const sum = h('p', { class: 'big' }); const knob = h('label', { class: 'switch' }, h('input', { type: 'checkbox', checked: true }), h('span', null, 'Remove “um” and repeated words')); const note = h('p', { class: 'muted' });
  const line = (t, v) => h('div', { class: 'tline' }, h('span', { class: 'muted' }, t), h('b', null, v || 'nothing'));
  const open = (x, el) => { for (const c of grid.children) c.setAttribute('aria-pressed', String(c === el)); if (x.units) swap(info, h('h3', null, x.say), h('div', { class: 'wordrow' }, x.units.map((u) => h('span', { class: u.kind }, u.kind === 'sign' ? h('img', { src: poster(D.signs[u.key].file), alt: '' }) : icon('hand'), u.label)))); else swap(info, h('h3', null, x.say), x.en && x.en !== x.say ? line('In English', x.en) : null, line('Expected', x.want), line('Got', x.got), x.unsure ? h('p', { class: 'muted' }, `A signer might choose differently: ${x.unsure}.`) : null); };
  const draw = (list) => swap(grid, list.map((x, i) => { const el = x.units ? h('button', { type: 'button', class: 'cup', 'aria-label': `${x.say} ${x.have} of ${x.all} words have a sign` }, h('i', { style: `height:${100 * x.have / x.all}%` })) : h('button', { type: 'button', class: 'lampkey', 'aria-label': `${x.say}: ${x.ok ? 'right' : 'wrong'}` }, lamp(STILL ? (x.ok ? 'ok' : 'bad') : '')); el.onclick = () => open(x, el); bindTip(el, x.say); if (!x.units && !STILL) setTimeout(() => setLamp(el.firstChild, x.ok ? 'ok' : 'bad'), 120 + i * 18); return el; }));
  const show = (v) => { knob.hidden = v !== 'ref'; const list = v === 'page' ? page : v === 'day' ? day : ref(knob.firstChild.checked ? G.whole.rows : G.broken.rows); draw(list); const ok = list.filter((x) => x.ok).length;
    if (v === 'day') { const have = day.reduce((a, x) => a + x.have, 0); const all = day.reduce((a, x) => a + x.all, 0); sum.textContent = `${have} of ${all} words have a sign`; note.textContent = 'In 100 everyday sentences. A full cup means every word has a sign. Words without one are spelled.'; } else { sum.textContent = `${ok} of ${list.length} exactly right`; note.textContent = v === 'page' ? 'These check the list of signs this page makes. They ran again just now in your browser.' : 'These check the word order rules in my Python project, on its own 16 sentences.'; } open(list.find((x) => !x.ok && !x.units) || list[0], grid.children[Math.max(0, list.findIndex((x) => !x.ok && !x.units))]); };
  let v = 'page'; knob.firstChild.onchange = () => show('ref'); b.append(chips([['page', 'This page'], ['ref', 'My Python project'], ['day', 'Everyday words']], v, (x) => { v = x; show(x); }, 'Test set'), sum, note, knob, grid, info);
  root.append(h('details', { class: 'hood' }, h('summary', null, 'The technical part'), h('p', null, 'The Python project has 54 automated tests, and all of them pass. Its word order scores 0.91 BLEU on the 16 sentences: 1.00 on clear and on messy speech, and 0.72 on sentences with unknown words. Both sets of sentences were written for these same rules, and no Deaf signer has reviewed the expected answers.')));
  show('page');
}

/* ---------- limits: what belongs on the dashed lines ---------- */
const GAPS = [
  ['brows', 'The face', 'Raised eyebrows turn “You understand” into a question. These clips show one calm face.'],
  ['path', 'The way between signs', 'A signer’s hands glide from one sign into the next. My video fades from clip to clip.'],
  ['sense', 'Words with two meanings', '“Right” can mean correct, or the opposite of left. I have one sign for it, and it means correct.'],
  ['judge', 'A Deaf signer’s check', 'Nobody who signs every day has checked these signs or their order yet.'],
];
export async function limits(root) {
  const b = box(root); const hold = h('div', { class: 'gapscene' }); const info = sayLine(); info.textContent = 'Four things are still missing.'; const keys = chips(GAPS.map(([k, t]) => [k, t]), '', (k) => show(k), 'What is missing'); b.append(hold, keys, info); let svg; let hands; let timer = 0; let slim = null;
  const L = { stroke: 'var(--c-line)', 'stroke-width': 3, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }; const gap = (k, ...kids) => { const t = GAPS.find((x) => x[0] === k); const e = s('g', { class: 'gap', 'data-k': k, role: 'button', tabindex: 0, 'aria-label': t[1], onclick: () => show(k), onkeydown: (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); show(k); } } }, kids); return e; };
  function draw() {
    if (slim === narrow()) return; slim = narrow(); const P = slim ? { box: '0 0 400 750', me: [200, 262], sense: [66, 14], judge: [140, 545] } : { box: '0 0 960 430', me: [480, 140], sense: [40, 60], judge: [770, 110] };
    const [x, y] = P.me; const hand = (dx) => s('g', { class: 'hand', transform: `translate(${x + dx} ${y + 150})` }, s('circle', { r: 21, fill: 'var(--c-skin)', ...L }), s('path', { d: 'M-8 -18V-36M0 -20V-40M8 -18V-36', fill: 'none', stroke: 'var(--c-skin)', 'stroke-width': 10, 'stroke-linecap': 'round' }));
    hands = [hand(-118), hand(118)];
    svg = s('svg', { viewBox: P.box, class: 'limits-svg' },
      s('path', { d: `M${x - 105} ${y + 250}C${x - 105} ${y + 130} ${x - 60} ${y + 92} ${x} ${y + 92}C${x + 60} ${y + 92} ${x + 105} ${y + 130} ${x + 105} ${y + 250}Z`, fill: 'var(--c-shirt)', ...L }), s('rect', { x: x - 20, y: y + 62, width: 40, height: 44, rx: 16, fill: 'var(--c-skin)', ...L }),
      s('path', { d: `M${x - 82} ${y + 74}C${x - 104} ${y - 120} ${x + 104} ${y - 120} ${x + 82} ${y + 74}Z`, fill: 'var(--c-hair)', ...L }), s('ellipse', { cx: x, cy: y, rx: 66, ry: 74, fill: 'var(--c-skin)', ...L }), s('path', { d: `M${x - 66} ${y - 8}C${x - 62} ${y - 76} ${x - 14} ${y - 84} ${x} ${y - 74}C${x + 14} ${y - 84} ${x + 62} ${y - 76} ${x + 66} ${y - 8}C${x + 44} ${y - 30} ${x + 16} ${y - 52} ${x} ${y - 66}C${x - 16} ${y - 52} ${x - 44} ${y - 30} ${x - 66} ${y - 8}Z`, fill: 'var(--c-hair)', ...L }),
      s('g', { class: 'blink' }, s('ellipse', { cx: x - 25, cy: y + 6, rx: 6.5, ry: 8.5, fill: 'var(--c-screen)' }), s('ellipse', { cx: x + 25, cy: y + 6, rx: 6.5, ry: 8.5, fill: 'var(--c-screen)' })), s('path', { class: 'mouth', d: `M${x - 14} ${y + 38}Q${x} ${y + 41} ${x + 14} ${y + 38}`, fill: 'none', ...L }), s('circle', { cx: x - 42, cy: y + 26, r: 8, fill: 'var(--c-cheek)', opacity: 0.8 }), s('circle', { cx: x + 42, cy: y + 26, r: 8, fill: 'var(--c-cheek)', opacity: 0.8 }),
      gap('brows', s('rect', { x: x - 62, y: y - 44, width: 124, height: 40, fill: 'transparent' }), s('path', { class: 'dash brow', d: `M${x - 42} ${y - 12}Q${x - 26} ${y - 24} ${x - 11} ${y - 14}M${x + 11} ${y - 14}Q${x + 26} ${y - 24} ${x + 42} ${y - 12}` })),
      gap('path', s('path', { d: `M${x - 118} ${y + 120}C${x - 70} ${y + 200} ${x + 70} ${y + 200} ${x + 118} ${y + 120}`, stroke: 'transparent', 'stroke-width': 46, fill: 'none' }), s('path', { class: 'dash way', d: `M${x - 92} ${y + 150}C${x - 50} ${y + 205} ${x + 50} ${y + 205} ${x + 92} ${y + 150}` })), ...hands,
      gap('sense', s('g', { transform: `translate(${P.sense})` }, s('path', { class: 'dash', d: 'M24 0H236Q260 0 260 24V86Q260 110 236 110H206L226 140L170 110H24Q0 110 0 86V24Q0 0 24 0Z', fill: 'var(--c-bubble)' }), s('g', { transform: 'translate(64 42)' }, s('circle', { r: 20, fill: 'var(--pass)' }), s('path', { d: 'M-9 1l6 7L10 -7', fill: 'none', stroke: 'var(--panel)', 'stroke-width': 5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })), s('text', { x: 64, y: 88, 'text-anchor': 'middle' }, 'correct'), s('text', { x: 130, y: 50, 'text-anchor': 'middle' }, 'or'), s('g', { class: 'other', transform: 'translate(196 42)' }, s('path', { d: 'M-18 0H16M4 -12L17 0L4 12', fill: 'none', stroke: 'var(--human)', 'stroke-width': 6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })), s('text', { x: 196, y: 88, 'text-anchor': 'middle' }, 'not left'))),
      gap('judge', s('g', { transform: `translate(${P.judge})` }, s('rect', { x: -12, y: -20, width: 150, height: 220, fill: 'transparent' }), s('circle', { class: 'dash', cx: 56, cy: 30, r: 40 }), s('path', { class: 'dash', d: 'M-4 180C-4 110 20 84 56 84C92 84 116 110 116 180Z' }), s('g', { class: 'clip', transform: 'translate(108 120) rotate(8)' }, s('rect', { x: -24, y: -30, width: 48, height: 62, rx: 7, fill: 'var(--c-bubble)', ...L }), s('path', { d: 'M-13 -12H13M-13 0H13M-13 12H6', stroke: 'var(--wire)', 'stroke-width': 3 }), s('path', { class: 'tick', d: 'M-10 2l7 9L13 -12', fill: 'none', stroke: 'var(--pass)', 'stroke-width': 6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })))));
    swap(hold, svg);
  }
  function show(k) {
    clearTimeout(timer); keys.set(k); info.textContent = GAPS.find((x) => x[0] === k)[2]; for (const e of svg.querySelectorAll('.gap')) e.classList.toggle('on', e.dataset.k === k); svg.setAttribute('data-on', k);
    if (k === 'path' && !STILL) { const p = svg.querySelector('.way'); const n = p.getTotalLength(); const o = { u: 0 }; const a = hands[0]; const home = a.getAttribute('transform'); gs()?.to(o, { u: 1, duration: 1.1, ease: 'power1.inOut', repeat: 1, yoyo: true, onUpdate: () => { const q = p.getPointAtLength(n * o.u); a.setAttribute('transform', `translate(${q.x} ${q.y})`); }, onComplete: () => a.setAttribute('transform', home) }); }
    timer = setTimeout(() => { for (const e of svg.querySelectorAll('.gap')) e.classList.remove('on'); svg.removeAttribute('data-on'); }, 5000);
  }
  draw(); addEventListener('resize', draw);
}
