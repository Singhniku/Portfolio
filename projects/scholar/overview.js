/* The whole project in a few seconds: read, rank, fill in, and then wait for the button. */
import { h, STILL } from '../kit/dom.js';
import { robot, island } from '../kit/toy.js';
import { score } from '../js/match-rules.js';
import { stage } from './stage.js';
import { POSTS, SKILLS } from './data.js';
import { G, go, person, bigButton, bin, plane, scribble, face, words, HUE, INK, WOOD, piece, group, pill, ball, sheet, THREE } from './toys.js';

const SAY = {
  read: 'It reads the résumé.', rank: 'It scores five made-up job posts and hangs the best match next to the form.', fill: 'It fills in the form.',
  wait: 'Your turn. Each peg is a minute of waiting, sped up here.',
  yes: 'Sent, because you said yes.', no: 'Skipped. Nothing was sent.', late: 'Five minutes without an answer counts as no. Nothing was sent.',
};
const BAR = [HUE.sky, HUE.mint, HUE.violet, HUE.mango, HUE.punch];

export function overview(root, page) {
  const box = h('div', { class: 'board' }); root.append(box);
  const { S, world, label, focus, tick, refresh } = stage(box, { alt: 'A robot reads a résumé, sorts five job cards on a clothesline and fills in a form. Then it waits beside a person with a big button.', height: 460, full: 13.9, wide: 6.3, high: 6.2, look: [0, 1.72, 0], from: [0, 5.2, 15], turn: 0.3, shadow: 8 });
  island(world, 7.1, { squash: 0.34 });

  const cv = sheet(world, 1.35, 1.75, (c, w, H) => { face(c, 30, 34, 20); scribble(c, 60, 24, w - 76, 2, { gap: 22 }); scribble(c, 12, 84, w - 26, 4, { gap: 21 }); }, [-5.55, 1.02, 0.25], { rot: [-0.2, 0.22, 0], res: 2.4 });
  piece(world, pill(0.05, 1.25), WOOD, [-5.55, 0.6, -0.25], { line: 0.035, rot: [0.3, 0, 0] });

  const line = group(world, [0, 0, -1.35]); const A = -4.35; const B = 1.05;
  for (const x of [A, B]) { piece(line, pill(0.07, 3.9), WOOD, [x, 1.95, 0], { line: 0.04 }); piece(line, ball(0.13, 18, 12), HUE.mango, [x, 4.02, 0], { line: 0.035 }); }
  const sag = (x) => 3.86 - 0.24 * (1 - ((x - (A + B) / 2) / ((B - A) / 2)) ** 2);
  const rope = new THREE.CatmullRomCurve3(Array.from({ length: 13 }, (_, i) => { const x = A + ((B - A) * i) / 12; return new THREE.Vector3(x, sag(x), 0); }));
  piece(line, new THREE.TubeGeometry(rope, 40, 0.022, 6), INK, [0, 0, 0], { line: 0 });
  const slot = (i) => A + 0.72 + i * 0.985;
  const jobs = POSTS.map((p, i) => ({ ...p, i, s: score(SKILLS, p.text) }));
  const order = [...jobs].sort((a, b) => a.s.score - b.s.score || b.i - a.i);        // best one last, next to the form
  const cards = jobs.map((j) => {
    const g = group(line); g.x = slot(j.i); g.job = j; g.show = 0; g.swing = Math.random() * 6;
    g.paint = () => g.page.face.redraw((c, w, H) => { c.fillStyle = BAR[j.i]; c.beginPath(); c.roundRect(3, 4, w - 6, 20, 8); c.fill(); scribble(c, 8, 42, w - 16, 2, { gap: 16, h: 8 }); if (g.show > 0) words(c, `${Math.round(j.s.score * g.show)}%`, w / 2, H - 22, 33, { align: 'center' }); });
    g.page = sheet(g, 0.86, 1.18, () => {}, [0, -0.66, 0.04], { res: 2.6, line: 0.04 }); g.paint();
    for (const x of [-0.24, 0.24]) piece(g, pill(0.035, 0.16, 5, 10), HUE.mango, [x, -0.04, 0.08], { line: 0.025 });
    S.pick(g, `${j.title} at ${j.at}. Asks for ${j.s.need.join(', ')}.${j.s.missing.length ? ` Missing: ${j.s.missing.join(', ')}.` : ''}`);
    return g;
  });
  const top = cards[order[4].i];

  const form = group(world, [2.1, 0, -0.35]);
  for (const x of [-0.72, 0.72]) piece(form, pill(0.06, 2.3), WOOD, [x, 1.15, -0.16], { line: 0.035, rot: [-0.08, 0, 0] });
  piece(form, pill(0.06, 1.6), WOOD, [0, 0.72, -0.04], { line: 0.035, rot: [0, 0, Math.PI / 2] });
  const fields = { v: 0 }; let inked = -1;
  const page1 = sheet(form, 1.85, 2.1, () => {}, [0, 1.95, 0.08], { rot: [-0.08, 0, 0], res: 2.2 });
  const ink = () => { const k = Math.floor(fields.v * 40); if (k === inked) return; inked = k; page1.face.redraw((c, w) => { for (let i = 0; i < 4; i += 1) { const y = 14 + i * 47; const f = Math.max(0, Math.min(1, fields.v - i)); scribble(c, 8, y, 46, 1, { h: 8, last: 1 }); c.fillStyle = '#f7efe3'; c.strokeStyle = '#d9c7b1'; c.lineWidth = 2.5; c.beginPath(); c.roundRect(8, y + 9, w - 16, 25, 8); c.fill(); c.stroke(); if (f > 0) { c.fillStyle = INK; c.beginPath(); c.roundRect(17, y + 17, (w - 62) * f * [0.8, 1, 0.6, 0.9][i], 9, 4.5); c.fill(); } if (f >= 1) { c.strokeStyle = '#2f8f6c'; c.lineWidth = 5; c.beginPath(); c.moveTo(w - 35, y + 21); c.lineTo(w - 29, y + 27); c.lineTo(w - 18, y + 14); c.stroke(); } } }); };
  ink();

  const btn = bigButton(world, [4.35, 0, 0.95]); btn.scale.setScalar(1.12); const you = person(world, [5.6, 0, -0.15], { scale: 1.12 });
  const can = bin(world, [3.1, 0, -0.55]); can.scale.setScalar(0.9); const fly = plane(world);
  const bot = robot(world, [-4.1, 0, 1.05], { scale: 1.02 });
  const tags = { cv: label(cv, 'A made-up résumé', { up: 1.25 }), job: label(top, 'Best match', { up: 0.42 }), form: label(form, 'The form', { up: 3.35 }), you: label(you, 'You', { up: 2.85 }) };

  const say = h('p', { class: 's-says', 'aria-live': 'polite' });
  const yes = h('button', { class: 'btn', type: 'button', onclick: () => answer('yes') }, 'Approve'); const no = h('button', { class: 'btn quiet', type: 'button', onclick: () => answer('no') }, 'Skip');
  const again = h('button', { class: 'btn quiet', type: 'button', onclick: () => play() }, 'Play again');
  box.append(h('div', { class: 's-under' }, say, h('div', { class: 'row' }, yes, no, again)));

  let tl = null; let state = 'idle'; let left = 5; let roll = 0;
  const tell = (k, kind = '') => { say.textContent = SAY[k]; say.className = `s-says ${kind}`; };
  const lock = (on) => { yes.disabled = on; no.disabled = on; };
  function reset() {
    tl?.kill(); G?.killTweensOf([bot.position, page1.position, page1.scale, page1.rotation, fly.position, cv.position]); state = 'busy'; lock(true); left = 5; btn.minutes(5); btn.ready(false); can.open(false);
    Object.assign(fields, { v: 0 }); ink(); cards.forEach((g) => { g.x = slot(g.job.i); g.show = 0; g.paint(); });
    page1.visible = true; page1.position.set(0, 1.95, 0.08); page1.scale.setScalar(1); page1.rotation.set(-0.08, 0, 0); fly.visible = false; bot.position.set(-4.1, 0, 1.05); bot.mood('smile'); tags.job.show(false); tags.form.show(true); you.reach(0);
  }
  function ready() { state = 'wait'; tell('wait'); lock(false); btn.ready(true); bot.mood('oh'); you.reach(0, -0.78, 1.0, 0.75); focus(4.2); refresh(); }
  function play() {
    reset();
    const done = () => { cards.forEach((g) => { g.x = slot(order.indexOf(g.job)); g.show = 1; g.paint(); }); fields.v = 4; ink(); bot.position.x = 0.45; tags.job.show(true); };
    if (STILL || !G) { done(); ready(); return; }
    cv.position.y = 5.6; focus(-4.3); tell('read'); tl = G.timeline();
    tl.to(cv.position, { y: 1.02, duration: 0.7, ease: 'bounce.out' }, 0.2).call(() => bot.hop(), null, 0.75)
      .call(() => { tell('rank'); focus(-1.5); }, null, 1.9).to(bot.position, { x: -1.6, duration: 1.1, ease: 'power2.inOut' }, 1.9);
    cards.forEach((g, i) => { tl.to(g, { show: 1, duration: 0.5, ease: 'none', onUpdate: g.paint }, 2.4 + i * 0.16); tl.to(g, { x: slot(order.indexOf(g.job)), duration: 0.9, ease: 'power2.inOut' }, 3.8); });
    tl.call(() => { tags.job.show(true); bot.hop(); }, null, 4.8).call(() => { tell('fill'); focus(2.0); }, null, 5.5).to(bot.position, { x: 0.45, duration: 0.9, ease: 'power2.inOut' }, 5.5)
      .to(fields, { v: 4, duration: 2.2, ease: 'none', onUpdate: ink }, 6.3).call(ready, null, 9.0);
  }
  function answer(how) {
    if (state !== 'wait') return; state = 'done'; lock(true); tags.form.show(false); tell(how, how === 'yes' ? 'ok' : ''); btn.ready(false);
    if (how === 'yes') {
      btn.push(); you.reach(0, -1.05, 0.95, 0.9); bot.mood('smile'); bot.hop();
      if (STILL || !G) { page1.visible = false; refresh(); return; }
      tl = G.timeline().to(page1.scale, { x: 0.08, y: 0.3, duration: 0.35, ease: 'power2.in' }, 0.25).call(() => { page1.visible = false; fly.visible = true; fly.position.set(2.1, 2.2, 0.3); fly.rotation.set(0, 0, 0.3); }, null, 0.62)
        .to(fly.position, { x: 4.6, y: 3.9, duration: 0.8, ease: 'power1.out' }, 0.62).to(fly.position, { x: 10.5, y: 6.6, z: -3, duration: 1.3, ease: 'power1.in' }, 1.42).call(() => you.reach(0), null, 1.2);
      return;
    }
    bot.mood(how === 'late' ? 'sad' : 'smile'); you.reach(0);
    if (STILL || !G) { page1.visible = false; refresh(); return; }
    can.open(true);
    tl = G.timeline().to(page1.scale, { x: 0.3, y: 0.26, z: 1, duration: 0.45 }, 0.1).to(page1.rotation, { z: 5, duration: 1.1, ease: 'none' }, 0.1).to(page1.position, { x: 1.0, y: 2.7, z: -0.2, duration: 0.5, ease: 'power2.out' }, 0.1).to(page1.position, { y: 0.35, duration: 0.45, ease: 'power2.in' }, 0.6)
      .call(() => { page1.visible = false; can.open(false); }, null, 1.08);
  }

  S.pick(btn, 'Approve: send it', () => answer('yes')); S.pick(can, 'Skip: put it in the trash', () => answer('no')); S.pick(bot, 'The robot', () => bot.hop()); S.pick(form, 'The form. It stays here until you answer.'); S.pick(you, 'You. Only you can press the button.'); S.pick(cv, 'The résumé of Robin Sample, who doesn’t exist.');
  let px = 0;
  tick((dt, t) => {
    roll = dt ? (bot.position.x - px) / dt / 2 : 0; px = bot.position.x; bot.tick(dt || 0.016, roll); you.tick(dt);
    bot.look.x = state === 'wait' ? 1 : roll > 0.1 ? 0.8 : 0; bot.look.y = state === 'busy' && Math.abs(roll) < 0.1 && bot.position.x < 0 ? 0.9 : 0;
    cards.forEach((g) => { const lift = Math.sin(Math.PI * Math.min(1, Math.abs(g.x - slot(Math.round((g.x - slot(0)) / 0.985))) * 2)) * 0.12; g.position.set(g.x, sag(g.x) + lift, 0.05); g.rotation.z = STILL ? 0 : Math.sin(t * 1.5 + g.swing) * 0.035; });
    if (state === 'wait' && dt && !STILL) { left -= dt / 3.4; btn.minutes(left); if (left <= 0) answer('late'); }
  });
  page.addEventListener('hidden', () => tl?.pause()); page.addEventListener('shown', () => tl?.resume());
  play();
}
