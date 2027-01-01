/* One job, five tries: five robots walk the same twelve stones, one stone for each real turn. */
import { space } from '../../projects/kit/space.js';
import { h, chips, swap, icon, STILL } from '../../projects/kit/dom.js';
import { portrait } from '../../projects/kit/cast.js';
import { MODEL_CHIPS, KINDS, TURNS, TURN, did, letterOf, loadJob, reasons, ended, short, trouble, wish } from './calls.js';
import { key } from './parts.js';
import { crew, swarm, slab, stickers, pad, spot, pointer, staged, roundBox, disc, ball, THREE, PICTURE, HUE, INK, MODEL_HUE, STEP_HUE, out3, pop } from './crew.js';

const WIDE = { view: { wide: 18.6, high: 7, look: [0, 0.35, -0.1], from: [0, 11, 13], shadow: 10, fov: 18 }, ground: [18.6, 8.3], start: (i) => [-7.1, (i - 2) * 1.5], stone: (i, t) => [-6 + t * 1.02, (i - 2) * 1.5], lamp: (i) => [6.45, (i - 2) * 1.5], name: (i) => [-8.5, (i - 2) * 1.5], lane: [14.2, 1.12, [-0.6, 0]], face: 0.45 };
const SMALL = { view: { wide: 8.5, high: 12.4, look: [0, 0.2, 0.35], from: [0, 15, 10], shadow: 9.5, fov: 20 }, ground: [8.3, 15.9], start: (i) => [(i - 2) * 1.5, 6.5], stone: (i, t) => [(i - 2) * 1.5, 5.6 - t * 1.0], lamp: (i) => [(i - 2) * 1.5, -6.6], name: (i) => [(i - 2) * 1.5, 7.6], lane: [1.16, 13.6, [0, 0]], face: 0 };
const HOP = 0.4; const PACE = 1.5; const clamp = (x) => Math.max(0, Math.min(1, x));

export async function tries(root, page, data) {
  let model = 2; /* open on the job whose five tries differ most */
  const variety = (tries) => { const n = tries.filter((c) => c.right).length; return n < 2 || n > 3 ? 0 : new Set(tries.flatMap((c) => [...c.turns])).size + (tries.some((c) => c.right && /[A-Z]/.test(c.turns)) ? 1 : 0); };
  let job = data.jobs.reduce((a, j) => (variety(data.models[2].byJob[j.id]) > variety(data.models[2].byJob[a]) ? j.id : a), 0);
  let pick = 0; let T = 0; let playing = false; let told = null; let asked = 0; let shownAt = ''; let S3;
  const five = () => data.models[model].byJob[job]; const last = () => Math.max(...five().map((c) => c.turns.length)) + 1;
  const select = h('select', { 'aria-label': 'Job', onchange: () => open(Number(select.value), model, 0) }, KINDS.map(([name], k) => h('optgroup', { label: name }, data.jobs.filter((j) => j.kind === k).map((j) => h('option', { value: j.id }, `${j.title} (${data.jobs.filter((x) => x.title === j.title && x.id <= j.id).length})`)))));
  for (const o of select.querySelectorAll('option')) { const t = data.jobs[o.value].title; if (data.jobs.filter((x) => x.title === t).length === 1) o.textContent = t; }
  const another = h('button', { class: 'btn quiet', type: 'button', onclick: () => { const good = data.jobs.filter((j) => j.id !== job && data.models[model].byJob[j.id].some((c) => c.right)); const pool = Math.random() < 0.7 ? good : data.jobs; open(pool[Math.floor(Math.random() * pool.length)].id, model, 0); } }, 'Another job');
  const modelChips = chips(MODEL_CHIPS, model, (m) => open(job, m, pick), 'Model');
  const quote = h('p', { class: 'said' }); const holder = h('div', { class: 'stage3', style: '--space-p:500px' });
  const play = h('button', { class: 'btn', type: 'button', onclick: () => { if (T >= last()) T = 0; setPlay(!playing); } });
  const setPlay = (x) => { playing = x && !STILL; const end = T >= last(); swap(play, icon(playing ? 'pause' : end ? 'again' : 'play'), playing ? 'Pause' : end ? 'Play again' : 'Play'); };
  const turnNow = () => Math.max(0, Math.min(five()[pick].turns.length - 1, Math.floor(T)));
  const jump = (by) => { setPlay(false); T = Math.max(0, Math.min(five()[pick].turns.length, turnNow() + by)) + 0.99; words(); S3.draw(); };
  const lanes = chips([0, 1, 2, 3, 4].map((i) => [i, `Try ${i + 1}`]), 0, (i) => { pick = i; shownAt = ''; words(); S3.draw(); }, 'Which try to follow');
  const talk = h('div', { class: 'talk' }); const flag = h('div', { class: 'flagged' });
  const whole = h('details', { class: 'hood', ontoggle: () => fill() }); const list = h('div', { class: 'whole', tabindex: 0, role: 'region', 'aria-label': 'The whole call' }); const wholeName = h('summary'); whole.append(wholeName, list);
  root.append(h('div', { class: 'board' }, h('div', { class: 'bar' }, modelChips, h('div', { class: 'pickjob' }, select, another)), quote, holder, key(),
    h('div', { class: 'under' }, play, h('button', { class: 'btn quiet', type: 'button', 'aria-label': 'Back one turn', onclick: () => jump(-1) }, 'Back'), h('button', { class: 'btn quiet', type: 'button', 'aria-label': 'Next turn', onclick: () => jump(1) }, 'Next'), lanes), talk, flag, whole));

  const line = (s) => (s.who === 't' ? h('p', null, h('b', null, `${did(s)}. `), `The tool answered: “${s.text}”`) : h('p', null, h('b', null, s.who === 'u' ? 'Caller: ' : 'Robot: '), s.text || '(said nothing)'));
  const fill = () => { if (whole.open && told) swap(list, told[model][pick].steps.map(line), h('p', null, h('b', null, five()[pick].right ? 'Marked right. ' : 'Marked wrong. '), ended(five()[pick]))); };
  function words() {
    const c = five()[pick]; const t = turnNow(); const over = T >= c.turns.length; const k = `${model}|${job}|${pick}|${t}|${over}|${!!told}`; if (k === shownAt) return; shownAt = k;
    lanes.set(pick); wholeName.textContent = `Read all of try ${pick + 1}`;
    if (!told) return;
    let n = -1; let heard = ''; let own = null; for (const s of told[model][pick].steps) { if (s.who === 'u') { if (n < t) heard = s.text; } else { n += 1; if (n === t) own = s; } }
    const bad = own.who === 't' && !own.ok;
    swap(talk, h('div', null, portrait('caller', 'idle', 64), h('div', { class: 'words' }, h('small', null, 'The caller said'), h('p', null, heard || '…'))),
      h('div', null, portrait('head', over ? (c.right ? 'happy' : 'sad') : bad ? 'sad' : 'talk', 64), h('div', { class: `words ${bad ? 'x' : ''}` }, h('small', null, `Robot ${pick + 1}, turn ${t + 1} of ${c.turns.length}`),
        own.who === 't' ? [h('b', null, `${did(own)}.`), h('p', null, `The tool answered: “${own.text}”`), own.args ? h('small', null, own.args) : null] : h('p', null, own.text || '(said nothing)'))));
    const first = !c.right && c.trouble === t; const end = over && T >= c.turns.length;
    swap(flag, end ? h('b', null, c.right ? `Marked right.${c.rules ? '' : ' It did break a company rule on the way.'}` : `Marked wrong. ${reasons(c).join('. ')}.`) : first ? h('span', { class: 'alert' }, icon('cross'), 'First sign of trouble. ', trouble(c)) : h('span', { class: 'muted' }, c.right || t < c.trouble ? 'Nothing wrong so far.' : 'The trouble started earlier, at the red flag.'));
    fill();
  }
  async function open(j, m, i) {
    asked += 1; const mine = asked; job = j; model = m; pick = i; told = null; T = STILL ? 99 : 0; select.value = j; modelChips.set(m); quote.textContent = `“${data.jobs[j].goal}”`; S3?.dress(); setPlay(true); words(); S3?.draw();
    try { const x = await loadJob(j); if (mine === asked) { told = x; words(); } } catch { if (mine === asked) swap(talk, h('p', { class: 'muted' }, 'The words of this call didn’t load. Choose the job again to retry.')); }
  }

  staged((small) => {
    const L = small ? SMALL : WIDE; const S = space(holder, { alt: 'Five lanes of twelve stones. A robot hops along each lane, one stone for each turn of its try, and a lamp at the end shows whether it was right.', height: 396, ...L.view });
    const W = S.scene; const at = pointer(S); slab(W, ...L.ground);
    const lane = swarm(W, roundBox(L.lane[0], 0.06, L.lane[1], 0.03, 2), 5, { line: 0.025 });
    const stones = swarm(W, disc(0.43, 0.14, 0.05, 28), 60, { line: 0.03 });
    const art = { s: stickers(W, 60, 0.56, PICTURE.say), l: stickers(W, 60, 0.56, PICTURE.look), c: stickers(W, 60, 0.56, PICTURE.change), h: stickers(W, 60, 0.56, PICTURE.person), x: stickers(W, 60, 0.56, (c) => PICTURE.cross(c, '#fff')) };
    const post = swarm(W, disc(0.34, 0.24, 0.06, 24), 5, { color: HUE.slate }); const bulb = swarm(W, ball(0.44, 24, 18), 5, { line: 0.04 });
    const yes = stickers(W, 5, 0.62, PICTURE.tick, { order: 4 }); const no = stickers(W, 5, 0.58, PICTURE.cross, { order: 4 });
    const pole = swarm(W, new THREE.CylinderGeometry(0.035, 0.035, 1.25, 8), 5, { color: INK, line: 0 });
    const tri = new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0.62, -0.22), new THREE.Vector2(0, -0.44)]), { depth: 0.05, bevelEnabled: false });
    const cloth = swarm(W, tri, 5, { color: '#c9473c', line: 0.03 });
    const team = crew(W, 5, { scale: 0.62 }); const names = []; const ends = []; const moods = [];
    for (let i = 0; i < 5; i += 1) {
      const [sx, sz] = L.stone(i, 0); const [lx, lz] = L.lamp(i); const mid = small ? [sx, 0] : [L.lane[2][0], sz]; lane.put(i, mid[0], 0.03, mid[1]); post.put(i, lx, 0.15, lz);
      const [nx, nz] = L.name(i); names.push(S.label(spot(W, [nx, 0, nz]), small ? String(i + 1) : `Try ${i + 1}`, { up: 0.3 }));
      ends.push(small ? null : S.label(spot(W, [lx, 0, lz]), '', { up: 0.62, right: 1.55 }));
      S.pick(pad(W, small ? 1.2 : 1.6, 1, small ? 1.4 : 1.2, [nx, 0.5, nz]), `Follow try ${i + 1}`, () => { pick = i; shownAt = ''; words(); });
    }
    S.pick(stones.mesh, () => { const k = at.which(stones.mesh); if (k < 0) return 'Follow the next try'; const c = five()[Math.floor(k / 12)]; const t = k % 12; return c.turns[t] ? `Try ${Math.floor(k / 12) + 1}, turn ${t + 1}. ${TURN[c.turns[t]]}.` : 'This turn was never used.'; },
      () => { const k = at.which(stones.mesh); if (k < 0) { pick = (pick + 1) % 5; } else { const c = five()[Math.floor(k / 12)]; pick = Math.floor(k / 12); setPlay(false); T = Math.min(k % 12, c.turns.length - 1) + 0.99; } shownAt = ''; words(); });
    const dress = () => { team.paint(MODEL_HUE[model]); five().forEach((c, i) => { for (let t = 0; t < TURNS; t += 1) for (const k of Object.keys(art)) art[k].hide(i * 12 + t); ends[i]?.text(short(c)); if (ends[i]) { ends[i].el.classList.toggle('ok', !!c.right); ends[i].el.classList.toggle('bad', !c.right); } }); };
    S.tick((dt) => {
      if (playing) { T = Math.max(0, T + dt * PACE); if (T >= last() + 0.6) { T = last() + 0.6; setPlay(false); } }
      five().forEach((c, i) => {
        const n = c.turns.length; const t = Math.min(n - 1, Math.floor(T)); const part = T >= n ? 1 : clamp((T - t) / HOP); const over = T - n;
        const from = t ? L.stone(i, t - 1) : L.start(i); const to = L.stone(i, t); const k = 1 - (1 - part) ** 2; const start = t === 0 && part < 1 ? 0.9 : 1;
        const r = team[i]; const joy = c.right && over > 0 && over < 1.3 ? Math.abs(Math.sin(over * 7)) * 0.3 : 0;
        r.position.set(from[0] + (to[0] - from[0]) * k, 0.2 * (t === 0 ? k : 1) + Math.sin(part * Math.PI) * 0.42 + joy, from[1] + (to[1] - from[1]) * k); r.scale.setScalar(0.62 * start); r.rotation.y = over > 0 ? 0 : L.face * (part < 1 ? 1.4 : 1);
        const m = over >= 0 ? (c.right ? 'smile' : 'sad') : letterOf(c.turns[t]) === 'x' && part > 0.8 ? 'oh' : 'smile'; if (moods[i] !== m) { moods[i] = m; r.mood(m); }
        r.look.set(over > 0 ? 0 : 0.5, over > 0 && !c.right ? -0.6 : 0); r.tick(dt);
        lane.tint(i, i === pick ? '#f3c9bf' : '#fbf3e8');
        for (let q = 0; q < TURNS; q += 1) {
          const id = i * 12 + q; const [x, z] = L.stone(i, q); const on = q < n && T >= q + HOP * 0.8; const gone = q >= n && over > 0 ? 1 - 0.55 * out3(clamp(over / 0.4)) : 1; const letter = on ? letterOf(c.turns[q]) : 'off';
          const hit = on && T < q + HOP * 0.8 + 0.25 ? 1 - Math.sin(clamp((T - q - HOP * 0.8) / 0.25) * Math.PI) * 0.5 : 1;
          stones.put(id, x, 0.07 + 0.06 * hit, z, { s: gone, sy: gone * hit }); stones.tint(id, STEP_HUE[letter]); for (const a of Object.keys(art)) if (a === letter) art[a].put(id, x, 0.145 + 0.06 * hit, z, { rx: -Math.PI / 2 }); else art[a].hide(id);
        }
        const f = c.right ? 0 : clamp((T - c.trouble - HOP) / 0.35); if (f) { const [x, z] = L.stone(i, c.trouble); const s = pop(f); const fx = small ? x + 0.5 : x - 0.05; const fz = small ? z : z - 0.5; pole.put(i, fx, 0.62 * s, fz, { s: 1, sy: s }); cloth.put(i, fx, 1.25 * s, fz, { s, ry: small ? Math.PI : 0 }); } else { pole.hide(i); cloth.hide(i); }
        const g = clamp((over - 0.1) / 0.35); const [lx, lz] = L.lamp(i); const big = 1 + (g > 0 && g < 1 ? Math.sin(g * Math.PI) * 0.25 : 0); bulb.put(i, lx, 0.62, lz, { s: big }); bulb.tint(i, g ? (c.right ? '#4f9e7f' : '#cf5d55') : '#fff8e4');
        const sign = c.right ? yes : no; (c.right ? no : yes).hide(i); if (g) sign.put(i, lx, 0.62 + 0.3, lz + 0.4, { rx: -0.66, s: pop(g) }); else sign.hide(i); ends[i]?.show(g > 0);
      });
      team.sync(); words();
    });
    S3 = { draw: S.draw, dress }; dress(); return S;
  });
  const arrive = () => { if (wish.job !== null) { const w = { ...wish }; wish.job = null; open(w.job, w.model, w.trial); return true; } return false; };
  page.addEventListener('shown', arrive); if (!arrive()) open(job, model, 0);
}
