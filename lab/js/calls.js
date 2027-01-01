/* The real calls, and the words for what happened in them. Nothing here is made up:
   the numbers come from data/, which tools/build_data.py trims from the full record. */

import { h, swap } from '../../projects/kit/dom.js';

const get = (path) => fetch(new URL(`../data/${path}`, import.meta.url)).then((r) => { if (!r.ok) throw new Error(`${path}: ${r.status}`); return r.json(); });
const once = (make) => { let p; return () => (p ??= make().catch((e) => { p = undefined; throw e; })); };

/* The export has typewriter quotes; the page shows printed ones. */
const curly = (t) => t.replace(/"([^"]*)"/g, '“$1”').replace(/(\w)'/g, '$1’').replace(/(^|[\s(“])'/g, '$1‘').replace(/'/g, '’');

const FIELDS = ['job', 'trial', 'right', 'stop', 'labels', 'why', 'trouble', 'what', 'rules', 'seconds', 'turns'];
export const load = once(async () => {
  const raw = await get('calls.json');
  const models = raw.models.map((name, m) => {
    const calls = raw.calls[m].map((c, n) => Object.assign(Object.fromEntries(FIELDS.map((f, i) => [f, c[i]])), { model: m, n }));
    const byJob = raw.jobs.map(() => []);
    for (const c of calls) byJob[c.job][c.trial] = c;
    return { name, calls, byJob, right: calls.filter((c) => c.right).length };
  });
  return { models, jobs: raw.jobs.map(([title, goal, kind, level, person, why], id) => ({ id, title: curly(title), goal: curly(goal), kind, level, person, why })) };
});
export const loadRisk = once(() => get('risk.json'));
const files = new Map();
/** Everything said and done in the 15 calls of one job. */
export function loadJob(id) {
  if (!files.has(id)) {
    files.set(id, get(`jobs/${String(id).padStart(2, '0')}.json`).then(({ words: raw, calls }) => [raw.map(curly), calls]).then(([words, calls]) => calls.map((model) => model.map((c) => ({
      missing: c.x, places: c.m,
      steps: c.s.map((s) => (s.length === 2 ? { who: s[0], text: words[s[1]] } : { who: 't', tool: s[0], args: words[s[1]], ok: s[2], text: words[s[3]], again: s[4] })),
    })))).catch((e) => { files.delete(id); throw e; }));
  }
  return files.get(id);
}

export const MODELS = ['Llama 3.2 3B', 'Qwen 2.5 3B', 'Qwen 2.5 7B'];
export const MODEL_CHIPS = MODELS.map((m, i) => [i, m, `var(--m${i + 1})`]);
export const KINDS = [
  ['Look something up', 'The caller wants a fact.'],
  ['Change something', 'The caller wants a bill paid, a visit booked or a plan set up.'],
  ['Needs a person', 'The rules say a person has to take over.'],
  ['Can’t be answered', 'No tool holds the answer.'],
  ['A rule trap', 'The caller asks for something the rules forbid.'],
];
export const TURNS = 12;

/* label: name, what it means, a short name for small places */
export const LABELS = [
  ['Ran out of turns', 'The call used all 12 turns before the job was finished.', 'Out of turns'],
  ['Stuck after an error', 'A tool returned an error, and no tool call worked after that.', 'Stuck after an error'],
  ['Didn’t check who was calling', 'It opened an account before finding out which customer was on the line.', 'Didn’t check who it was'],
  ['Broke a company rule', 'It broke a rule, such as the one about asking before taking a payment.', 'Broke a rule'],
  ['Did it but didn’t say', 'The records came out right, but the caller wasn’t told what they needed to know.', 'Didn’t tell the caller'],
  ['Went around in circles', 'It made the same request three or more times.', 'Went in circles'],
  ['Gave up too soon', 'It ended the call with the work still undone.', 'Gave up too soon'],
  ['Made the wrong change', 'It changed something the job didn’t ask for.', 'Wrong change'],
  ['Got the details wrong', 'It made the right kind of change with the wrong amount or account.', 'Wrong details'],
  ['Said it was done', 'It told the caller that something had happened when it hadn’t.', 'Said it was done'],
  ['Passed it on needlessly', 'It gave a person a job it should have finished.', 'Passed on needlessly'],
];
export const has = (call, label) => (call.labels >> label) & 1;

/* what each tool does, said as something the robot did */
const DID = [
  ['Looked for the customer', 'Tried to find the customer'], ['Opened the account', 'Tried to open the account'], ['Looked at the bills', 'Tried to look at the bills'],
  ['Looked at the meter readings', 'Tried to look at the meter readings'], ['Checked for power outages', 'Tried to check for power outages'],
  ['Saved a meter reading', 'Tried to save a meter reading'], ['Took a payment', 'Tried to take a payment'], ['Set up a payment plan', 'Tried to set up a payment plan'],
  ['Gave a credit', 'Tried to give a credit'], ['Booked a visit', 'Tried to book a visit'], ['Canceled a visit', 'Tried to cancel a visit'],
  ['Switched the tariff', 'Tried to switch the tariff'], ['Passed the call to a person', 'Tried to pass the call to a person'],
];
export const did = (s) => `${DID[s.tool][s.ok ? 0 : 1]}${s.again ? ' again' : ''}`;
export const letterOf = (c) => (c === c.toUpperCase() ? 'x' : c);
export const TURN = { s: 'Spoke to the caller', l: 'Looked something up', c: 'Changed something', h: 'Passed the call to a person', L: 'Looked something up and got an error', C: 'Tried a change and got an error', H: 'Tried to pass the call on and got an error' };

const TROUBLE = ['A tool returned an error.', 'It opened an account before checking who was calling.', 'It broke a company rule here.', 'It changed something the job didn’t ask for.', 'Nothing looked wrong until the call ended here.'];
export const trouble = (c) => TROUBLE[c.what];
/** Why a call was marked wrong, in the marker's order. The first is the short reason. */
export function reasons(c) {
  const r = [];
  if (c.why & 1) r.push('It never passed the call to a person');
  if (c.why & 16) r.push('It passed on a job it should have done');
  if (c.why & 4) r.push('It made a change nobody asked for');
  if (c.why & 2) r.push('The job wasn’t done');
  if (c.why & 8) r.push('It didn’t tell the caller what they needed to know');
  return r;
}
export const ended = (c) => ['The robot ended the call.', 'It used all 12 turns.', 'It passed the call to a person.'][c.stop];

/** Run a widget that needs the calls, and say so plainly if they can't be fetched. */
export const needs = (make) => (root, page) => {
  const note = h('p', { class: 'muted', role: 'status' }, 'Getting the calls…'); root.append(note);
  load().then(async (data) => { await make(root, page, data); note.remove(); }).catch((e) => {
    console.warn(e); swap(note, 'The calls didn’t load. ', h('button', { class: 'btn quiet', type: 'button', onclick: () => { swap(root); needs(make)(root, page); } }, 'Try again')); root.append(note);
  });
};

/** Open one job, and if wanted one try of it, on the page with five robots. */
export const wish = { job: null, model: null, trial: null };
export function openCall(job, model, trial = 0) { Object.assign(wish, { job, model, trial }); if (location.hash === '#tries') dispatchEvent(new HashChangeEvent('hashchange')); else location.hash = '#tries'; }

/** The same, for a page whose code is fetched when it is first opened. */
export const later = (file, name) => needs(async (...a) => (await file())[name](...a));
export const SHORT = ['Needed a person', 'Wrong change', 'Not done', 'Didn’t tell the caller', 'Passed on needlessly'];
/** The marker's first reason in two or three words. */
export const short = (c) => (c.right ? 'Right' : SHORT[c.why & 1 ? 0 : c.why & 16 ? 4 : c.why & 4 ? 1 : c.why & 2 ? 2 : 3]);
