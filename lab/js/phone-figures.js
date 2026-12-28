/* The guide's drawings, laid out again for a phone held upright.

   The wide originals shrink until their words cannot be read, so each has a tall
   twin with the same facts in the same colours. css/paper.css shows one or the
   other. Colours are the page's own, so the twins follow the theme. */

(() => {
  const t = (x, y, text, { s = 13, c = 'ink-soft', a = 'middle', d = false } = {}) => `<text x="${x}" y="${y}" text-anchor="${a}" font-size="${s}" style="fill:var(--${c})"${d ? ' class="d"' : ''}>${text}</text>`;
  const box = (x, y, w, h, c = 'rule-strong', wash = 'card') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" style="fill:var(--${wash});stroke:var(--${c})" stroke-width="1.3"/>`;
  const line = (d, c = 'ink-faint', extra = '') => `<path d="${d}" fill="none" style="stroke:var(--${c})" stroke-width="1.6" stroke-linecap="round" ${extra}/>`;
  const down = (x, y1, y2, c = 'ink-faint') => line(`M${x} ${y1}V${y2 - 2}M${x - 4.5} ${y2 - 7}L${x} ${y2 - 2}L${x + 4.500} ${y2 - 7}`, c);
  const dot = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" style="fill:var(--${c})"/>`;

  /* a small chart: 0 to 100 percent up the side */
  const Y = (v) => 40 + (1 - v) * 190;
  const grid = (steps, right) => steps.map((v) => `${line(`M46 ${Y(v)}H${right}`, 'rule')}${t(40, Y(v) + 4.5, `${v * 100}%`, { s: 12, c: 'ink-faint', a: 'end' })}`).join('');

  const interval = (y, name, verdict, lo, mid, hi, c) => `${t(10, y, name, { s: 14, c: 'ink', a: 'start', d: true })}${t(330, y, verdict, { s: 13, c, a: 'end' })}
    <g stroke-width="4">${line(`M${lo} ${y + 24}H${hi}M${lo} ${y + 14}v20M${hi} ${y + 14}v20`, c)}</g>${dot(mid, y + 24, 6, c)}`;
  const attempt = (i, n, ok, what) => `${box(4, 62 + i * 46, 332, 38, ok ? 'ok' : 'bad', ok ? 'ok-wash' : 'bad-wash')}${t(18, 86 + i * 46, `Attempt ${n}`, { s: 14, c: ok ? 'ok' : 'bad', a: 'start', d: true })}${t(322, 86 + i * 46, what, { a: 'end' })}`;
  const check = (i, c, name, a, b) => `${box(20, 6 + i * 104, 300, 78, c, `${c}-wash`)}${t(170, 32 + i * 104, name, { s: 15, c, d: true })}${t(170, 52 + i * 104, a)}${t(170, 70 + i * 104, b)}${i < 2 ? t(170, 101 + i * 104, '×', { s: 19, c: 'ink-faint', d: true }) : ''}`;

  /* in the order they appear on the page; the start of each original's label is the key */
  const TWINS = [
    ['A loop: the customer', 396, `${box(70, 6, 200, 58)}${t(170, 31, 'Customer', { s: 15, c: 'ink', d: true })}${t(170, 50, 'asks for something', { c: 'ink-faint' })}${down(170, 68, 98)}
      ${box(70, 100, 200, 78, 'human', 'human-wash')}${t(170, 128, 'The model', { s: 15, c: 'human', d: true })}${t(170, 147, 'picks one action')}${t(170, 164, 'at a time')}${down(170, 182, 212)}
      ${box(70, 214, 200, 78, 'ok', 'ok-wash')}${t(170, 242, 'A tool runs', { s: 15, c: 'ok', d: true })}${t(170, 261, 'get_account')}${t(170, 278, 'make_payment')}${down(170, 296, 326)}
      ${box(70, 328, 200, 60)}${t(170, 354, 'The data', { s: 15, c: 'ink', d: true })}${t(170, 373, 'really changes', { c: 'ink-faint' })}
      ${line('M274 253H306V139H278M285 132.500L278 139L285 145.500', 'ink-faint', 'stroke-dasharray="4 4"')}<g transform="rotate(90 322 196)">${t(322, 200, 'sees the result, decides again', { s: 12, c: 'ink-faint' })}</g>`],
    ['One task attempted five', 382, `${t(4, 20, 'One task: “Pay the outstanding bill in full”', { s: 14.5, c: 'ink', a: 'start', d: true })}${t(4, 42, 'Same request, same data, five separate attempts', { s: 12.5, a: 'start' })}
      ${attempt(0, 1, 1, 'bill paid')}${attempt(1, 2, 0, 'never paid it')}${attempt(2, 3, 1, 'bill paid')}${attempt(3, 4, 1, 'bill paid')}${attempt(4, 5, 0, 'paid twice')}
      ${line('M4 304H336', 'rule')}${t(4, 326, 'Pick one at random: <tspan class="d" style="fill:var(--ok)">60% accurate</tspan>.', { s: 14, c: 'ink', a: 'start' })}${t(4, 350, 'Leave it alone for five customers?', { s: 14, c: 'ink', a: 'start' })}${t(4, 370, 'The answer is <tspan class="d" style="fill:var(--bad)">no</tspan>.', { s: 14, c: 'ink', a: 'start' })}`],
    ['Three checks in series', 344, `${check(0, 'ok', '1 · The data', 'Does the database match', 'the goal state exactly?')}${check(1, 'human', '2 · The words', 'Did it tell the customer', 'what they had to know?')}${check(2, 'retry', '3 · The rules', 'Did it break any of the', 'eight written policies?')}
      ${t(170, 318, 'Multiply them. One zero anywhere', { s: 13.5, c: 'ink' })}${t(170, 337, 'and the run scores <tspan class="d" style="fill:var(--bad)">0</tspan>.', { s: 13.5, c: 'ink' })}`],
    ['pass hat k falling', 270, `${t(4, 18, 'share of tasks right every time', { s: 13.5, c: 'ink', a: 'start', d: true })}${grid([1, 0.75, 0.5, 0.25], 268)}
      ${[['ok', 0.9, 0.74, 0.62, 'careful'], ['retry', 0.83, 0.61, 0.47, 'stubborn'], ['bad', 0.63, 0.36, 0.26, 'hasty']].map(([c, a, b, e, n]) => `<g stroke-width="3">${line(`M52 ${Y(a)}L160 ${Y(b)}L268 ${Y(e)}`, c)}</g>${dot(52, Y(a), 4, c)}${dot(160, Y(b), 4, c)}${dot(268, Y(e), 4, c)}${t(276, Y(e) + 4.500, n, { c, a: 'start', d: true })}`).join('')}
      ${t(52, 256, 'k = 1', { s: 12.5, c: 'ink-faint' })}${t(160, 256, 'k = 3', { s: 12.5, c: 'ink-faint' })}${t(268, 256, 'k = 5', { s: 12.5, c: 'ink-faint' })}`],
    ['Two comparisons.', 186, `${line('M170 26V160', 'rule-strong', 'stroke-dasharray="4 4"')}${interval(16, 'A against B', 'not a result', 96, 186, 246, 'ink-faint')}${interval(98, 'A against C', 'a real difference', 210, 266, 326, 'ok')}${t(170, 180, 'no difference', { s: 12.5, c: 'ink-faint' })}`],
    ["A run's timeline", 356, `${t(100, 18, 'what the gate sees', { s: 13.5, c: 'ok', d: true })}${line('M100 38V186', 'rule-strong')}${[1, 2, 3].map((n) => `${dot(100, 46 + (n - 1) * 48, 10, 'ok')}${t(122, 50.5 + (n - 1) * 48, `step ${n}`, { a: 'start' })}`).join('')}
      ${line('M20 188H320', 'human', 'stroke-width="2.500"')}${t(320, 180, 'decision point', { s: 13.5, c: 'human', a: 'end', d: true })}${down(86, 190, 222, 'ok')}${down(254, 190, 222, 'human')}
      ${box(4, 224, 160, 74, 'ok', 'ok-wash')}${t(84, 250, 'looks fine', { s: 14, c: 'ok', d: true })}${t(84, 270, 'let it finish')}${t(84, 286, 'on its own')}
      ${box(174, 224, 162, 74, 'human', 'human-wash')}${t(255, 250, 'likely to fail', { s: 14, c: 'human', d: true })}${t(255, 270, 'stop, hand the')}${t(255, 286, 'case to a person')}
      ${[0, 1, 2, 3].map((n) => dot(54 + n * 20, 322, 6, 'rule-strong')).join('')}${t(84, 350, 'the steps still to come', { s: 12, c: 'ink-faint' })}`],
    ['A curve showing task', 300, `${t(4, 18, 'task success kept', { s: 13.5, c: 'ink', a: 'start', d: true })}${grid([1, 0.75, 0.5], 330)}
      <g stroke-width="3">${line(`M50 ${Y(0.46)}C110 ${Y(0.72)} 190 ${Y(0.92)} 330 ${Y(0.985)}`, 'human')}</g><circle cx="150" cy="${Y(0.81)}" r="8" fill="none" style="stroke:var(--ok)" stroke-width="3"/>
      ${t(150, 156, 'a sensible setting', { s: 14, c: 'ok', a: 'start', d: true })}${t(150, 175, 'most failures caught, for a', { s: 12.5, a: 'start' })}${t(150, 191, 'fraction of the attention', { s: 12.5, a: 'start' })}
      ${line('M46 236H330', 'rule-strong')}${t(50, 256, 'none', { s: 12.5, c: 'ink-faint' })}${t(190, 256, 'some', { s: 12.5, c: 'ink-faint' })}${t(330, 256, 'one per task', { s: 12.5, c: 'ink-faint', a: 'end' })}${t(190, 284, 'human attention spent', { c: 'ink-faint' })}`],
  ];

  for (const svg of document.querySelectorAll('.frame > svg[aria-label]')) {
    const label = svg.getAttribute('aria-label');
    const twin = TWINS.find(([start]) => label.startsWith(start));
    if (!twin) continue;
    svg.insertAdjacentHTML('beforebegin', `<svg class="phone-fig" viewBox="0 0 340 ${twin[1]}" role="img"></svg>`);
    svg.previousElementSibling.setAttribute('aria-label', label);
    svg.previousElementSibling.innerHTML = twin[2];
  }
})();
