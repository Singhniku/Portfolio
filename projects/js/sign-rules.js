/* The speech-to-sign project's own rules, in the browser.

   A line-for-line port of its stages: vad.py, nlu.py, translation.py, gloss_lexicon.py,
   sign_dictionary.py, production.py. tools/check_sign_rules.py runs both on the
   same sentences and fails if they ever disagree. No sound is recorded: like
   the project's demo, it starts from the words. */

const set = (s) => new Set(s.split(' '));
const FILLERS = set('um uh uhh umm er erm hmm mm ah eh');
const DROP = set('a an the is am are was were be been being do does did of to for at on in by with and so then just very really');
const TIME = set('yesterday today tomorrow now later soon morning afternoon evening night week month year always never sometimes');
const NOT = set("not no dont don't cant can't wont won't never");
const WH = set('who what when where why how which');
const LEXICON = new Map(Object.entries({
  i: 'IX-ME', me: 'IX-ME', my: 'POSS-ME', mine: 'POSS-ME', you: 'IX-YOU', your: 'POSS-YOU',
  he: 'IX-HE', she: 'IX-SHE', they: 'IX-THEY', we: 'IX-WE', hello: 'HELLO', hi: 'HELLO',
  thanks: 'THANK-YOU', thank: 'THANK-YOU', please: 'PLEASE', sorry: 'SORRY', name: 'NAME', good: 'GOOD',
  bad: 'BAD', morning: 'MORNING', want: 'WANT', need: 'NEED', help: 'HELP', understand: 'UNDERSTAND',
  know: 'KNOW', learn: 'LEARN', sign: 'SIGN', language: 'LANGUAGE', yes: 'YES', no: 'NO',
}));
/* sign and its clip's length in milliseconds */
const CLIP_MS = { 620: 'HELLO LEARN', 700: 'THANK-YOU LANGUAGE', 560: 'PLEASE HELP SIGN TODAY TOMORROW YESTERDAY', 540: 'SORRY KNOW', 480: 'NAME', 500: 'GOOD BAD LATER', 640: 'MORNING', 520: 'WANT NEED WEEK', 660: 'UNDERSTAND', 460: 'NOT WHO WHAT WHEN WHERE WHY HOW', 440: 'NOW', 420: 'YES NO POSS-ME POSS-YOU', 400: 'IX-WE IX-THEY', 380: 'IX-ME IX-YOU IX-HE IX-SHE' };
export const LENGTH = new Map(Object.entries(CLIP_MS).flatMap(([ms, names]) => names.split(' ').map((n) => [n, Number(ms)])));
export const CLIPS = new Set(LENGTH.keys());
/* its settings, and what they are out of the box */
export const SETTINGS = { floor: 0.55, strip: true, left: 2000 };
const HEADROOM_MS = 60; const LETTER_MS = 220; const LETTER_GAP = 40; const CLIP_GAP = 80;

const isUpper = (c) => c !== c.toLowerCase();
const isLowerWord = (s) => s === s.toLowerCase() && s !== s.toUpperCase();

function lemmatize(word) {
  const w = word.toLowerCase();
  if (LEXICON.has(w) || DROP.has(w) || TIME.has(w)) return w;
  for (const suf of ['ing', 'ed', 'es', 's']) {
    if (w.length > suf.length + 2 && w.endsWith(suf)) return w.slice(0, -suf.length);
  }
  return w;
}

/** Every stage's output for one sentence. */
export function translate(text, options = {}) {
  const { floor, strip, left } = { ...SETTINGS, ...options };
  const heard = text.match(/[A-Za-z0-9'-]+/g) || [];

  // tidy: fillers go, and so does a word said twice in a row
  const words = heard.map((t, id) => ({ id, t, gone: null }));
  let prev = null;
  for (const w of words) {
    const low = w.t.toLowerCase();
    if (strip && FILLERS.has(low)) { w.gone = 'filler'; continue; }
    if (strip && low === prev) { w.gone = 'repeat'; continue; }
    prev = low;
  }
  const kept = words.filter((w) => !w.gone);

  // names and acronyms are spelled, not signed
  kept.forEach((w, i) => {
    if (/^\d[\d,.]*$/.test(w.t)) w.span = 'number';
    else if (/^(?:[A-Z]\.?){2,}$/.test(w.t)) w.span = 'acronym';
    else if (i > 0 && w.t.length > 1 && isUpper(w.t[0]) && isLowerWord(w.t.slice(1))) w.span = 'name';
  });

  // translate: small words go, time moves to the front, question words to the end
  const time = []; const wh = []; const main = []; const dropped = [];
  for (const w of kept) {
    if (w.span === 'name' || w.span === 'acronym') {
      main.push({ id: w.id, gloss: w.t.replaceAll('.', '').toUpperCase(), spell: true, conf: 0.9, from: w.t });
      continue;
    }
    const low = lemmatize(w.t);
    if (DROP.has(low)) { dropped.push(w.id); continue; }
    if (NOT.has(low)) {
      if (main.at(-1)?.gloss === 'NOT') { dropped.push(w.id); continue; }
      main.push({ id: w.id, gloss: 'NOT', conf: 0.95, from: w.t });
      continue;
    }
    const gloss = LEXICON.get(low) ?? low.toUpperCase();
    const g = { id: w.id, gloss, conf: CLIPS.has(gloss) ? 0.95 : 0.5, from: w.t };
    if (TIME.has(low)) { g.moved = 'front'; time.push(g); }
    else if (WH.has(low)) { g.moved = 'end'; wh.push(g); }
    else main.push(g);
  }
  const glosses = [...time, ...main, ...wh];

  // choose: a clip if there is one, otherwise spell it letter by letter
  const units = [];
  if (glosses.length && left <= HEADROOM_MS) return { words, dropped, glosses, units: [{ kind: 'caption', gloss: glosses.map((g) => g.gloss).join(' '), ms: 0, gap: 0 }], total: 0 };
  for (const g of glosses) {
    if (!g.spell && CLIPS.has(g.gloss) && g.conf >= floor) { units.push({ kind: 'clip', gloss: g.gloss, id: g.id, ms: LENGTH.get(g.gloss), gap: CLIP_GAP }); g.how = 'clip'; continue; }
    const letters = [...g.gloss.replaceAll('IX-', '').replaceAll('POSS-', '')].filter((c) => /[\p{L}\p{N}]/u.test(c));
    if (letters.length) { g.how = 'spell'; for (const c of letters) units.push({ kind: 'letter', letter: c.toUpperCase(), gloss: g.gloss, id: g.id, ms: LETTER_MS, gap: LETTER_GAP }); } else g.how = 'skip';
  }
  return { words, dropped, glosses, units, total: units.reduce((a, u) => a + u.ms + u.gap, 0) };
}

/** Stage two, vad.py: turns loudness (one number per 20 ms slice) into sentences.
    `gate` is how loud counts as talking, `hold` how long a quiet gap ends a sentence. */
export function listen(levels, { gate = 0.012, hold = 300, least = 200, slice = 20 } = {}) {
  const out = []; let on = false; let quiet = 0; let long = 0; let start = 0; let clock = 0;
  const close = (force) => { const voiced = long - quiet; if (voiced >= least || force) out.push({ start, end: start + long, kept: true }); else out.push({ start, end: start + long, kept: false }); on = false; quiet = 0; long = 0; };
  for (const v of levels) {
    clock += slice;
    if (v >= gate) { if (!on) { on = true; start = clock - slice; long = 0; } long += slice; quiet = 0; } else if (on) { long += slice; quiet += slice; if (quiet >= hold) close(false); }
  }
  if (on) close(true);
  return out;
}

/** The caption the project itself would print, for the check. */
export function caption({ units }) {
  const out = [];
  for (const u of units) {
    const p = u.kind === 'letter' ? `fs:${u.gloss}` : u.gloss;
    if (!(out.at(-1) === p && p.startsWith('fs:'))) out.push(p);
  }
  return out.join(' ');
}
