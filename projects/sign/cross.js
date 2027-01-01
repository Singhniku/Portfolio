/* What happened to a sentence, as a picture: the words as said, the signs in their own order, a line from each
   word to its sign. Words travel along the lines when a new sentence arrives. */
import { h, s, swap, icon, bindTip, STILL } from '../kit/dom.js';

export const poster = (file) => new URL(`posters/${file.split('/').pop().replace('.mp4', '.webp')}`, import.meta.url).href;
export class Cross {
  constructor(root, { signs, pick }) {
    this.signs = signs; this.pick = pick;
    this.words = h('ol', { class: 'cross-words', 'aria-label': 'The words, in English order' }); this.tiles = h('ol', { class: 'cross-tiles', 'aria-label': 'The signs, in sign order. Press one to jump to it.' });
    this.svg = s('svg', { class: 'cross-lines', 'aria-hidden': 'true' }); this.inner = h('div', { class: 'cross-in' }, this.svg, this.words, this.tiles); this.box = h('div', { class: 'cross', tabindex: '-1' }, this.inner); root.append(this.box);
    new ResizeObserver(() => this.lines()).observe(this.inner);
  }
  set(plan, move = true) {
    this.plan = plan; this.turn = (this.turn || 0) + 1; for (const c of this.inner.querySelectorAll('.cross-fly')) c.remove();
    swap(this.words, plan.words.map((w) => { const li = h('li', { class: w.out ? 'out' : '' }, w.t); if (w.out) { li.tabIndex = 0; bindTip(li, 'This word is left out'); } return li; }));
    swap(this.tiles, plan.units.map((u, i) => { const b = h('button', { type: 'button', class: `tile ${u.added ? 'added' : ''} ${u.kind}`, onclick: () => this.pick(i) }, u.kind === 'sign' ? h('img', { src: poster(this.signs[u.key].file), alt: '', width: 240, height: 180 }) : h('span', { class: 'tile-hand' }, icon('hand')), h('b', null, u.label)); if (u.added) bindTip(b, u.added); else if (u.hand) bindTip(b, u.hand === 'point' ? 'Point to the side, where that person or thing would be' : 'Turn an open hand to the person it belongs to'); else if (u.kind === 'spell') bindTip(b, 'Spelled letter by letter'); return h('li', null, b); }));
    this.now(-1); requestAnimationFrame(() => { this.lines(); if (move && !STILL) this.travel(); });
  }
  now(i) { if (i === this.cur && i >= 0) return; this.cur = i; [...this.tiles.children].forEach((li, k) => { const b = li.firstChild; if (k === i) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); }); }
  ends(u, w) { const o = this.inner.getBoundingClientRect(); const p = this.words.children[w].getBoundingClientRect(); const q = this.tiles.children[u].getBoundingClientRect(); return [p.right - o.left, p.top + p.height / 2 - o.top, q.left - o.left, q.top + q.height / 2 - o.top]; }
  lines() {
    if (!this.plan) return; swap(this.svg); this.svg.setAttribute('width', this.inner.offsetWidth); this.svg.setAttribute('height', this.inner.offsetHeight);
    this.plan.units.forEach((u, i) => u.src.forEach((w) => { const [x1, y1, x2, y2] = this.ends(i, w); const m = (x1 + x2) / 2; this.svg.append(s('path', { d: `M${x1} ${y1}C${m} ${y1} ${m} ${y2} ${x2} ${y2}`, class: u.moved ? 'far' : '', pathLength: 1 })); }));
  }
  travel() {
    const turn = this.turn; const all = this.plan.units; let p = 0; const paths = [...this.svg.children]; this.inner.classList.add('travelling');
    all.forEach((u, i) => {
      const li = this.tiles.children[i]; li.classList.add('hid'); const wires = u.src.map(() => paths[p++]); const wait = 250 + Math.min(110, 1300 / all.length) * i; for (const w of wires) w.classList.add('hid');
      setTimeout(() => { if (turn !== this.turn) return; if (!u.src.length) { li.classList.remove('hid'); return; }
        for (const w of wires) { w.classList.remove('hid'); w.classList.add('draw'); }
        const from = this.words.children[u.src[0]]; const [x1, y1, x2, y2] = this.ends(i, u.src[0]); const fly = h('span', { class: 'cross-fly', 'aria-hidden': 'true' }, from.textContent); this.inner.append(fly);
        const a = fly.animate([{ transform: `translate(${x1}px, ${y1}px) translate(-100%, -50%)` }, { transform: `translate(${x2}px, ${y2}px) translate(0, -50%)`, opacity: 1, offset: 0.85 }, { transform: `translate(${x2 + 20}px, ${y2}px) translate(0, -50%)`, opacity: 0 }], { duration: 620, easing: 'cubic-bezier(.5,0,.3,1)' });
        a.onfinish = () => { fly.remove(); li.classList.remove('hid'); }; }, wait);
    });
    setTimeout(() => { if (turn === this.turn) { this.inner.classList.remove('travelling'); for (const li of this.tiles.children) li.classList.remove('hid'); } }, 2600);
  }
}
