/* Light, dark or your own.

   Loaded in the head, before anything is painted, so a page never flashes the
   wrong colours. It does three things: puts the visitor's choice on <html>,
   works out a readable palette from any colour they pick, and builds the button
   and its panel. The choice is kept in this browser and shared by every page
   under singhniku.github.io. On Auto, and until a choice is made, the device
   decides, and the page changes with it while it is open. */

(() => {
  const root = document.documentElement;
  const KEY = 'nikita-theme';
  const night = matchMedia('(prefers-color-scheme: dark)');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const START = { mode: 'auto', base: '', colour: '#a893d8', font: 'pen', size: 'm' };
  const COLOURS = [['Lavender', '#a893d8'], ['Sage', '#8fae86'], ['Sky', '#7fb0cf'], ['Honey', '#d9ab55'], ['Coral', '#e58f7d'], ['Berry', '#c46f96']];
  const FONTS = {
    pen: ['Pen', ''],
    story: ['Storybook', 'family=Caprasimo&family=Literata:opsz,wght@7..72,400..700'],
    hand: ['Marker', 'family=Shantell+Sans:wght@400..800'],
    clear: ['Easy to read', 'family=Lexend:wght@400..700&family=Atkinson+Hyperlegible+Next:wght@400..700'],
  };
  const SIZES = { s: '94%', m: '', l: '114%' };
  const THEME_COLOUR = { light: '#fbf5ec', dark: '#262a50' };

  let state = { ...START };
  try { state = { ...START, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* a private window: fine without */ }
  if (!FONTS[state.font]) state.font = 'pen';

  /* ---------------- a palette from one colour ---------------- */

  /* OKLCH keeps lightness honest across hues, so whatever is picked, the words stay readable. */
  const toHue = (hex) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
    const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
    return { c: Math.hypot(A, B), h: Math.atan2(B, A) };
  };
  const rgb = (L, C, h) => {
    for (let c = C; ; c *= 0.9) {                       // ease the colour in until the screen can show it
      const a = c * Math.cos(h), b = c * Math.sin(h);
      const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
      const v = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
      if (c < 0.004 || v.every((x) => x > -0.001 && x < 1.001)) return v.map((x) => { const y = Math.max(0, Math.min(1, x)); return Math.round(255 * (y <= 0.0031308 ? 12.92 * y : 1.055 * y ** (1 / 2.4) - 0.055)); });
    }
  };
  const hex = (...a) => `#${rgb(...a).map((v) => v.toString(16).padStart(2, '0')).join('')}`;
  function palette(colour, dark) {
    const { c, h } = toHue(colour);
    const k = Math.min(1, c / 0.09);                    // a grey pick gives a grey theme
    const lean = dark ? 14 : 0;                          // deep blues drift towards green, so lean them back
    const at = (L, C, turn = 0) => hex(L, C * k, h + ((turn + (L < 0.7 ? lean : 0)) * Math.PI) / 180);
    const puffs = [0, 62, 128, 28, 205].map((t, i) => at(dark ? 0.83 : 0.84, 0.072, t + (i === 3 ? 8 : 0)));
    const t = dark ? {
      ink: at(0.945, 0.018), 'ink-2': at(0.8, 0.035), card: at(0.335, 0.05), mist: at(0.385, 0.055), baby: at(0.275, 0.05), candy: at(0.47, 0.075),
      rose: at(0.83, 0.085), 'on-rose': at(0.27, 0.05), edge: at(0.47, 0.06), 'puff-a': at(0.74, 0.055), 'puff-b': at(0.52, 0.065), cloud: at(0.63, 0.07), shade: rgb(0.13, 0.03, h).join(' '), glow: rgb(0.24, 0.05 * k, h).join(' '), tint: at(0.5, 0.11),
    } : {
      ink: at(0.375, 0.045), 'ink-2': at(0.545, 0.045), card: '#ffffff', mist: at(0.965, 0.016), baby: at(0.962, 0.02), candy: at(0.875, 0.06),
      rose: at(0.51, 0.115), 'on-rose': '#ffffff', edge: at(0.895, 0.03), 'puff-a': '#ffffff', 'puff-b': at(0.945, 0.03), cloud: at(0.985, 0.008), shade: rgb(0.47, 0.06 * k, h).join(' '), glow: '255 255 255', tint: at(0.8, 0.1),
    };
    puffs.forEach((p, i) => { t[`p${i}`] = p; });
    return t;
  }

  /* ---------------- putting it on ---------------- */

  const asked = new Set();
  function letters(query, id = query) {
    if (!query || asked.has(id)) return;
    asked.add(id);
    const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: `https://fonts.googleapis.com/css2?${query}&display=swap` });
    document.head.append(link);
  }
  let worn = [];
  let barColour = '';
  /* the browser's own frame around the page */
  const paintBar = () => { for (const m of document.querySelectorAll('meta[name="theme-color"]')) m.content = barColour; };
  let sky = '#ffffff';
  const isDark = () => (state.mode === 'dark' || (state.mode === 'custom' && state.base === 'dark') || (state.mode === 'auto' && night.matches));
  function wear() {
    const dark = isDark();
    const own = state.mode === 'custom';
    root.dataset.theme = dark ? 'dark' : 'light';
    root.toggleAttribute('data-own', own);
    for (const name of worn) root.style.removeProperty(name);
    worn = [];
    let bar = THEME_COLOUR[root.dataset.theme];
    let cloud = dark ? '#8a84bd' : '#ffffff';
    if (own) {
      const p = palette(state.colour, dark);
      for (const [name, value] of Object.entries(p)) { root.style.setProperty(`--${name}`, value); worn.push(`--${name}`); }
      bar = p.baby; cloud = p.cloud;
    }
    sky = cloud;
    const font = own ? state.font : 'pen';
    root.dataset.font = font;
    letters(FONTS[font][1]);
    root.style.fontSize = own ? SIZES[state.size] || '' : '';
    barColour = bar;
    paintBar();
    dispatchEvent(new CustomEvent('themechange', { detail: { dark, cloud } }));
  }
  wear();
  /* The device can change its mind at sunset, or while this tab is out of sight. */
  const follow = () => { if (state.mode === 'auto' && (root.dataset.theme === 'dark') !== night.matches) { wear(); show(); } };
  night.addEventListener('change', follow);
  document.addEventListener('visibilitychange', follow);
  addEventListener('pageshow', follow);
  addEventListener('storage', (e) => {                  // another tab changed its mind
    if (e.key !== KEY) return;
    try { state = { ...START, ...JSON.parse(e.newValue || '{}') }; } catch { return; }
    if (!FONTS[state.font]) state.font = 'pen';
    wear(); show();
  });

  /* New colours open out from the button in a circle, where the browser knows how. */
  function change(next, { quiet = false } = {}) {
    const wasDark = isDark();
    const before = state.mode;
    state = { ...state, ...next };
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* it lasts as long as the page, then */ }
    const big = isDark() !== wasDark || state.mode !== before;
    const still = calm.matches || root.classList.contains('still');
    if (quiet || !big || still || !document.startViewTransition || !btn) { wear(); show(); return; }
    const r = btn.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    root.classList.add('is-turning');
    const turn = document.startViewTransition(() => { wear(); show(); });
    turn.ready.then(() => {
      const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      root.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] }, { duration: 620, easing: 'cubic-bezier(.4, 0, .2, 1)', pseudoElement: '::view-transition-new(root)' });
    }).catch(() => {});
    turn.finished.finally(() => root.classList.remove('is-turning'));
  }

  /* ---------------- the button and its panel ---------------- */

  const ICON = {
    light: '<circle cx="12" cy="12" r="4.4"/><path d="M12 2.6v2M12 19.4v2M2.6 12h2M19.4 12h2M5.4 5.4l1.4 1.4M17.2 17.2l1.4 1.4M18.6 5.4l-1.4 1.4M6.8 17.2l-1.4 1.4"/>',
    dark: '<path d="M20 14.2A8.4 8.4 0 0 1 9.8 4a8.4 8.4 0 1 0 10.2 10.2z"/>',
    custom: '<path d="M12 3a9 9 0 1 0 0 18c1.5 0 2.1-1 1.7-2.2-.5-1.6.4-2.8 2-2.8H18a3 3 0 0 0 3-3C21 6.8 17 3 12 3z"/><circle cx="7.6" cy="11" r="1"/><circle cx="11" cy="7.3" r="1"/><circle cx="15.6" cy="8.4" r="1"/>',
  };
  let btn = null;
  let panel = null;
  const radio = (group, value, inner, label = '') => `<label class="th__o th__o--${group}"><input type="radio" name="th-${group}" value="${value}"${label ? ` aria-label="${label}"` : ''}>${inner}</label>`;

  function show() {
    if (!btn) return;
    const { mode } = state;
    const look = isDark() ? 'dark' : 'light';
    /* a switch with a sun side and a moon side; your own colours put a palette on whichever side is up */
    btn.innerHTML = ['light', 'dark'].map((side) => `<span class="th__side${side === look ? ' is-on' : ''}"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICON[side === look && mode === 'custom' ? 'custom' : side]}</svg></span>`).join('');
    btn.setAttribute('aria-label', `${mode === 'auto' ? `Following your device, ${look} now` : `Theme: ${mode}`}. Choose light, dark or your own`);
    panel.querySelector('.th__hint').textContent = mode === 'auto' ? `Following your device, which is on ${look}` : '';
    const set = (group, value) => { for (const i of panel.querySelectorAll(`[name="th-${group}"]`)) i.checked = i.value === value; };
    set('mode', mode); set('base', isDark() ? 'dark' : 'light'); set('colour', state.colour); set('font', state.font); set('size', state.size);
    panel.querySelector('.th__own').hidden = mode !== 'custom';
    const any = panel.querySelector('.th__any');
    any.style.setProperty('--c', state.colour);
    any.classList.toggle('is-on', !COLOURS.some(([, c]) => c === state.colour));
    any.firstElementChild.value = state.colour;
  }
  function open(on) {
    if (on === !panel.hidden) return;
    panel.hidden = !on;
    btn.setAttribute('aria-expanded', String(on));
    if (on) {
      letters('family=Caprasimo&family=Shantell+Sans:wght@700&family=Lexend:wght@600&text=Aa', 'samples');
      place();
      panel.querySelector('[name="th-mode"]:checked')?.focus({ preventScroll: true });
    }
  }
  /* Under the button if there is room; phones held upright get a sheet at the bottom (css/theme.css). */
  function place() {
    const r = btn.getBoundingClientRect();
    panel.style.setProperty('--top', `${Math.round(r.bottom + 10)}px`);
    panel.style.setProperty('--right', `${Math.round(Math.max(10, innerWidth - r.right))}px`);
  }

  document.addEventListener('DOMContentLoaded', () => {
    paintBar();
    const host = document.querySelector('[data-theme-spot], header.top .icons, .top__links');
    btn = Object.assign(document.createElement('button'), { type: 'button', className: 'th__btn' });
    btn.setAttribute('aria-haspopup', 'dialog');
    btn.setAttribute('aria-expanded', 'false');
    btn.dataset.tip = 'Light or dark';
    if (host?.tagName === 'UL') { const li = document.createElement('li'); li.append(btn); host.prepend(li); } else if (host) host.append(btn); else { btn.classList.add('th__btn--loose'); document.body.append(btn); }

    panel = document.createElement('div');
    panel.className = 'th';
    panel.hidden = true;
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'How this page looks');
    panel.innerHTML = `
      <fieldset class="th__modes"><legend class="th__sr">Theme</legend>
        ${radio('mode', 'auto', '<i class="th__pic th__pic--auto"></i><b>Auto</b>')}${radio('mode', 'light', '<i class="th__pic th__pic--light"></i><b>Light</b>')}${radio('mode', 'dark', '<i class="th__pic th__pic--dark"></i><b>Dark</b>')}${radio('mode', 'custom', '<i class="th__pic th__pic--custom"></i><b>Custom</b>')}
      </fieldset>
      <p class="th__hint" role="status"></p>
      <div class="th__own" hidden>
        <fieldset><legend>Sky</legend><div class="th__row th__pills">${radio('base', 'light', '<b>Day</b>')}${radio('base', 'dark', '<b>Night</b>')}</div></fieldset>
        <fieldset><legend>Colour</legend><div class="th__row">${COLOURS.map(([n, c]) => radio('colour', c, `<i class="th__dot" style="--c:${c}"></i>`, n)).join('')}<label class="th__o th__any" title="Any colour"><input type="color" aria-label="Pick any colour"><i class="th__dot"></i></label></div></fieldset>
        <fieldset><legend>Letters</legend><div class="th__fonts">${Object.entries(FONTS).map(([k, [n]]) => radio('font', k, `<i class="th__aa th__aa--${k}">Aa</i><b>${n}</b>`)).join('')}</div></fieldset>
        <fieldset><legend>Text size</legend><div class="th__row th__pills">${radio('size', 's', '<b style="font-size:.85em">A</b>', 'Small')}${radio('size', 'm', '<b>A</b>', 'Normal')}${radio('size', 'l', '<b style="font-size:1.3em">A</b>', 'Large')}</div></fieldset>
      </div>`;
    document.body.append(panel);
    show();

    btn.addEventListener('click', () => open(panel.hidden));
    panel.addEventListener('change', (e) => {
      const { name, value } = e.target;
      if (name === 'th-mode') change(value === 'custom' ? { mode: 'custom', base: isDark() ? 'dark' : 'light' } : { mode: value });
      else if (name) change({ [name.slice(3)]: value });
    });
    panel.querySelector('.th__any input').addEventListener('input', (e) => change({ colour: e.target.value }, { quiet: true }));
    document.addEventListener('pointerdown', (e) => { if (!panel.hidden && !panel.contains(e.target) && !btn.contains(e.target)) open(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden) { open(false); btn.focus(); } });
    addEventListener('resize', () => { if (!panel.hidden) place(); });
  });

  window.nikitaTheme = { isDark, cloud: () => sky, get: () => ({ ...state }), set: change };
})();
