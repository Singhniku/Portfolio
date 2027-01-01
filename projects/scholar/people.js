/* The person on the flat pages, drawn to match the kit's cast. */
import { s } from '../kit/dom.js';
import { OUTLINE, robot, setRobot, owl } from '../kit/cast.js';

const ARM = { idle: 'M34 34Q50 44 46 64', take: 'M-34 34Q-62 22 -74 2', think: 'M34 36Q56 26 30 2', happy: 'M34 34Q60 22 62 -6' };
export function you(mood = 'idle') {
  const g = s('g', null,
    s('path', { d: 'M-42 74C-42 28 -26 14 0 14C26 14 42 28 42 74Z', fill: 'var(--c-shirt)', ...OUTLINE }),
    s('rect', { x: -9, y: 2, width: 18, height: 20, rx: 7, fill: 'var(--c-skin)' }),
    s('circle', { cx: 0, cy: -62, r: 13, fill: 'var(--c-hair)', ...OUTLINE }),
    s('circle', { cx: 0, cy: -22, r: 34, fill: 'var(--c-skin)', ...OUTLINE }),
    s('path', { d: 'M-35 -20C-40 -70 40 -70 35 -20C24 -28 14 -38 6 -46C-4 -36 -18 -30 -35 -20Z', fill: 'var(--c-hair)', ...OUTLINE }),
    s('g', { class: 'blink' }, s('circle', { cx: -12, cy: -16, r: 3.8, fill: 'var(--c-line)' }), s('circle', { cx: 12, cy: -16, r: 3.8, fill: 'var(--c-line)' })),
    s('path', { class: 'y-mouth', d: 'M-7 -4Q0 3 7 -4', fill: 'none', ...OUTLINE }),
    s('circle', { cx: -21, cy: -7, r: 5, fill: 'var(--c-cheek)', opacity: 0.8 }), s('circle', { cx: 21, cy: -7, r: 5, fill: 'var(--c-cheek)', opacity: 0.8 }),
    s('path', { class: 'y-arm', fill: 'none', stroke: 'var(--c-line)', 'stroke-width': 17, 'stroke-linecap': 'round' }), s('path', { class: 'y-arm', fill: 'none', stroke: 'var(--c-skin)', 'stroke-width': 11, 'stroke-linecap': 'round' }));
  g.mood = (m) => { for (const a of g.querySelectorAll('.y-arm')) a.setAttribute('d', ARM[m] || ARM.idle); g.querySelector('.y-mouth').setAttribute('d', m === 'think' ? 'M-6 -2H6' : m === 'happy' ? 'M-10 -6Q0 8 10 -6' : 'M-7 -4Q0 3 7 -4'); };
  g.mood(mood); return g;
}
/** One character in its own small picture. `art.mood('happy')` changes the face. */
export function figure(kind, mood, width) {
  const g = kind === 'you' ? you(mood) : kind === 'owl' ? owl(mood) : robot(mood); const [x, y, w, hh] = kind === 'you' ? [-84, -80, 156, 158] : kind === 'owl' ? [-58, -66, 116, 130] : [-68, -102, 136, 182];
  const art = s('svg', { viewBox: `${x} ${y} ${w} ${hh}`, width, height: Math.round((width * hh) / w), 'aria-hidden': 'true', style: 'overflow:visible;flex:none;max-width:100%' }, g);
  art.mood = (m) => (kind === 'you' ? g.mood(m) : kind === 'robot' ? setRobot(g, m) : null); return art;
}
