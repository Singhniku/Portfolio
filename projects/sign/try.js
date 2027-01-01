/* The translator itself: type or speak, one film comes out. */
import { h, swap, chips, icon, bindTip, STILL } from '../kit/dom.js';
import { makePlanner } from './plan.js';
import { Film } from './film.js';
import { Cross } from './cross.js';
import { Ear, MODEL_MB } from './speech.js';
import { detect, toEnglish, NAMES, VOICES } from './language.js';

const here = (f) => new URL(f, import.meta.url);
const get = (f, as = 'json') => fetch(here(f)).then((r) => r[as]());
let data = null;
export const ready = () => (data ??= Promise.all([get('../data/sign-clips.json'), get('clips.json'), get('near.txt', 'text')]).then(([M, clips, near]) => ({ M, signs: M.signs, clips, plan: makePlanner(M, near) })));

export const EXAMPLES = ['Hello, my name is Nikita.', 'Where is the bathroom?', 'I don’t understand.', 'I want to learn sign language tomorrow.', 'My mother is a doctor.', 'मुझे पानी चाहिए'];

/* The player: canvas, timeline, buttons. Used on its own by other pages too. */
export function player(root, { clips, signs, pick = () => {} }) {
  const cv = h('canvas', { role: 'img', 'aria-label': 'The signed sentence' }); const note = h('div', { class: 'film-note', hidden: true }); const pic = h('div', { class: 'film-pic' }, cv, note);
  const line = h('div', { class: 'timeline', role: 'slider', tabindex: '0', 'aria-label': 'Place in the video', 'aria-valuemin': '0' }); const head = h('i', { class: 'head', 'aria-hidden': 'true' });
  const play = h('button', { class: 'btn', type: 'button' }); const again = bindTip(h('button', { class: 'btn quiet again', type: 'button', 'aria-label': 'Replay' }, icon('again')), 'Replay'); const save = h('button', { class: 'btn quiet save', type: 'button' }, icon('save'), h('span', null, 'Save this video'));
  const speeds = chips([['0.6', 'Slow'], ['1', 'Normal'], ['1.4', 'Fast']], '1', (v) => { film.speed = Number(v); }, 'Speed'); const word = h('div', { class: 'sr', 'aria-live': 'polite' });
  root.append(pic, line, h('div', { class: 'film-keys' }, play, again, speeds, save), word);
  const face = (on) => { if (face.on === on) return; face.on = on; swap(play, icon(on ? 'pause' : 'play'), on ? 'Pause' : 'Play'); }; face(false);
  let parts = []; let cur = -1;
  const film = new Film(cv, { clips, signs, on: {
    time(t, i) { if (!film) return; head.style.left = `${film.total ? 100 * t / film.total : 0}%`; parts.forEach((p, k) => { const g = film.segs[k]; p.firstChild.style.width = `${Math.max(0, Math.min(1, (t - g.start) / g.dur)) * 100}%`; }); if (i !== cur) { cur = i; pick(i); const u = film.segs[i]?.unit; line.setAttribute('aria-valuenow', i + 1); line.setAttribute('aria-valuetext', u ? `${u.label}, ${i + 1} of ${film.segs.length}` : ''); cv.setAttribute('aria-label', `The signed sentence. Now showing ${u?.label || 'nothing'}`); } },
    state(n) { face(film.playing); note.hidden = n !== 'loading'; if (n === 'loading') note.textContent = 'Loading the next sign…'; },
  } });
  play.onclick = () => (film.playing ? film.pause() : film.play()); again.onclick = () => { film.pause(); film.t = 0; film.play(); };
  const go = (e) => { const r = line.getBoundingClientRect(); film.show(film.total * Math.max(0, Math.min(1, (e.clientX - r.left) / r.width))); }; let was = false;
  line.onpointerdown = (e) => { if (film.saving || !film.total) return; was = film.playing; film.pause(); line.setPointerCapture(e.pointerId); go(e); }; line.onpointermove = (e) => { if (line.hasPointerCapture(e.pointerId)) go(e); }; line.onpointerup = () => { if (was) film.play(); was = false; };
  line.onkeydown = (e) => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (d) { e.preventDefault(); film.jump(Math.max(0, Math.min(film.segs.length - 1, film.at() + d))); } if (e.key === 'Home') { e.preventDefault(); film.jump(0); } if (e.key === 'End') { e.preventDefault(); film.jump(film.segs.length - 1); } if (e.key === ' ') { e.preventDefault(); play.click(); } };
  const say = (t) => { swap(save, icon('save'), h('span', null, t)); };
  save.onclick = async () => {
    if (film.saving) { film.cancelSave(); return; } for (const b of [play, again, ...speeds.children]) b.disabled = true; say('Saving. Press to cancel');
    try { const out = await film.save((p) => { save.style.setProperty('--done', `${p}%`); }); if (out) { const a = h('a', { href: URL.createObjectURL(out.blob), download: `signed-${film.name || 'sentence'}.${out.ext}` }); film.saved = out; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); } say(out ? 'Saved' : 'Save this video'); setTimeout(() => { if (!film.saving) say('Save this video'); }, 2500); } catch { say('This browser can’t save it'); }
    save.style.removeProperty('--done'); for (const b of [play, again, ...speeds.children]) b.disabled = false;
  };
  const load = (units, name = '') => { cur = -1; parts = []; film.name = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40); film.load(units); parts = film.segs.map((g) => h('span', { style: `flex:${g.dur.toFixed(2)}` }, h('i'))); swap(line, parts, head); line.setAttribute('aria-valuemax', units.length); film.on.time(film.t, 0); word.textContent = `The video signs: ${units.map((u) => u.label).join(', ')}.`; };
  addEventListener('visibilitychange', () => { if (document.hidden && film.playing && !film.saving) film.pause(); }); root.closest('.page')?.addEventListener('hidden', () => { if (film.saving) film.cancelSave(); film.pause(); });
  return { film, load };
}

export async function translator(root) {
  const field = h('textarea', { id: 'sentence', rows: '3', maxlength: '200', placeholder: 'Type a sentence', 'aria-label': 'Your sentence', lang: '' }); field.value = EXAMPLES[0];
  const go = h('button', { class: 'btn', type: 'button' }, icon('hand'), 'Sign it'); const mic = h('button', { class: 'btn quiet', type: 'button', 'aria-pressed': 'false' }, icon('mic'), h('span', null, 'Speak'));
  const lang = h('select', { 'aria-label': 'The language you will speak' }, VOICES.map(([v, t]) => h('option', { value: v }, t))); const like = (navigator.language || 'en').slice(0, 2).toLowerCase(); lang.value = (VOICES.find(([v]) => v.slice(0, 2) === like) || VOICES[0])[0];
  const bars = h('div', { class: 'level', hidden: true, 'aria-hidden': 'true' }, Array.from({ length: 16 }, () => h('i'))); const text = h('p', { class: 'say' }); const load = h('div', { class: 'loadbar', hidden: true, role: 'progressbar', 'aria-label': 'Loading the speech model' }, h('i')); const stop = h('button', { class: 'btn quiet', type: 'button', hidden: true }, 'Cancel');
  const status = h('div', { class: 'status' }, bars, h('div', { role: 'status', 'aria-live': 'polite' }, text), load, stop); const tries = h('div', { class: 'examples', role: 'group', 'aria-label': 'Example sentences' }); const filmBox = h('div', { class: 'film' }); const crossBox = h('div', { class: 'trier-cross' });
  root.append(h('div', { class: 'board trier' }, h('div', { class: 'trier-in' }, field, h('div', { class: 'trier-keys' }, go, h('div', { class: 'speak' }, mic, lang)), status, tries), filmBox, crossBox));
  const D = await ready(); const P = player(filmBox, { ...D, pick: (i) => cross.now(i) }); const { film } = P; const cross = new Cross(crossBox, { signs: D.signs, pick: (i) => { if (!film.saving) film.jump(i); } });
  const say = (t) => { text.textContent = t || ''; }; let turn = 0; const knows = (w) => !!D.M.words[w];

  async function run(words, { code, heard, still, first } = {}) {
    const my = turn += 1; words = (words || '').trim(); if (film.saving) film.cancelSave(); film.pause();
    if (!words) { say('Type a sentence first, or press Speak.'); field.focus({ preventScroll: true }); return null; }
    code ||= await detect(words, knows); let res = { en: words, by: '' };
    if (code !== 'en') { say(`Translating from ${NAMES[code]}…`); try { res = await toEnglish(words, code); } catch { if (my === turn) say(`I couldn’t translate that from ${NAMES[code]}. Check your connection, or type it in English.`); return null; } }
    if (my !== turn) return null; const p = D.plan(res.en); if (!p.units.length) { say('I found no words to sign there. Try a short sentence.'); return null; }
    const notes = []; if (heard) notes.push(`I heard: “${heard}”`); if (res.by) notes.push(`In English: “${res.en}” (translated by ${res.by === 'MyMemory' ? 'MyMemory, a web service' : res.by})`); for (const [a, b] of p.fixes) notes.push(`I read “${a}” as “${b}”.`); if (heard) notes.push('If a word is wrong, fix it above and press Sign it.'); say(notes.join('\n'));
    cross.set(p, !still); P.load(p.units, res.en); if (still) { await film.show(film.segs[0].start + 1); } else film.play();
    if (!still && !first && innerWidth < 700 && filmBox.getBoundingClientRect().top > innerHeight * 0.35) filmBox.scrollIntoView({ behavior: STILL ? 'auto' : 'smooth', block: 'start' });
    return p;
  }

  /* ---------- speaking ---------- */
  const show = (on) => { mic.setAttribute('aria-pressed', String(on)); mic.lastChild.textContent = on ? 'Stop' : 'Speak'; bars.hidden = !on; }; const wait = (on, mb = 0) => { load.hidden = !on; stop.hidden = !on; load.firstChild.style.width = `${Math.min(100, 100 * mb / MODEL_MB)}%`; load.setAttribute('aria-valuenow', Math.round(mb)); load.setAttribute('aria-valuemax', MODEL_MB); };
  const ear = new Ear({
    level(v) { const all = [...bars.children]; for (let i = 0; i < all.length - 1; i += 1) all[i].style.height = all[i + 1].style.height; all.at(-1).style.height = `${8 + 92 * v}%`; },
    text(words, { lang: l, from, by, final }) { field.value = words; if (final) run(words, { code: l, heard: words }); else say(`I hear: “${words}”`); if (final && from && from !== 'en') field.lang = 'en'; },
    state(n, info = {}) {
      show(n === 'listening' || n === 'asking'); wait(n === 'loading' || n === 'thinking', n === 'thinking' ? MODEL_MB : info.mb);
      if (n === 'asking') say('Allow the microphone if your browser asks.');
      if (n === 'listening') say(info.again ? 'I missed that. Please say it once more.' : info.by === 'device' ? 'Listening on this device. Say a sentence, then pause.' : 'Listening. Say a sentence, then pause.');
      if (n === 'loading') say(`Your browser can’t turn speech into text, so I’m loading a speech model, just this once: ${Math.round(info.mb || 0)} of ${MODEL_MB} MB. Your voice stays on this device.`);
      if (n === 'thinking') say('Writing down what you said…');
      if (n === 'refused') say('The microphone is blocked. Press the icon beside the web address, allow the microphone, then press Speak again. Typing works too.');
      if (n === 'nomic') say('I can’t find a microphone. You can type the sentence instead.');
      if (n === 'silent') say('I didn’t hear any words. Check that the right microphone is on, then press Speak again.');
      if (n === 'failed') say('The speech model didn’t load. Check your connection and press Speak again, or type the sentence.');
    },
  });
  mic.onclick = () => { if (mic.getAttribute('aria-pressed') === 'true') { ear.stop(); return; } film.pause(); turn += 1; ear.start(lang.value); }; stop.onclick = () => { ear.cancel(); say('Stopped. You can type the sentence instead.'); };
  go.onclick = () => run(field.value); field.onkeydown = (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); field.blur(); run(field.value); } };
  swap(tries, EXAMPLES.map((t) => h('button', { class: 'chip', type: 'button', lang: /[\u0900-\u097F]/.test(t) ? 'hi' : null, onclick: () => { field.value = t; run(t); } }, t)));
  window.signPage = { film, run, ear, plan: D.plan, cross }; await run(field.value, { still: STILL, first: true });
}
