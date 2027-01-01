/* Two pages about the résumé. What they show was recorded from the project's code by record.py. */
import { h, icon, chips, swap, STILL } from '../kit/dom.js';
import { figure } from './people.js';

const G = window.gsap; const get = (f) => fetch(new URL(f, import.meta.url)).then((r) => r.json());

/* ---------------- reading ---------------- */
const WHAT = {
  0: 'Now it takes “Lantern City, Exampleland” for the name.', 1: 'Now it doesn’t know where Robin lives.', 2: 'Now there is no way to reach Robin.',
  4: 'Nothing changes. It doesn’t need this heading.', 5: 'Nothing changes. It doesn’t use this line.', 7: 'Nothing changes. It still finds the jobs by their dates.',
  8: 'One whole job is gone, and five years with it.', 9: 'The job is still there, but it has lost its title.', 10: 'One thing Robin did is missing. Python and SQL also appear further down.', 11: 'One thing Robin did is missing. Docker also appears further down.',
  12: 'GitHub Actions is gone. It was only mentioned here.', 13: 'It gives the work from both jobs to one employer, and three years vanish.', 14: 'The job is still there, but it has lost its title.', 15: 'PostgreSQL is gone. It was only mentioned here.', 16: 'Mentoring is gone. It was only mentioned here.',
  18: 'Without the heading, it counts the degree as a job and finds 12 years of experience.', 19: 'The school has lost its name, so it uses the degree instead.', 20: 'It knows the school, but not the degree.', 22: 'It mistakes the list of skills for a second school.',
  23: 'JavaScript is gone. Python and SQL also appear in a job.', 24: 'Flask and FastAPI are gone. They were only mentioned here.', 25: 'Git and AWS are gone. Docker also appears in a job.',
};
const NICE = { aws: 'AWS', docker: 'Docker', fastapi: 'FastAPI', flask: 'Flask', git: 'Git', 'github actions': 'GitHub Actions', javascript: 'JavaScript', mentoring: 'Mentoring', postgresql: 'PostgreSQL', python: 'Python', sql: 'SQL' };

export async function reading(root) {
  const d = await get('reads.json'); const box = h('div', { class: 'board' });
  const bot = figure('robot', 'idle', 64); const say = h('p', { 'aria-live': 'polite' }, 'This is everything it found. Cover any line.');
  const again = h('button', { class: 'btn quiet', type: 'button', onclick: () => { cover(null); scan(); } }, icon('again'), 'Scan again');
  const beam = h('div', { class: 's-beam', 'aria-hidden': 'true' }); const paper = h('div', { class: 's-paper', role: 'group', 'aria-label': 'The made-up résumé, line by line' }, beam); const facts = h('div', { class: 's-facts' });
  box.append(h('div', { class: 's-stat s-stick' }, bot, say, again), h('div', { class: 's-split' }, paper, facts)); root.append(box);
  let now = null; const lines = [];
  d.lines.forEach((text, i) => {
    if (!text) return; const head = /^[A-Z ]+$/.test(text);
    const b = h('button', { class: `s-line ${i === 0 ? 'name' : head ? 'head' : ''}`, type: 'button', 'aria-pressed': 'false', onclick: () => cover(now === i ? null : i) }, text.replace(/ {2,}/, ', ').replace(' - ', ' to ').replace(/^- /, '• '), h('i', { 'aria-hidden': 'true' }, 'covered'));
    b.i = i; lines.push(b); paper.append(b);
  });
  const ROWS = [['name', 'person', 'Name'], ['place', 'home', 'Home'], ['reach', 'send', 'Contact'], ['years', 'clock', 'Experience'], ['jobs', 'list', 'Jobs'], ['school', 'book', 'School'], ['skills', 'star', 'Skills']];
  const cards = Object.fromEntries(ROWS.map(([k, ic, label]) => { const out = h('div'); const el = h('div', { class: 's-fact' }, icon(ic), h('div', null, h('small', null, label), out)); facts.append(el); return [k, { el, out }]; }));
  const tags = (all, has) => h('div', { class: 's-tags' }, all.map((t) => h('span', { class: `s-tag ${has(t) ? '' : 'gone'}` }, NICE[t] || t)));
  function draw() {
    const f = { ...d.full, ...(now === null ? {} : d.hidden[now]) }; const old = d.full; const none = h('b', null, 'Nothing found'); const same = (k) => JSON.stringify(f[k]) === JSON.stringify(old[k]);
    swap(cards.name.out, h('b', null, f.name)); swap(cards.place.out, f.place ? h('b', null, f.place) : none.cloneNode(true));
    swap(cards.reach.out, f.email ? h('b', null, f.email, h('br'), f.phone) : none.cloneNode(true)); swap(cards.years.out, h('b', null, `${f.years} years`));
    swap(cards.jobs.out, f.jobs.map(([t, at, , n]) => h('b', null, `${t || 'No title'}, ${at} (${n} ${n === 1 ? 'task' : 'tasks'})`)));
    swap(cards.school.out, !f.school.length ? none.cloneNode(true) : f.school.map(([a, b]) => h('b', null, b && b !== a && !/meworks/.test(b) ? `${a}, ${b.split(',')[0]}` : a.split(', 2015')[0])));
    swap(cards.skills.out, tags(old.skills, (t) => f.skills.includes(t)));
    for (const k of Object.keys(cards)) cards[k].el.classList.toggle('changed', k === 'reach' ? !same('email') : !same(k));
  }
  function cover(i) {
    now = i; for (const b of lines) b.setAttribute('aria-pressed', String(b.i === i)); draw(); const diff = i !== null && Object.keys(d.hidden[i]).length > 0;
    say.textContent = i === null ? 'This is everything it found. Cover any line.' : WHAT[i]; bot.mood(i === null ? 'happy' : diff ? (i === 0 || i === 13 || i === 18 || i === 22 ? 'think' : 'sad') : 'idle');
    if (diff && G && !STILL) G.fromTo(facts.querySelectorAll('.changed'), { x: -6 }, { x: 0, duration: 0.5, ease: 'elastic.out(1, 0.35)' });
  }
  function scan() {
    if (STILL || !G) return; const all = ROWS.map(([k]) => cards[k].el); const tall = paper.clientHeight; bot.mood('think'); G.killTweensOf([beam, ...all]);
    G.timeline().set(all, { opacity: 0, x: -24 }).set(beam, { opacity: 1, y: -30 }).to(beam, { y: tall, duration: 2.4, ease: 'none' }, 0).to(all, { opacity: 1, x: 0, duration: 0.4, stagger: 0.3, ease: 'back.out(1.6)' }, 0.25).set(beam, { opacity: 0 }, 2.4).call(() => { if (now === null) bot.mood('happy'); }, null, 2.5);
  }
  draw(); bot.mood('happy'); scan();
}

/* ---------------- tailoring ---------------- */
export async function tailoring(root) {
  const d = await get('tailor.json'); const box = h('div', { class: 'board' }); const bot = figure('robot', 'happy', 84); const look = figure('you', 'idle', 76); const mini = figure('robot', 'happy', 58); const words = h('p', { 'aria-live': 'polite' }); const added = h('div', { class: 's-tags' });
  const low = (t) => t.toLowerCase(); const skills = (a) => a.map((t) => NICE[low(t)] || t);
  const bit = (k, title, body) => h('div', { class: 'bit', 'data-b': k }, h('strong', null, title), body);
  const plain = (t) => h('div', null, t);
  const mark = (now, old) => h('div', null, now.split(' ').flatMap((w, i) => [i ? ' ' : '', old.toLowerCase().split(/[ ,]+/).includes(w.toLowerCase().replace(/,$/, '')) ? w : h('mark', null, w)]));
  const before = h('div', { class: 's-sheet' }, h('h3', null, 'The original')); const after = h('div', { class: 's-sheet' });
  before.append(bit('mail', 'Contact', plain('robin@example.com')), bit('job', 'Paper Kite Labs', [plain(d.before[0][0]), plain(d.before[0][1])]), bit('skills', 'Skills', plain(skills(d.skillsBefore).join(', '))), bit('school', 'School', plain('BSc Computer Science, Lantern City University')));
  const scene = { good: d.good, forgot: d.forgot, invented: d.invented }; let run = 0;
  const SAY = { good: 'Green words are new. The facts behind them are the same.', forgot: 'The AI left out the contact details and the degree, so the app put the originals back.', invented: 'Kafka isn’t in the original. The app shows it as an added word, so a person can check it.' };
  function show(k) {
    const id = ++run; const r = scene[k]; G?.killTweensOf('.s-sheet .bit, .s-tag');
    swap(after, h('h3', null, 'For Moon Bakery’s backend job'), bit('mail', 'Contact', plain(r.email)), bit('job', 'Paper Kite Labs', [mark(r.bullets[0][0], d.before[0][0]), mark(r.bullets[0][1], d.before[0][1])]),
      bit('skills', 'Skills', h('div', null, skills(r.skills).flatMap((t, i) => [i ? ', ' : '', r.added.includes(t) ? h('mark', { class: 'odd' }, t) : t]))), bit('school', 'School', plain(`${r.school[0][1].split(',')[0]}, ${r.school[0][0]}`)));
    swap(added, r.added.length ? [h('span', null, 'Added: '), r.added.map((t) => h('span', { class: 's-tag new' }, t))] : []); words.textContent = SAY[k]; swap(who, k === 'invented' ? look : mini); look.mood(k === 'invented' ? 'think' : 'idle'); bot.mood(k === 'good' ? 'happy' : 'sad');
    if (STILL || !G) return;
    const bits = after.querySelectorAll('.bit');
    if (k !== 'forgot') G.from(bits, { opacity: 0, x: -36, duration: 0.45, stagger: 0.12, ease: 'power2.out', clearProps: 'all' });
    if (k === 'invented') G.from(after.querySelector('mark.odd'), { y: -60, rotation: 30, display: 'inline-block', duration: 0.8, delay: 0.7, ease: 'bounce.out' });
    if (k === 'forgot') ['mail', 'school'].forEach((n, i) => {
      const el = after.querySelector(`[data-b="${n}"]`); const from = before.querySelector(`[data-b="${n}"]`); const keep = [...el.children]; el.classList.add('hole'); keep.forEach((c) => { c.style.visibility = 'hidden'; });
      setTimeout(() => {
        if (id !== run || !el.isConnected) return; const a = from.getBoundingClientRect(); const b = el.getBoundingClientRect(); const copy = from.cloneNode(true); Object.assign(copy.style, { position: 'fixed', left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, margin: 0, zIndex: 40, color: '#4a3a2e', background: '#f5d98a', borderRadius: '10px', padding: '8px', fontSize: '14px' }); document.body.append(copy);
        G.to(copy, { left: b.left, top: b.top, width: b.width, duration: 0.8, ease: 'power2.inOut', onComplete: () => { copy.remove(); el.classList.remove('hole'); keep.forEach((c) => { c.style.visibility = ''; }); bot.mood('happy'); } });
      }, 900 + i * 450);
    });
  }
  const who = h('span', { style: 'line-height:0;flex:none' });
  box.append(chips([['good', 'Tailor it'], ['forgot', 'Let it forget something'], ['invented', 'Let it make something up']], 'good', show, 'What the AI does'), h('div', { class: 's-flag' }, who, h('div', null, words, added)), h('div', { class: 's-sheets' }, before, h('div', { class: 's-mid' }, h('div', { class: 'hwire', style: 'width:5rem;height:5px;flex:none', 'aria-hidden': 'true' }), bot), after));
  root.append(box); show('good');
}
