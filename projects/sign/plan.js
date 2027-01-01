/* A sentence in English goes in; the list of signs to show comes out, in sign order.

   Three steps:
   1. tidy():   the words as typed become plain words the rules know (contractions, typing slips, set phrases)
   2. translate() from ../js/sign-rules.js, the speech-to-sign project's own rules, unchanged
   3. polish(): corrections the web page adds on top, each with its reason beside it
   Every unit remembers which typed words it came from, so the page can show words moving. */

import { translate } from '../js/sign-rules.js';

const set = (s) => new Set(s.split(' '));
const obj = (s) => Object.fromEntries(s.split(', ').map((p) => p.split(': ')));

/* ---------- 1. words ---------- */
const SPLIT = obj("can't: can not, cannot: can not, won't: will not, shan't: will not, ain't: not, i'm: i am, let's: we, lets: we, dont: do not, cant: can not, wont: will not, im: i am, ive: i have, whats: what is, wheres: where is, whos: who is, hows: how is, thats: that is, doesnt: does not, didnt: did not, isnt: is not, arent: are not, wasnt: was not, havent: have not, youre: you are, theyre: they are, hes: he is, shes: she is, u: you, ur: your, r: are, pls: please, plz: please, thx: thanks, ty: thanks, gonna: going to, wanna: want to, gotta: must, o'clock: oclock, ya: you, yeah: yes, yep: yes, nope: no, hey: hello, ok: fine, okay: fine");
const PHRASES = [                                                    // set phrases: what was said, what to sign
  ['thank you', 'thanks'], ['thanks a lot', 'thanks'], ['thanks so much', 'thanks'], ['thanks very much', 'thanks'],
  ['a lot of', 'many'], ['lots of', 'many'], ['a lot', 'many'], ['right now', 'now'], ['at the moment', 'now'], ['would like to', 'want'], ['would like', 'want'],
  ['have to', 'must'], ['has to', 'must'], ['had to', 'must'], ['have got', 'have'], ['has got', 'have'], ['let us', 'we'], ['let me', 'i'], ['looking for', 'find'], ['look for', 'find'],
  ['how do you do', 'hello'], ['good bye', 'goodbye'], ['as well', 'also'], ['of course', 'yes'], ['too much', 'many'], ['sign language', 'sign language'], ['every one', 'all'], ['each other', ''],
];
const SAME = obj("went: go, gone: go, goes: go, ate: eat, eaten: eat, saw: see, seen: see, had: have, has: have, made: make, took: take, taken: take, gave: give, given: give, got: get, gotten: get, bought: buy, wrote: write, written: write, spoke: speak, spoken: speak, told: tell, met: meet, thought: think, felt: feel, found: find, sat: sit, stood: stand, ran: run, drove: drive, driven: drive, taught: teach, brought: bring, sent: send, paid: pay, won: win, came: come, slept: sleep, knew: know, known: know, understood: understand, learnt: learn, forgot: forget, forgotten: forget, drank: drink, drunk: drink, swam: swim, sang: sing, began: start, begin: start, begun: start, kids: children, kid: child, men: man, women: woman, better: good, best: good, mom: mother, mum: mother, mommy: mother, mama: mother, dad: father, daddy: father, papa: father, toilet: bathroom, restroom: bathroom, washroom: bathroom, could: can, glad: happy, ill: sick, large: big, little: small, tiny: small, huge: big, quick: fast, quickly: fast, thanks: thank-you, pretty: beautiful, lovely: beautiful, shop: store, shops: store, movie: movie, film: movie, films: movie, cinema: movie, telephone: phone, cellphone: phone, mobile: phone, laptop: computer, doctors: doctor, physician: doctor, difficult: hard, done: finish, finished: finish, end: finish, ended: finish, begins: start, correct: right, incorrect: wrong, cash: money, purchase: buy, trip: travel, hear: listen, heard: listen, kitty: cat, puppy: dog, everybody: all, everyone: all, several: many, bike: bike, airplane: airport, plane: airport, flight: airport, goodbye: goodbye, exhausted: tired, sleepy: tired, cafe: restaurant, hi: hello, sis: sister, bro: brother, classes: class, lesson: class, job: work, jobs: work, photo: photo, pupil: student, infant: baby, town: city, nation: country, earth: world, issue: problem, talks: talk, chat: talk, attempt: try, journey: travel, speaks: speak, sing: sing, parties: party, cities: city, countries: country, babies: baby, families: family, studies: study, tries: try, cries: cry, worries: worry, stories: story");
const DIGIT = obj('zero: 0, two: 2, three: 3, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, hundred: 100');
const DAYS = set('monday tuesday wednesday thursday friday saturday sunday january february april june july august september october november december tonight');
const PRON = set('i you he she we they it my your his her our their this that');
const SUBJ = set('i you he she we they it');
const MODAL = set('can could will should must would may might');
const AUX = set('am is are was were do does did have has had');
const WHQ = set('who what when where why how which');
const UNITS = set('morning afternoon evening night week month year day days weeks months years weekend');
const PAST = set('went ate saw made took gave got bought wrote spoke told met found sat ran drove taught brought sent paid won came drank swam sang finished watched cooked washed cleaned walked visited called asked played danced traveled travelled opened closed helped changed talked started stopped worked studied learned learnt read slept');
const PART = set('gone eaten seen had made taken given got gotten bought written spoken told met found driven taught brought sent paid won come finished watched cooked washed cleaned walked visited called asked played learned learnt studied forgotten worked started read done been');
const TOLD = set('know think say said believe hope tell told understand remember forget ask see');
const PARTICLE = set('up down out off away over');
const SPARE = set('some any would may might there its as than about shall ever yet already please-');       // no sign of their own here, and the sentence holds without them

const edits = (a, b) => {                                           // letters to change, add, remove or swap to turn a into b, at most 2
  if (Math.abs(a.length - b.length) > 1) return 9; const d = [...Array(a.length + 1)].map((_, i) => [i, ...Array(b.length).fill(0)]); for (let j = 1; j <= b.length; j += 1) d[0][j] = j;
  for (let i = 1; i <= a.length; i += 1) for (let j = 1; j <= b.length; j += 1) { d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1); }
  return d[a.length][b.length];
};

export function makePlanner(M, near = '') {
  const real = set(near);                                           // real words that look like one of ours: "wood" is not a slip for "good"
  const vocab = [...new Set([...Object.keys(M.words), ...Object.keys(SAME), ...'where what when name hello thanks tomorrow yesterday language always sometimes because without there their about should would could'.split(' ')])].filter((w) => w.length > 3 && /^[a-z]+$/.test(w));
  const stems = (word) => {
    const w = word.toLowerCase(); const out = [w]; const add = (x) => { if (x && x.length > 1) out.push(x); };
    if (SAME[w]) add(SAME[w]);
    if (/(ies|ily|ied)$/.test(w)) add(`${w.slice(0, -3)}y`);
    for (const s of ['ing', 'ed', 'es', 's', 'ly', 'er']) if (w.endsWith(s) && w.length > s.length + 1) { const b = w.slice(0, -s.length); add(b); add(`${b}e`); if (/(.)\1$/.test(b)) add(b.slice(0, -1)); }
    return out;
  };
  const lookup = (word) => { for (const w of stems(word)) { const k = M.words[w] || (SAME[w] && M.words[SAME[w]]); if (k) return k; } return null; };
  const small = set('a an the is am are was were be been being do does did of to for at on in by with and so then just very really not no never um uh hmm i me my mine you your he she they we it this that these those him her his us them our their but because if or from some any about there its');
  const known = (w) => small.has(w) || real.has(w) || SPLIT[w] || DIGIT[w] || DAYS.has(w) || WHQ.has(w) || lookup(w) || /\d/.test(w);

  function tidy(text) {
    const shown = []; const toks = []; const fixes = []; const ends = new Set(); const commas = new Set(); const asks = [];
    const plain = text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’‘`´]/g, "'").replace(/[“”]/g, '"');
    const letters = plain.replace(/[^A-Za-z]/g, ''); const shout = letters.length > 5 && /\s/.test(plain.trim()) && letters.replace(/[^A-Z]/g, '').length > letters.length * 0.7;
    const parts = plain.split(/\s+/).filter(Boolean); const typed = text.trim().split(/\s+/);
    const title = parts.length > 2 && parts.filter((p) => /^[A-Z][a-z]/.test(p)).length > parts.length * 0.7;
    parts.forEach((raw, i) => {
      const bits = raw.match(/[A-Za-z0-9]+(?:'[A-Za-z]+)*/g) || [];
      if (bits.length) {
        const src = shown.length; shown.push(typed[i].replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '') || bits.join(' '));
        for (const b of bits) { const w = shout ? b.toLowerCase() : b; toks.push({ w, src: [src] }); }
      }
      if (/[.!?;:]["')]*$/.test(raw) && !/^(mr|mrs|ms|dr)\.$/i.test(raw)) { ends.add(toks.length - 1); if (/\?/.test(raw)) asks.push(toks.length - 1); } else if (/[,]$/.test(raw)) commas.add(toks.length - 1);
    });
    // contractions, chat spellings, possessives
    let out = [];
    toks.forEach((t, i) => {
      const low = t.w.toLowerCase(); let words = null;
      if (SPLIT[low] && !(low === 'im' && t.w === 'IM')) words = SPLIT[low].split(' ');
      else if (/n't$/.test(low)) words = [low.slice(0, -3), 'not'];
      else if (/'(re|ve|ll|d|m)$/.test(low)) words = [low.split("'")[0], { re: 'are', ve: 'have', ll: 'will', d: 'would', m: 'am' }[low.split("'")[1]]];
      else if (/'s$/.test(low)) { const b = low.slice(0, -2); words = /^(it|what|where|who|how|that|there|he|she|here|when|why)$/.test(b) ? [b, 'is'] : [t.w.slice(0, -2)]; }
      if (!words) words = [t.w.replace(/'/g, '')];
      words.forEach((w, k) => out.push({ w, src: t.src, end: k === words.length - 1 && ends.has(i), ask: k === words.length - 1 && asks.includes(i), comma: k === words.length - 1 && commas.has(i) }));
    });
    // capitals: a known word in the middle of a sentence is lower case unless it is a name; typing slips
    out.forEach((t, i) => {
      const low = t.w.toLowerCase(); const before = out.slice(Math.max(0, i - 2), i).map((x) => x.w.toLowerCase()).join(' ');
      const named = /(name is|call me|named|called)$/.test(before) || (/name is \S+$/.test(out.slice(Math.max(0, i - 3), i).map((x) => x.w.toLowerCase()).join(' ')) && /^[A-Z]/.test(t.w));
      const first = i === 0 || out[i - 1].end;
      if (named && !small.has(low) && (!/call me$/.test(before) || /^[A-Z]/.test(t.w) || !known(low))) { t.name = true; t.w = t.w[0].toUpperCase() + t.w.slice(1).toLowerCase(); return; }
      const two = [[out[i + 1], !t.end], [out[i - 1], !out[i - 1]?.end]].some(([x, near]) => x && near && /^[A-Z][a-z]/.test(x.w) && !lookup(x.w.toLowerCase()) && !small.has(x.w.toLowerCase()) && !DAYS.has(x.w.toLowerCase()) && !WHQ.has(x.w.toLowerCase()));
      if (!first && !title && two && /^[A-Z][a-z]/.test(t.w) && lookup(low)) { t.name = true; return; }          // New York, Will Smith
      if (/^[A-Z]/.test(t.w) && (lookup(low) || small.has(low) || WHQ.has(low) || MODAL.has(low) || SPLIT[low]) && !(t.w.length > 1 && t.w === t.w.toUpperCase() && !lookup(low))) { t.w = low; return; }
      if (/^[A-Z]/.test(t.w) && !first && !title) return;                                          // a name
      if (low.length < 4 || known(low)) { if (first || title || t.w === low) t.w = low; return; }
      const score = vocab.map((v) => [edits(low, v), v]).filter((x) => x[0] === 1).map(([, v]) => [slip(low, v), v]).sort((a, b) => a[0] - b[0]); const top = score[0];
      if (top && (!score[1] || score[1][0] > top[0])) { fixes.push([shown[t.src[0]], top[1]]); t.w = top[1]; } else if (first || title) t.w = low;
    });
    out.forEach((t, i) => { if (/^sing$/i.test(t.w) && out[i + 1]?.w.toLowerCase() === 'language') { fixes.push([shown[t.src[0]], 'sign']); t.w = 'sign'; } });
    // set phrases
    for (const [from, to] of PHRASES) {
      const f = from.split(' ');
      for (let i = 0; i + f.length <= out.length; i += 1) {
        if (!f.every((w, k) => out[i + k].w.toLowerCase() === w && (k === f.length - 1 || !out[i + k].end))) continue;
        const cut = out.slice(i, i + f.length); const last = cut.at(-1); const ws = to ? to.split(' ') : [];
        if (ws.length === f.length) continue;
        const src = [...new Set(cut.flatMap((c) => c.src))];
        out.splice(i, f.length, ...ws.map((w, k) => ({ w, src, end: k === ws.length - 1 && last.end, ask: k === ws.length - 1 && last.ask, comma: k === ws.length - 1 && last.comma })));
      }
    }
    return { shown, toks: out, fixes };
  }
  const slip = (a, b) => (b.length > a.length ? 0 : b.length < a.length ? 2 : [...a].sort().join('') === [...b].sort().join('') ? 1 : 3) + (a[0] === b[0] ? 0 : 5);   // a missing letter is the likeliest slip; equally likely words: leave it alone

  /* ---------- clauses: each gets its own order ---------- */
  function clauses(toks) {
    const out = [[]];
    toks.forEach((t, i) => {
      const low = t.w.toLowerCase(); const next = toks[i + 1]?.w.toLowerCase(); const cur = out.at(-1);
      if (cur.length > 1 && /^(but|because|so|and)$/.test(low) && (SUBJ.has(next) || /^(my|your)$/.test(next))) { cur.at(-1).stop = true; out.push([t]); } else cur.push(t);
      if (t.end) { out.at(-1).ask = t.ask; out.at(-1).full = true; out.push([]); } else if (t.comma && next && (PRON.has(next) || MODAL.has(next) || AUX.has(next) || WHQ.has(next) || next === 'please' || /^(hello|yes|no|sorry|thanks|fine)$/.test(low))) out.push([]);
    });
    return out.filter((c) => c.length);
  }

  /* ---------- 2 and 3. the project's rules, then the page's corrections ---------- */
  function order(c, ctx) {
    const low = c.map((t) => t.w.toLowerCase()); const first = low.find((w) => !/^(and|but|so|because)$/.test(w));
    const after = low[low.indexOf(first) + 1]; const ask = c.ask || (WHQ.has(first) && !SUBJ.has(after) && !/^(my|your|his|her|our|the)$/.test(after)) || ((MODAL.has(first) || AUX.has(first)) && (SUBJ.has(after) || /^(my|your|his|her|our|there|the)$/.test(after)));
    const r = translate(c.map((t) => t.w.replace(/[^A-Za-z0-9]/g, '') || 'x').join(' '), { strip: true });
    const gone = new Set(); const flags = {}; const at = (i) => low[i];
    low.forEach((w, i) => {                                           // what each word is doing here
      const p = at(i - 1); const n = at(i + 1);
      if (w === 'it' && /^(is|was|will)$/.test(n || '') && !ask) gone.add(i);                        // "it is cold": nobody is pointed at
      if (w === 'it' && /^(is|was)$/.test(p || '') && ask && (!n || /^(cold|hot|warm|raining|snowing|late|early|time)$/.test(n))) gone.add(i);
      if (w === 'there' && (/^(is|are|was|were)$/.test(n || '') || /^(is|are|was|were)$/.test(p || '')) && i < c.length - 1) { flags[i] = { as: 'have' }; }   // "there is" is signed HAVE
      if (w === 'going' && n === 'to' && lookup(at(i + 2) || '') && /^(am|is|are|be)$/.test(p || at(i - 2) || '') && !/^(school|home|store|hospital|college|university|library|church|bed|work|class|office|party|movie|city|country|restaurant|airport|house|bathroom)$/.test(at(i + 2))) { if (ctx.time) gone.add(i); else flags[i] = { as: 'will' }; }
      if (/^(will|would)$/.test(w) && ctx.time) gone.add(i);                                          // the time word already says when
      if (PARTICLE.has(w) && (lookup(p || '') || /^(wake|woke|hurry|grow|give)$/.test(p || ''))) gone.add(i);
      if (SPARE.has(w) && !flags[i] && !(w === 'there' && i === c.length - 1)) gone.add(i);
      if (w === 'too') { if (n && lookup(n)) gone.add(i); else flags[i] = { as: 'also' }; }
      if (w === 'that' && TOLD.has(p) && n) gone.add(i);
      if (/^(when|who|which|that)$/.test(w) && !ask && i > 0 && !TOLD.has(p) && n && !/^(is|are|was)$/.test(p)) gone.add(i);   // "the man who lives here"
      if (w === 'when' && !ask && i === 0) gone.add(i);
      if (w === 'meeting' && /^(am|is|are|was|were|be|not)$/.test(p || '') && n) flags[i] = { as: 'meet' };
      if (/^(have|has|had)$/.test(w)) { const k = low.findIndex((x, j) => j > i && PART.has(x)); if (k > 0 && k - i < 4 && low.slice(i + 1, k).every((x) => SUBJ.has(x) || /^(not|never|already|just|ever)$/.test(x))) { gone.add(i); flags.done = true; if (at(k) === 'been') { gone.add(k); flags.done = false; } } }
      if (/^(um|uh|hmm|er)$/.test(w)) gone.add(i);
    });
    const acts = low.filter((w, i) => PAST.has(w) && !gone.has(i) && !/^(is|are|am|was|were|be)$/.test(at(i - 1) || '')).length; const did = low.includes('did');
    const wh = low.some((w) => WHQ.has(w)) && ask; const neg = low.some((w) => w === 'not' || w === 'never' || w === 'no');
    const timed = ctx.time; const readNow = low.includes('read') && !did && !flags.done;
    if (!neg && !wh && !timed && !low.some((w) => /^(every|always|finish|finished|done)$/.test(w)) && ((acts && !flags.done && !readNow) || (did && ask))) flags.done = true;

    let items = r.glosses.map((g) => ({ i: g.id, g: g.gloss, w: low[g.id], spell: g.spell, moved: g.moved || null })).filter((x) => !gone.has(x.i));
    const group = (test, where) => { const a = items.filter(test); items = items.filter((x) => !test(x)); a.sort((x, y) => x.i - y.i); if (where === 'front') items.unshift(...a); else items.push(...a); return a; };
    const back = (x) => { items = items.filter((y) => y !== x); const k = items.findIndex((y) => y.moved !== 'front' && y.i > x.i); x.moved = null; if (k < 0) { const e = items.findIndex((y) => y.moved === 'end'); items.splice(e < 0 ? items.length : e, 0, x); } else items.splice(k, 0, x); };
    for (const x of [...items]) {
      const p = at(x.i - 1);
      if (x.w === 'never') { x.g = 'NEVER'; x.moved = null; }                                        // the project signs "never" as NOT; there is a sign for it
      if (x.w === 'no' && x.i === 0) { x.g = 'NO'; }                                                  // "No, thank you" is an answer
      if (/^(always|never)$/.test(x.w) && x.moved) back(x);                                           // stays beside the verb
      if (UNITS.has(x.w) && x.moved && (/^(good|one|a|my|your|number|many|busy|nice|bad|new|happy)$/.test(p || '') || /^(\d+|one|four|five|six|seven|eight|nine|ten)$/.test(p || '') || DIGIT[p])) back(x);   // "good morning" is a greeting, "one week" an amount
      if (x.moved === 'front' && /^see you/.test(low.slice(Math.max(0, x.i - 2), x.i).join(' '))) back(x);   // "see you later" keeps its order
      if (x.moved === 'end' && !ask && !TOLD.has(p) && x.i < c.length - 1 && !low.slice(0, x.i).some((w) => TOLD.has(w))) back(x);
    }
    // whole time phrases go first together: every day, last week, two days ago, at 5, on Monday
    const T = new Set(items.filter((x) => x.moved === 'front').map((x) => x.i));
    low.forEach((w, i) => {
      if (DAYS.has(w)) T.add(i);
      if (UNITS.has(w) && /^(every|last|next|this|each)$/.test(at(i - 1) || '')) { T.add(i); T.add(i - 1); }
      if (w === 'ago') { T.add(i); T.add(i - 1); T.add(i - 2); }
      if (/^\d+$/.test(c[i].w) || DIGIT[w] || /^(one|four|five|six|seven|eight|nine|ten)$/.test(w)) { if (at(i - 1) === 'at' || /^(pm|am|oclock)$/.test(at(i + 1) || '')) { T.add(i); if (/^(pm|am|oclock)$/.test(at(i + 1) || '')) T.add(i + 1); } }
    });
    for (const x of items) if (T.has(x.i)) x.moved = 'front';
    group((x) => x.moved === 'front', 'front');
    const main = () => items.filter((x) => !x.moved || x.moved === 'end');
    // question words that come in pairs stay together at the end: what time, how many, how old
    const pair = (a, b) => { const q = items.find((x) => x.w === a && x.moved === 'end'); const y = q && items.find((x) => x.w === b && x.i === q.i + 1); return y ? [q, y] : null; };
    const wt = pair('what', 'time'); if (wt) { items = items.filter((x) => x !== wt[1]); items.splice(items.indexOf(wt[0]), 0, wt[1]); }
    for (const b of ['many', 'much', 'old', 'long', 'far', 'big']) { const hm = pair('how', b); if (hm) { items = items.filter((x) => x !== hm[1]); items.push(hm[1]); } }
    if (/^how are you/.test(low.join(' ')) && main().length === 2) { const q = items.find((x) => x.w === 'how'); items = items.filter((x) => x !== q); items.splice(items.findIndex((x) => x.w === 'you'), 0, q); q.moved = null; }   // the set greeting
    // "can you help": the person first, then the ability
    for (let k = 0; k < items.length - 1; k += 1) if (MODAL.has(items[k].w) && SUBJ.has(items[k + 1].w) && ask) { [items[k], items[k + 1]] = [items[k + 1], items[k]]; break; }
    const lead = main()[0]; if (ask && lead && MODAL.has(lead.w) && /^(my|your|his|her|the)$/.test(at(lead.i + 1) || '')) { items = items.filter((x) => x !== lead); const e = items.findIndex((x) => x.moved === 'end'); items.splice(e < 0 ? items.length : e, 0, lead); }
    // NOT follows the word it denies when nothing comes after that word: I UNDERSTAND NOT
    const n = items.findIndex((x) => x.g === 'NOT');
    if (n >= 0) {
      const x = items[n]; if (x.w === 'no') { const v = items.findIndex((y, k) => k < n && lookup(y.w || '') && !SUBJ.has(y.w) && !y.moved); if (v >= 0) { items.splice(n, 1); items.splice(v, 0, x); } }
      const k = items.indexOf(x); const rest = items.slice(k + 1).filter((y) => y.moved !== 'end' && y.w !== 'please');
      if (k > 0 && !items[k - 1].moved && !MODAL.has(items[k - 1].w) && rest.length === 1) { items.splice(k, 1); items.splice(items.indexOf(rest[0]) + 1, 0, x); x.turned = true; }
    }
    if (flags.done) { const e = items.findIndex((x) => x.moved === 'end'); items.splice(e < 0 ? items.length : e, 0, { i: -1, g: 'FINISH', added: true }); }   // it already happened, and no time word says so
    return items.map((x) => {
      if (x.added) return { kind: 'sign', key: 'FINISH', label: 'FINISH', src: [], added: 'Added to show that it already happened' };
      const t = c[x.i]; const as = flags[x.i]?.as; return { ...unit(as || (x.g === 'NO' ? 'no' : x.g === 'NOT' ? 'not' : x.g === 'NEVER' ? 'never' : x.w), t, c[x.i + 1]?.w.toLowerCase(), !as && (t.name || (x.spell && !lookup(x.w)))), src: t.src, moved: x.turned ? 'after' : x.moved };
    }).filter((u) => u.kind === 'sign' || u.letters.length);
  }

  function unit(w, t, next, name) {
    const sign = (key, label) => ({ kind: 'sign', key, label: label || M.signs[key].means.toUpperCase() });
    const spell = (s) => { const letters = [...String(s).toUpperCase()].filter((ch) => /[A-Z0-9]/.test(ch)); return { kind: 'spell', letters, label: letters.join('-') }; };
    /* The only clip of pointing points at you, the viewer, so it would say "you". For someone or something else the drawn hand points to the side. */
    const side = (hand, x) => ({ kind: 'spell', hand, letters: [x.toUpperCase()], label: x.toUpperCase() });
    if (name) return spell(t.w);
    if (w === 'i') return sign('IX-ME', 'I'); if (w === 'me') return sign('IX-ME', 'ME');
    if (w === 'my' || w === 'mine') return sign('POSS-ME', w.toUpperCase()); if (w === 'you') return sign('IX-YOU', 'YOU'); if (w === 'your' || w === 'yours') return sign('POSS-YOU', w.toUpperCase());
    if (w === 'we' || w === 'us') return sign('IX-WE', w.toUpperCase()); if (w === 'they' || w === 'them' || w === 'these' || w === 'those') return sign('IX-THEY', w.toUpperCase());
    if (w === 'her' ? next && !/^(now|today|yesterday|tomorrow|please|again|here|there|because|but|and|to|at|in|on|with|for)$/.test(next) : /^(his|hers|their|theirs|its)$/.test(w)) return side('open', w);
    if (/^(he|him|she|her|it|this|that|there)$/.test(w)) return side('point', w);
    if (DIGIT[w]) return spell(DIGIT[w]);
    if (/^\d+$/.test(w)) return M.words[w] ? sign(M.words[w], w) : spell(w);
    if (/^(food|job|plane|airplane)$/.test(w)) return sign(lookup(w), w.toUpperCase());
    const key = lookup(w); return key ? sign(key, { 'THANK-YOU': 'THANK YOU' }[key]) : spell(w === 'oclock' ? 'oclock' : w);
  }

  const plan = (text) => {
    const { shown, toks, fixes } = tidy(text || ''); const cs = clauses(toks); const units = []; let time = false;
    for (const c of cs) {
      const low = c.map((t) => t.w.toLowerCase());
      if (low.some((w, i) => /^(yesterday|today|tomorrow|now|later|soon|ago|tonight)$/.test(w) || DAYS.has(w) || (UNITS.has(w) && /^(last|next|this|every)$/.test(low[i - 1] || '')))) time = true;
      units.push(...order(c, { time })); if (c.full) time = false;
    }
    for (let i = units.length - 1; i > 0; i -= 1) if (units[i].key === units[i - 1].key && units[i].kind === 'sign' && units[i].label === units[i - 1].label) { units[i - 1].src = [...new Set([...units[i - 1].src, ...units[i].src])]; units.splice(i, 1); }
    const used = new Set(units.flatMap((u) => u.src));
    return { words: shown.map((t, i) => ({ t, out: !used.has(i) })), units, fixes };
  };
  plan.lookup = lookup; return plan;
}
