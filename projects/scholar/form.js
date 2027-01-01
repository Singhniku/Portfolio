/* One form, and the question of who may answer. Every answer comes from form.json, recorded from form_answers.py. */
import { h, chips, swap, STILL, sleep } from '../kit/dom.js';
import { figure } from './people.js';

const G = window.gsap;
const PICK = [[7, 'Visa sponsorship'], [5, 'Years with Python'], [6, 'Years with Kafka'], [8, 'Why this job?'], [9, 'Salary'], [10, 'The terms']];
const WHY = { 5: 'Five years, counted from the job that mentions Python.', 6: 'The résumé shows no years with Kafka, and the robot won’t guess.', 8: 'This needs your own words, so it comes back to you.', 9: 'Salary is personal, so it is never answered for you.', 10: 'Only you should check this box.', 7: 'You haven’t set an answer, so the form comes back to you.' };

export async function form(root) {
  const { rows } = await fetch(new URL('form.json', import.meta.url)).then((r) => r.json());
  let q = 7; let setting = 'not set'; let run = 0;
  const box = h('div', { class: 'board' }); const bot = figure('robot', 'idle', 130); const me = figure('you', 'idle', 138); const say = h('p', { class: 's-says', 'aria-live': 'polite' });
  const fields = h('div', { class: 's-fields' }); const win = h('div', { class: 's-window' }, h('div', { class: 's-bar' }, 'Apply to Moon Bakery'), fields); const slip = h('div', { class: 's-slip', hidden: true });
  const own = h('div', { class: 'row' }, h('b', null, 'Your setting for sponsorship:'), chips([['not set', 'Not set'], ['yes', 'Needed'], ['no', 'Not needed']], setting, (v) => { setting = v; play(); }, 'Your setting for sponsorship'));
  own.querySelector('.chips').style.margin = 0;
  box.append(chips(PICK, q, (v) => { q = v; own.hidden = q !== 7; play(); }, 'Choose a question'), own, h('div', { class: 's-hand' }, h('div', { class: 's-who' }, bot, 'The robot'), win, h('div', { class: 's-who' }, slip, me, 'You')), h('div', { class: 's-under' }, say, h('button', { class: 'btn quiet', type: 'button', onclick: () => play() }, 'Play again')));
  root.append(box);
  const type = async (el, text, id) => { if (STILL) { el.textContent = text; return; } for (let i = 1; i <= text.length; i += 1) { if (id !== run) return; el.textContent = text.slice(0, i); await sleep(text.length > 14 ? 16 : 30); } };
  async function play() {
    const id = ++run; G?.killTweensOf([win, slip]); G?.set([win, slip], { clearProps: 'all' }); slip.hidden = true; bot.mood('idle'); me.mood('idle'); say.textContent = 'It starts with what the résumé says.'; say.className = 's-says';
    const plain = [0, 1, 3, 4].map((i) => { const v = h('span'); return [rows[i], v, h('div', { class: 's-field' }, rows[i].label, v)]; }); swap(fields, plain.map((p) => p[2]));
    const row = rows[q]; const [action, value] = row.got[setting]; const cell = h('span', { class: row.kind === 'radio' ? 's-radios' : '' }); const dots = {};
    if (row.kind === 'radio') ['Yes', 'No'].forEach((o) => { dots[o] = h('i'); cell.append(h('span', null, dots[o], o)); }); if (row.kind === 'checkbox') cell.append(h('input', { type: 'checkbox', disabled: true, 'aria-label': row.label }), h('span', { style: 'margin-left:.5rem' }, 'I agree'));
    const ask = h('div', { class: 's-field ask', hidden: true }, row.kind === 'checkbox' ? 'Terms and conditions' : row.label, cell); fields.append(ask);
    for (const [r, el] of plain) { await type(el, r.got['not set'][1], id); if (id !== run) return; }
    await sleep(350); if (id !== run) return; ask.hidden = false; bot.mood('think'); say.textContent = 'Then it meets a harder question.'; if (G && !STILL) G.from(ask, { opacity: 0, y: 14, duration: 0.35 }); await sleep(1100); if (id !== run) return;
    if (action === 'fill') {
      if (row.kind === 'radio') dots[value].classList.add('on'); else await type(cell, value, id); if (id !== run) return;
      bot.mood('happy'); say.textContent = `${q === 7 ? 'You set this answer yourself, so it may fill it in.' : WHY[q]} Now it waits for your approval.`; say.className = 's-says ok'; return;
    }
    ask.classList.add('stop'); bot.mood('sad'); say.textContent = WHY[q]; slip.hidden = false; slip.textContent = row.kind === 'checkbox' ? 'Please read the terms' : row.label; me.mood('take');
    if (G && !STILL) { const a = ask.getBoundingClientRect(); const b = slip.getBoundingClientRect(); G.from(slip, { x: a.left - b.left, y: a.top - b.top, rotation: -14, duration: 0.9, ease: 'power2.inOut' }); G.to(win, { opacity: 0.85, scale: 0.97, duration: 0.5, delay: 0.3 }); }
  }
  play();
}
