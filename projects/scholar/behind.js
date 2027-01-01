/* What leaves the computer, the tests, and the limits. */
import { h, s, chips, swap, STILL, onScreen } from '../kit/dom.js';
import { OUTLINE, robot, owl } from '../kit/cast.js';

const G = window.gsap;
const ICON = { doc: 'M14 2H7a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7zM14 2v5h5M9 12h6M9 16h6', scale: 'M12 4v16M7 20h10M5 8h14M5 8l-3 6h6zM19 8l-3 6h6z', pen: 'M4 20l1-5L16 4l4 4L9 19zM13.5 6.5l4 4', list: 'M9 6h11M9 12h11M9 18h11M4 6h.1M4 12h.1M4 18h.1', hand: 'M5 12.5l4.5 4.5L19 7.5', lock: 'M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3', star: 'M12 4l2.5 5.2 5.7.7-4.2 3.9 1.1 5.6L12 16.7l-5.1 2.7L8 13.8 3.8 9.900l5.700-.7z', site: 'M4 5h16v14H4zM4 9h16M7 7h.1' };
const BOX = {
  read: ['doc', 'Reader', 'résumé to facts'], score: ['scale', 'Scorer', 'points out of 100'], tailor: ['pen', 'Tailor', 'new wording'], form: ['list', 'Form filler', 'in a Chrome window'], gate: ['hand', 'Your approval', 'yes or no'], keep: ['lock', 'Your details', 'kept in memory'], ai: ['star', 'AI service', 'Gemini or Claude'], sites: ['site', 'Job sites', 'public posts'],
};
const WIDE = { size: [1000, 430], frame: [14, 14, 640, 402], w: 176, h: 104, at: { read: [40, 62], score: [246, 62], tailor: [452, 62], keep: [40, 276], form: [246, 276], gate: [452, 276], ai: [806, 62], sites: [806, 276] } };
const TALL = { size: [360, 660], frame: [8, 8, 344, 480], w: 152, h: 108, at: { read: [22, 52], tailor: [186, 52], score: [22, 196], keep: [186, 196], form: [22, 356], gate: [186, 356], ai: [186, 540], sites: [22, 540] } };
const MODE = {
  key: { title: 'Your computer', say: 'The text of the résumé goes to the AI service you choose.', off: [], on: ['ai', 'sites'] },
  none: { title: 'Your computer', say: 'Nothing goes to an AI. Reading and scoring still work, and tailoring is off.', off: ['ai', 'tailor'], on: ['sites'] },
  demo: { title: 'A public demo', say: 'A made-up résumé and made-up posts. No job site is contacted, and no form is sent.', off: ['ai', 'tailor', 'sites', 'form', 'gate'], on: [] },
};
const TEXT = {
  read: () => 'Turns a PDF, a scan, a photo or a drawing into text, and then into facts.',
  score: (m) => (m === 'demo' ? 'Scores a short list of made-up posts that comes with the app.' : 'Compares each post with the résumé and gives it a score out of 100.'),
  tailor: (m) => (m === 'key' ? 'Sends the résumé and one post to the AI, and puts back anything the AI leaves out.' : 'Needs an AI key, so it is off here.'),
  form: (m) => (m === 'demo' ? 'Switched off in the demo.' : 'Fills in the form in a Chrome window on your computer, and stops where it may not answer.'),
  gate: (m) => (m === 'demo' ? 'Nothing to approve, because the demo never fills in a form.' : 'Nothing is sent until you press Approve. No answer in five minutes counts as no.'),
  keep: () => 'Your contact details and settings live in memory while the app is open. Short-lived files, like the PDF for a form, are deleted afterwards.',
  ai: (m) => (m === 'key' ? 'Google Gemini or Anthropic Claude, with your own key. It gets the text of the résumé and the job post.' : m === 'none' ? 'Not used. Without a key, nothing is sent to an AI.' : 'Used only if visitors paste in a key of their own, which is kept for that visit.'),
  sites: (m) => (m === 'demo' ? 'Not contacted at all.' : 'Posts come in, and an application goes out only after you approve it. Many job sites restrict automated access, and their terms come first.'),
};

export function how(root, page) {
  let mode = 'key'; let picked = 'gate'; let L = null; let tall = null; let raf = 0; const box = h('div', { class: 'board' }); const view = h('div'); const info = h('div', { class: 'panel-info', style: 'min-height:6rem', 'aria-live': 'polite' }); const say = h('p', { class: 's-says', 'aria-live': 'polite' });
  box.append(chips([['key', 'With an AI key'], ['none', 'Without an AI key'], ['demo', 'Demo mode']], mode, (m) => { mode = m; draw(); }, 'Mode'), view, say, info); root.append(box);
  const mid = (k, side) => { const [x, y] = L.at[k]; return side === 'r' ? [x + L.w, y + L.h / 2] : side === 'l' ? [x, y + L.h / 2] : side === 't' ? [x + L.w / 2, y] : [x + L.w / 2, y + L.h]; };
  const wire = (a, sa, b, sb, bend = 0.5) => { const [x1, y1] = mid(a, sa); const [x2, y2] = mid(b, sb); const flat = 'lr'.includes(sa); const k = flat ? (x2 - x1) * bend : (y2 - y1) * bend; return flat ? `M${x1} ${y1}C${x1 + k} ${y1} ${x2 - k} ${y2} ${x2} ${y2}` : `M${x1} ${y1}C${x1} ${y1 + k} ${x2} ${y2 - k} ${x2} ${y2}`; };
  const wires = () => (tall ? [['read', 'r', 'tailor', 'l', 'in'], ['tailor', 'b', 'ai', 'r', 'ai'], ['read', 'b', 'score', 't', 'in'], ['score', 'b', 'form', 't', 'form'], ['keep', 'b', 'form', 'r', 'form'], ['form', 'r', 'gate', 'l', 'form'], ['gate', 'b', 'sites', 't', 'sites']] : [['read', 'r', 'score', 'l', 'in'], ['score', 'r', 'tailor', 'l', 'in'], ['tailor', 'r', 'ai', 'l', 'ai'], ['tailor', 'b', 'form', 't', 'form'], ['keep', 'r', 'form', 'l', 'form'], ['form', 'r', 'gate', 'l', 'form'], ['gate', 'r', 'sites', 'l', 'sites'], ['sites', 't', 'score', 'b', 'posts']]);
  let dots = [];
  function draw() {
    L = tall ? TALL : WIDE; const M = MODE[mode]; const [fx, fy, fw, fh] = L.frame; const isOff = (k) => M.off.includes(k);
    const svg = s('svg', { class: 's-map', viewBox: `0 0 ${L.size.join(' ')}`, role: 'group', 'aria-label': 'What runs on the computer and what goes out', style: tall ? 'max-width:430px;margin:0 auto' : null });
    svg.append(s('rect', { x: fx, y: fy, width: fw, height: fh, rx: 26, fill: 'var(--sky)', stroke: 'var(--c-line)', 'stroke-width': 3 }), s('text', { x: fx + 24, y: fy + 30, style: 'font-weight:700' }, M.title));
    dots = [];
    for (const [a, sa, b, sb, kind] of wires()) {
      const off = isOff(a) || isOff(b) || (kind === 'form' && mode === 'demo') || (kind === 'posts' && mode === 'demo'); const out = ['ai', 'sites', 'posts'].includes(kind);
      const p = s('path', { class: `wire ${out && !off ? 'out' : ''} ${off ? 'cut' : ''}`, d: kind === 'ai' && tall ? `M${L.at.tailor[0] + L.w} ${L.at.tailor[1] + 54}H${fx + fw - 8}V${L.at.ai[1] + 54}H${L.at.ai[0] + L.w}` : kind === 'posts' ? `M${mid('sites', 't')}V${L.at.sites[1] - 46}H${mid('score', 'b')[0] + 40}V${L.at.score[1] + L.h}` : wire(a, sa, b, sb) }); svg.append(p);
      if (!off) { const d = out ? s('g', null, s('rect', { x: -12, y: -9, width: 24, height: 18, rx: 4, fill: 'var(--panel)', stroke: 'var(--accent)', 'stroke-width': 2.5 }), s('path', { d: 'M-11 -7L0 2L11 -7', fill: 'none', stroke: 'var(--accent)', 'stroke-width': 2.5 })) : s('circle', { r: 6, fill: 'var(--flow)' }); svg.append(d); dots.push({ p, d, len: 0, u: Math.random() }); }
    }
    for (const [k, [ic, name, sub]] of Object.entries(BOX)) {
      const [x, y] = L.at[k]; const label = k === 'sites' && mode === 'demo' ? 'not contacted' : isOff(k) ? 'off' : k === 'read' && mode === 'demo' ? 'a made-up résumé' : k === 'score' && mode === 'demo' ? 'made-up posts' : sub;
      const pick = () => { picked = k; for (const b of svg.querySelectorAll('.box')) b.setAttribute('aria-pressed', String(b === g)); tell(); };
      const g = s('g', { class: `box ${isOff(k) ? 'off' : ''}`, role: 'button', tabindex: 0, 'aria-pressed': String(picked === k), 'aria-label': `${name}, ${label}`, onclick: pick, onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } } },
        s('rect', { x, y, width: L.w, height: L.h, rx: 16, fill: 'var(--panel)', stroke: 'var(--line)', 'stroke-width': 3 }), s('svg', { x: x + L.w / 2 - 16, y: y + 12, width: 32, height: 32, viewBox: '0 0 24 24', fill: 'none', stroke: 'var(--link)', 'stroke-width': 1.7, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, s('path', { d: ICON[ic] })),
        s('text', { x: x + L.w / 2, y: y + 66, 'text-anchor': 'middle' }, name), s('text', { class: 'sub', x: x + L.w / 2, y: y + 87, 'text-anchor': 'middle' }, label)); svg.append(g);
    }
    swap(view, svg); for (const o of dots) o.len = o.p.getTotalLength(); place(0); say.textContent = MODE[mode].say; tell();
  }
  const tell = () => swap(info, h('h3', null, BOX[picked][1]), h('p', null, TEXT[picked](mode)));
  const place = (dt) => { for (const o of dots) { o.u = STILL ? 0.5 : (o.u + dt * 0.28) % 1; const q = o.p.getPointAtLength(o.len * o.u); o.d.setAttribute('transform', `translate(${q.x} ${q.y})`); o.d.style.opacity = Math.min(1, o.u * 9, (1 - o.u) * 9); } };
  let last = 0; const loop = (t) => { raf = 0; if (!onScreen(box) || STILL) return; place(Math.min(0.05, (t - last) / 1000)); last = t; raf = requestAnimationFrame(loop); }; const wake = () => { if (!raf) raf = requestAnimationFrame(loop); };
  const fit = () => { const t = box.clientWidth < 860; if (t !== tall && box.clientWidth) { tall = t; draw(); } }; new ResizeObserver(fit).observe(box); fit(); page.addEventListener('shown', wake); document.addEventListener('visibilitychange', wake); wake();
}

/* ---------------- tests ---------------- */
const GROUPS = [
  ['Reading files', 5, 'Good files turn into text. Missing and unsupported ones give an error.'], ['Facts and scores', 16, 'The facts from a résumé and the points for a job come out as expected, and the score never passes 100.'], ['The AI connection', 9, 'A stand-in plays the AI. A missing key or an unknown provider gives an error.'],
  ['Tailoring and printing', 23, 'The résumé keeps its name and its lists, and the PDF reads back as clean text.'], ['Forms and approval', 47, 'No setting means no answer. Skip, silence and a late press never send anything.'], ['The app itself', 28, 'The demo runs without a key, and personal details never reach the disk or a log.'],
];
export function testing(root) {
  const box = h('div', { class: 'board' }); const say = h('p', { class: 's-says', 'aria-live': 'polite' }, 'Press a group to see what it checks.'); const count = h('b', null, '0'); const grid = h('div', { class: 's-lamps' }); let run = 0; const bulbs = [];
  GROUPS.forEach(([name, n, text]) => { const row = h('span', { class: 's-bulbs', 'aria-hidden': 'true' }, Array.from({ length: n }, () => { const b = h('i'); bulbs.push(b); return b; })); const g = h('button', { class: 's-group', type: 'button', 'aria-pressed': 'false', onclick: () => { for (const x of grid.children) x.setAttribute('aria-pressed', String(x === g)); say.textContent = text; if (G && !STILL) G.fromTo(row.children, { scale: 0.6 }, { scale: 1, duration: 0.4, stagger: 0.012, ease: 'back.out(3)' }); } }, h('span', null, h('span', null, name), h('span', { class: 'num' }, String(n))), row); grid.append(g); });
  const go = h('button', { class: 'btn', type: 'button', onclick: () => play() }, 'Run the tests');
  box.append(h('div', { class: 's-under', style: 'margin:0 0 var(--space)' }, h('div', { class: 's-score' }, count, h('span', null, 'of 128 passed')), go), grid, say); root.append(box);
  function play() { const id = ++run; bulbs.forEach((b) => b.classList.remove('on')); if (STILL) { bulbs.forEach((b) => b.classList.add('on')); count.textContent = '128'; return; } let i = 0; const step = () => { if (id !== run) return; if (onScreen(box)) for (let k = 0; k < 1 && i < bulbs.length; k += 1, i += 1) { const b = bulbs[i]; b.classList.add('on', 'pop'); setTimeout(() => b.classList.remove('pop'), 200); } count.textContent = String(i); if (i < bulbs.length) setTimeout(step, 24); }; step(); }
  play();
}

export function limits(root) {
  const pic = (...kids) => s('svg', { viewBox: '0 0 240 130', 'aria-hidden': 'true' }, ...kids); const box = (x, y, w, hh, fill, r = 8) => s('rect', { x, y, width: w, height: hh, rx: r, fill, ...OUTLINE }); const at = (g, t) => { const o = s('g', { transform: t }); o.append(g); return o; };
  const bars = (x, y, n) => Array.from({ length: n }, (_, i) => s('rect', { x, y: y + i * 14, width: 62 - (i % 2) * 18, height: 7, rx: 3.5, fill: 'var(--wire)' }));
  const browser = (x, y, inside) => s('g', null, box(x, y, 104, 82, 'var(--panel)'), s('path', { d: `M${x} ${y + 18}h104`, ...OUTLINE }), s('circle', { cx: x + 12, cy: y + 9, r: 3, fill: 'var(--c-line)' }), inside);
  const CARDS = [
    ['Job sites come first', 'Many restrict automated access. Check their terms before using a tool like this.', pic(s('path', { d: 'M120 128V60', ...OUTLINE, 'stroke-width': 8 }), box(62, 20, 116, 52, 'var(--panel)', 12), s('path', { d: 'M92 46h56', stroke: 'var(--fail)', 'stroke-width': 12, 'stroke-linecap': 'round' }), at(robot('think'), 'translate(36 84) scale(.44)'))],
    ['Only a pretend browser', 'The form filler is tested with a fake browser. It hasn’t been tested on live job sites.', pic(browser(96, 24, s('g', { 'stroke-dasharray': '6 6' }, s('path', { d: 'M112 62h70M112 78h50', stroke: 'var(--wire)', 'stroke-width': 7, 'stroke-linecap': 'round' }))), at(robot('idle'), 'translate(48 74) scale(.56)'))],
    ['Pages change', 'When a job site moves things around, reading it can break until I fix it.', pic(browser(24, 24, s('g', null, ...bars(40, 52, 3))), s('g', { transform: 'rotate(7 170 70)' }, browser(118, 30, s('g', null, s('rect', { x: 134, y: 92, width: 50, height: 7, rx: 3.5, fill: 'var(--wire)' }), s('rect', { x: 176, y: 58, width: 34, height: 24, rx: 5, fill: 'var(--c-glow)' })))))],
    ['AI can make things up', 'The rule against it is only an instruction, so read the new résumé yourself.', pic(box(112, 14, 84, 104, '#fffdf8'), ...bars(124, 32, 4), s('rect', { x: 122, y: 90, width: 62, height: 14, rx: 5, fill: '#f8d3c9', stroke: '#bd5f58', 'stroke-width': 2 }), at(owl('idle'), 'translate(64 74) scale(.84)'))],
  ];
  root.append(h('div', { class: 's-limits' }, CARDS.map(([t, d, art]) => h('div', { class: 's-limit' }, art, h('b', null, t), h('span', null, d)))));
}
