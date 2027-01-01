/* The speech-to-sign test page.

   Any language in (typed, or spoken through the browser's speech recognition),
   English in the middle, ASL out: the project's own rules (sign-rules.js) tidy
   the sentence and put it in ASL order, then each sign plays as a real video
   from ASL Signbank. Every clip is fetched once and kept in memory as a blob.
   Words with no sign in the set, such as names, are fingerspelled by a 3D hand. */

import * as THREE from 'three';
import { translate } from './sign-rules.js';
import { makeHand, LETTERS } from './hand.js';

const $ = (s) => document.querySelector(s);
const M = await (await fetch('data/sign-clips.json')).json();

export const TESTS = [
  'Hello, my name is Nikita.',
  'I want to learn sign language tomorrow.',
  'Where is the bathroom?',
  'Thank you for your help.',
  'My mother is a doctor.',
  'I am hungry, can we eat now?',
  "I don't understand, please sign again slowly.",
  'What time is the meeting today?',
  'मुझे पानी चाहिए',
  'Mi hermana trabaja en la escuela.',
];

/* ---------------- memory: every clip fetched once, kept as a blob URL ---------------- */
const mem = new Map(); let loaded = 0; const total = Object.keys(M.signs).length;
const showMem = () => { $('#mem').textContent = `${loaded} of ${total} signs in memory`; };
function clip(key) {
  if (!mem.has(key)) mem.set(key, fetch(M.signs[key].file).then((r) => r.blob()).then((b) => { loaded += 1; showMem(); return URL.createObjectURL(b); }));
  return mem.get(key);
}
showMem();
(async () => { const keys = Object.keys(M.signs); for (let i = 0; i < keys.length; i += 6) await Promise.all(keys.slice(i, i + 6).map(clip)); })();

/* ---------------- any language to English ---------------- */
const NAMES = { en: 'English', hi: 'Hindi', es: 'Spanish', fr: 'French', de: 'German', pt: 'Portuguese', it: 'Italian', bn: 'Bengali', ta: 'Tamil', te: 'Telugu', mr: 'Marathi', gu: 'Gujarati', pa: 'Punjabi', ur: 'Urdu', ar: 'Arabic', zh: 'Chinese', ja: 'Japanese', ko: 'Korean', ru: 'Russian', el: 'Greek', nl: 'Dutch' };
const SCRIPTS = [[/[\u0900-\u097F]/, 'hi'], [/[\u0980-\u09FF]/, 'bn'], [/[\u0B80-\u0BFF]/, 'ta'], [/[\u0C00-\u0C7F]/, 'te'], [/[\u0A80-\u0AFF]/, 'gu'], [/[\u0A00-\u0A7F]/, 'pa'], [/[\u0600-\u06FF]/, 'ar'], [/[\u3040-\u30FF]/, 'ja'], [/[\uAC00-\uD7AF]/, 'ko'], [/[\u4E00-\u9FFF]/, 'zh'], [/[\u0400-\u04FF]/, 'ru'], [/[\u0370-\u03FF]/, 'el']];
const STOP = {
  en: 'the a an is are am i you my your to of and in it that this what where how not do please thank we they he she have want can',
  es: 'el la los las de que y en un una es mi tu por para con no se lo yo está estoy dónde qué gracias hermana trabaja',
  fr: 'le la les de des et en un une est je tu mon ma pas que pour avec où merci suis vous nous',
  de: 'der die das und ist ich du nicht ein eine mein zu mit wo danke bin sie wir',
  pt: 'o os as de que e em um uma é eu meu minha não para com onde obrigado estou',
  it: 'il lo gli le di che e in un una è io mio mia non per con dove grazie sono',
};
const within = (p, ms) => Promise.race([p, new Promise((_, no) => { setTimeout(() => no(new Error('timed out')), ms); })]);
async function detect(text, hint) {
  if (hint) return hint;
  for (const [re, code] of SCRIPTS) if (re.test(text)) return { code, name: NAMES[code] };
  const words = text.toLowerCase().match(/\p{L}+/gu) || []; let best = 'en'; let score = 0;
  for (const [code, list] of Object.entries(STOP)) { const set = new Set(list.split(' ')); const s = words.filter((w) => set.has(w)).length; if (s > score) { score = s; best = code; } }
  if (score < 2 && 'LanguageDetector' in self) {           // too few clues: ask the browser, but never wait long
    try { const d = await within(self.LanguageDetector.create(), 1500); const [top] = await within(d.detect(text), 1500); if (top && top.confidence > 0.7) return { code: top.detectedLanguage, name: NAMES[top.detectedLanguage] || top.detectedLanguage }; } catch { /* use the word count */ }
  }
  return { code: best, name: NAMES[best] };
}
const decode = (s) => { const t = document.createElement('textarea'); t.innerHTML = s; return t.value; };
export async function toEnglish(text, hint) {
  const lang = await detect(text, hint);
  if (lang.code === 'en') return { en: text, lang, how: '' };
  if ('Translator' in self) {
    try {
      const a = await within(self.Translator.availability({ sourceLanguage: lang.code, targetLanguage: 'en' }), 1500);
      if (a === 'available') { const t = await within(self.Translator.create({ sourceLanguage: lang.code, targetLanguage: 'en' }), 4000); return { en: await within(t.translate(text), 4000), lang, how: 'translated on this device' }; }
    } catch { /* fall back to the web service */ }
  }
  const r = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${lang.code}|en`, { signal: AbortSignal.timeout(10000) });
  const j = await r.json(); const en = j?.responseData?.translatedText;
  if (!en || Number(j.responseStatus) !== 200) throw new Error(j?.responseDetails || 'translation failed');
  return { en: decode(en), lang, how: 'translated by MyMemory' };
}

/* ---------------- English to signs ---------------- */
const CONTRACT = [[/[’‘]/g, "'"], [/\bI'm\b/gi, 'I am'], [/\b(\w+)'re\b/gi, '$1 are'], [/\b(\w+)'ve\b/gi, '$1 have'], [/\b(\w+)'ll\b/gi, '$1 will'], [/\b(it|what|where|who|how|that|there|he|she|here)'s\b/gi, '$1 is'], [/\blet's\b/gi, 'let us']];
const expand = (s) => CONTRACT.reduce((t, [a, b]) => t.replace(a, b), s);
const IRREG = { went: 'go', gone: 'go', goes: 'go', ate: 'eat', eaten: 'eat', saw: 'see', seen: 'see', had: 'have', has: 'have', made: 'make', took: 'take', taken: 'take', gave: 'give', given: 'give', got: 'get', bought: 'buy', wrote: 'write', written: 'write', spoke: 'speak', told: 'tell', met: 'meet', thought: 'think', felt: 'feel', found: 'find', lost: 'lose', sat: 'sit', stood: 'stand', ran: 'run', drove: 'drive', taught: 'teach', brought: 'bring', sent: 'send', paid: 'pay', won: 'win', children: 'child', kids: 'child', kid: 'child', men: 'man', women: 'woman', better: 'good', best: 'good', mom: 'mother', mum: 'mother', mommy: 'mother', dad: 'father', daddy: 'father', toilet: 'bathroom', restroom: 'bathroom', washroom: 'bathroom', could: 'can', would: 'will', glad: 'happy', ill: 'sick', large: 'big', little: 'small', quick: 'fast', quickly: 'fast', fine: 'fine', okay: 'fine', ok: 'fine', thanks: 'thank-you', need: 'need' };
function lemmas(word) {
  const w = word.toLowerCase(); const out = [w]; const add = (x) => { if (x.length > 1) out.push(x); };
  if (IRREG[w]) add(IRREG[w]);
  if (w.endsWith('ies')) add(`${w.slice(0, -3)}y`);
  if (w.endsWith('ily')) add(`${w.slice(0, -3)}y`);
  for (const s of ['ing', 'ed', 'es', 's', 'ly', 'er']) if (w.endsWith(s) && w.length > s.length + 2) { const b = w.slice(0, -s.length); add(b); add(`${b}e`); if (/(.)\1$/.test(b)) add(b.slice(0, -1)); }
  return out;
}
function signFor(g) {
  if (g.spell) return null;                                    // names and initials are always spelled
  const ws = lemmas(g.from || g.gloss);
  if (M.words[ws[0]]) return M.words[ws[0]];                   // the word as said first: "meeting" is MEETING, not MEET
  if (M.signs[g.gloss]) return g.gloss;
  for (const w of ws.slice(1)) { const k = M.words[w]; if (k) return k; }
  return null;
}
export function plan(en) {
  const r = translate(expand(en));
  const units = [];
  for (const g of r.glosses) {
    const key = signFor(g);
    if (key) { units.push({ kind: 'sign', key, from: g.from, ms: M.signs[key].ms }); continue; }
    const letters = [...g.gloss.replace(/^(IX|POSS)-/, '')].filter((c) => /[A-Z0-9]/i.test(c)).map((c) => c.toUpperCase());
    if (letters.length) units.push({ kind: 'spell', key: g.gloss, from: g.from, letters });
  }
  // THANK-YOU already points at the person thanked, so the "you" after "thank" is not signed again
  for (let i = units.length - 1; i > 0; i -= 1) if (units[i].key === 'IX-YOU' && units[i - 1].key === 'THANK-YOU') units.splice(i, 1);
  return { r, units };
}
const meaning = (u) => (u.kind === 'sign' ? M.signs[u.key].means : `fingerspelled ${u.letters.join('-')}`);
const label = (u) => (u.kind === 'sign' ? u.key : `fs:${u.letters.join('')}`);

/* ---------------- the 3D hand for fingerspelling ---------------- */
const canvas = $('#hand'); let renderer = null; let scene; let cam; let hand; let last = 0; let spelling = false;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight('#ffffff', '#cfe3e0', 1.8));
  const sun = new THREE.DirectionalLight('#fff4e6', 2.0); sun.position.set(3, 5, 6); scene.add(sun);
  cam = new THREE.PerspectiveCamera(32, 16 / 9, 0.1, 100); cam.position.set(0, 0.1, 9);
  hand = makeHand(scene, [-1.4, 0.2, 0], { scale: 1.05 });
} catch { renderer = null; }
function frame(t) {
  requestAnimationFrame(frame);
  if (!renderer || !spelling) { last = t; return; }
  const w = canvas.clientWidth; const h = canvas.clientHeight;
  if (canvas.width !== Math.round(w * renderer.getPixelRatio())) { renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  hand.tick(Math.min(0.05, (t - last) / 1000)); last = t; renderer.render(scene, cam);
}
requestAnimationFrame(frame);

/* ---------------- the player ---------------- */
const stage = $('#stage'); const va = $('#va'); const vb = $('#vb'); const letterEl = $('#letter'); const now = $('#now'); const prog = $('#prog');
let front = va; let token = 0; let speed = 1; let current = null;
const wait = (ms) => new Promise((res) => { setTimeout(res, ms); });
function setNow(u, c) {
  now.replaceChildren();
  const b = document.createElement('b'); const s = document.createElement('span');
  if (!u) { b.textContent = c || 'Ready'; s.textContent = c ? 'Press Replay to watch again' : 'Press Sign it'; now.append(b, s); return; }
  b.textContent = u.kind === 'sign' ? u.key : c; s.textContent = u.kind === 'sign' ? `means “${meaning(u)}”` : `fingerspelling ${u.letters.join('')}`;
  now.append(b, s);
  if (u.kind === 'sign') { const a = document.createElement('a'); a.href = `https://aslsignbank.com/dictionary/gloss/${M.signs[u.key].id}.html`; a.target = '_blank'; a.rel = 'noopener'; a.textContent = `Signbank: ${M.signs[u.key].name}`; now.append(a); }
}
async function showSign(u, my) {
  const url = await clip(u.key); if (my !== token) return;
  const back = front === va ? vb : va;
  if (back.src !== url) back.src = url;
  back.playbackRate = speed;
  if (back.readyState < 2) await new Promise((res) => { back.addEventListener('loadeddata', res, { once: true }); setTimeout(res, 3000); });
  if (my !== token) return;
  back.currentTime = 0; back.playbackRate = speed; await back.play().catch(() => {});
  back.classList.add('on'); front.classList.remove('on'); front.pause(); front = back;
  await new Promise((res) => { back.addEventListener('ended', res, { once: true }); setTimeout(res, u.ms / speed + 1200); });
}
async function spell(u, my) {
  stage.classList.add('spelling'); spelling = true;
  for (const c of u.letters) {
    if (my !== token) break;
    letterEl.textContent = c; letterEl.classList.add('on'); setNow(u, c);
    if (hand) hand.pose(LETTERS.includes(c) ? c : 'rest');
    await wait((c === 'J' || c === 'Z' ? 1000 : 700) / speed);
    letterEl.classList.remove('on'); await wait(90 / speed);
  }
  if (hand) hand.pose('rest');
  stage.classList.remove('spelling'); spelling = false;
}
const chipsEl = $('#chips');
function drawChips(units) {
  chipsEl.replaceChildren(...units.map((u, i) => {
    const li = document.createElement('li'); li.className = u.kind === 'spell' ? 'spell' : '';
    const b = document.createElement('b'); b.textContent = label(u); const s = document.createElement('span'); s.textContent = meaning(u);
    li.append(b, s); li.tabIndex = 0; li.title = 'Play this sign';
    const one = () => perform([u], ++token, [li]); li.addEventListener('click', one); li.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); one(); } });
    setTimeout(() => li.classList.add('in'), 60 + i * 70);
    return li;
  }));
}
async function perform(units, my, lis = [...chipsEl.children]) {
  for (let i = 0; i < units.length; i += 1) {
    if (my !== token) return;
    lis.forEach((li, k) => { li.classList.toggle('cur', k === i); if (k < i) li.classList.add('done'); });
    prog.style.width = `${(i / units.length) * 100}%`;
    const u = units[i]; setNow(u, u.letters?.[0]);
    if (u.kind === 'sign') await showSign(u, my); else await spell(u, my);
  }
  if (my !== token) return;
  lis.forEach((li) => { li.classList.remove('cur'); li.classList.add('done'); });
  prog.style.width = '100%'; setNow(null, 'Done');
}

/* ---------------- one run ---------------- */
const steps = Object.fromEntries([...document.querySelectorAll('#steps li')].map((li) => [li.dataset.k, li]));
const step = (k, text) => { steps[k].querySelector('span').textContent = text; steps[k].classList.add('on'); };
export async function run(text, hint) {
  const my = ++token; text = text.trim(); if (!text) return null;
  Object.values(steps).forEach((li) => { li.classList.remove('on'); li.querySelector('span').textContent = '…'; });
  chipsEl.replaceChildren(); prog.style.width = '0'; setNow(null); now.querySelector('b').textContent = 'Working…';
  let res;
  try { res = await toEnglish(text, hint); } catch (e) { step('lang', `Could not translate (${e.message}). Try English.`); setNow(null); return null; }
  if (my !== token) return null;
  step('lang', `${res.lang.name}${res.how ? ` · ${res.how}` : ''}`);
  await wait(250); step('en', res.en);
  const p = plan(res.en); current = p;
  await wait(250); step('gloss', p.units.map(label).join('  ') || 'no signs');
  drawChips(p.units);
  await Promise.all(p.units.filter((u) => u.kind === 'sign').map((u) => clip(u.key)));
  await perform(p.units, my);
  return { ...res, units: p.units };
}

/* ---------------- controls ---------------- */
const textEl = $('#text');
$('#go').addEventListener('click', () => run(textEl.value));
textEl.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); run(textEl.value); } });
$('#replay').addEventListener('click', () => { if (current) perform(current.units, ++token); });
for (const b of document.querySelectorAll('#speed button')) b.addEventListener('click', () => { speed = Number(b.value); document.querySelectorAll('#speed button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); });
$('#tries').replaceChildren(...TESTS.map((t) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.addEventListener('click', () => { textEl.value = t; run(t); }); return b; }));

const SR = self.SpeechRecognition || self.webkitSpeechRecognition; const mic = $('#mic'); const hint = $('#mic-hint'); const langSel = $('#lang');
const prefer = (navigator.language || 'en-US').toLowerCase();
for (const o of langSel.options) if (o.value.toLowerCase() === prefer || o.value.slice(0, 2) === prefer.slice(0, 2)) { langSel.value = o.value; break; }
let rec = null;
if (!SR) { mic.disabled = true; hint.textContent = 'Voice input needs Chrome, Edge or Safari. Typing works everywhere.'; }
mic.addEventListener('click', () => {
  if (rec) { rec.stop(); return; }
  rec = new SR(); rec.lang = langSel.value; rec.interimResults = true; rec.continuous = false;
  let heard = '';
  rec.onresult = (e) => { heard = [...e.results].map((r) => r[0].transcript).join(' '); textEl.value = heard; };
  rec.onerror = (e) => { hint.textContent = e.error === 'not-allowed' ? 'Microphone permission was refused.' : `Speech recognition stopped: ${e.error}.`; };
  rec.onend = () => {
    rec = null; mic.setAttribute('aria-pressed', 'false'); mic.querySelector('span').textContent = 'Speak';
    if (heard.trim()) { const code = langSel.value.slice(0, 2); hint.textContent = ''; run(heard, { code, name: NAMES[code] || langSel.selectedOptions[0].textContent }); }
  };
  rec.start(); mic.setAttribute('aria-pressed', 'true'); mic.querySelector('span').textContent = 'Listening… tap to stop';
  hint.textContent = `Listening in ${langSel.selectedOptions[0].textContent}.`;
});

window.signTest = { plan, toEnglish, run, TESTS, M };
