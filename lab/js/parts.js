/* The flat parts round the 3D boards: a call told in a strip, and the key to its colours. */
import { h, lamp, icon, bindTip } from '../../projects/kit/dom.js';
import { portrait } from '../../projects/kit/cast.js';
import { TURN, TURNS, letterOf, reasons, openCall, MODELS } from './calls.js';

const PIC = { s: 'mic', l: 'search', c: 'pen', h: 'person', x: 'cross' };
/** The call's turns as twelve small tiles. */
export function turnRow(call, { now = -1 } = {}) {
  return h('ol', { class: 'turns', 'aria-label': `${call.turns.length} turns` }, Array.from({ length: TURNS }, (_, i) => {
    const c = call.turns[i]; if (!c) return h('li', { class: 'none', 'aria-hidden': 'true' });
    return bindTip(h('li', { class: `t-${letterOf(c)} ${i === now ? 'now' : ''}`, 'aria-label': `Turn ${i + 1}: ${TURN[c]}` }, icon(PIC[letterOf(c)])), `Turn ${i + 1}. ${TURN[c]}.`);
  }));
}
export const key = () => h('p', { class: 'key' }, [['s', 'Spoke'], ['l', 'Looked something up'], ['c', 'Changed something'], ['x', 'Got an error'], ['h', 'Passed it to a person']].map(([k, t]) => h('span', null, h('i', { class: `t-${k}`, 'aria-hidden': 'true' }, icon(PIC[k])), t)));

/** One call: what was asked, its turns, and how it was marked. */
export function callStrip(data, call, { now = -1, note = '' } = {}) {
  const job = data.jobs[call.job];
  return h('div', { class: 'call' }, portrait('robot', call.right ? 'happy' : 'sad', 84),
    h('div', null, h('h3', null, job.title), h('p', { class: 'goal' }, `“${job.goal}”`), turnRow(call, { now }),
      h('p', { class: 'mark' }, lamp(call.right ? 'ok' : 'bad'), call.right ? 'Marked right.' : `Marked wrong. ${reasons(call)[0]}.`), note ? h('p', { class: 'muted' }, note) : null),
    h('div', null, h('p', { class: 'muted' }, `${MODELS[call.model]}, try ${call.trial + 1} of 5`), h('button', { class: 'btn', type: 'button', onclick: () => openCall(call.job, call.model, call.trial) }, 'Watch all five tries')));
}
