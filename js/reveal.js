/* Everything on the page that keeps its words to itself until asked.

   Two kinds:
     tips        one shared note for small things (icons, skills), text only;
     disclosures a panel that belongs to one thing and may hold links.

   Hover is never the only way in. A mouse hovers, a finger taps, a keyboard
   focuses, and Escape puts any of them away again. */

const $ = (sel, root = document) => root.querySelector(sel);

/* ---------------- tips ---------------- */

export function createTips(el) {
  let owner = null;
  let getText = () => '';
  let leaving = 0;

  function place() {
    if (!owner) return;
    const r = owner.getBoundingClientRect();
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    const x = Math.max(10, Math.min(window.innerWidth - w - 10, r.left + r.width / 2 - w / 2));
    const above = r.top - h - 12;
    const y = above > 8 ? above : Math.min(window.innerHeight - h - 8, r.bottom + 12);
    el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
  }
  function show(target, text) {
    clearTimeout(leaving);
    if (!text) return;
    owner = target;
    el.textContent = text;
    el.hidden = false;
    place();
  }
  function hide() { clearTimeout(leaving); owner = null; el.hidden = true; }
  const leave = () => { clearTimeout(leaving); leaving = setTimeout(hide, 110); };

  const from = (e) => (e.target instanceof Element ? e.target.closest('[data-tip], .ball') : null);
  document.addEventListener('pointerover', (e) => {
    if (e.pointerType !== 'mouse') return;
    if (e.target === el) { clearTimeout(leaving); return; }     // the note itself can be hovered
    const t = from(e);
    if (t && t !== owner) show(t, getText(t));
    else if (t) clearTimeout(leaving);
  });
  document.addEventListener('pointerout', (e) => {
    if (e.pointerType === 'mouse' && (from(e) || e.target === el)) leave();
  });
  document.addEventListener('focusin', (e) => {
    const t = from(e);
    if (t && t.matches(':focus-visible')) show(t, getText(t));
  });
  document.addEventListener('focusout', (e) => { if (from(e)) leave(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') hide(); });
  window.addEventListener('scroll', () => { if (owner && !owner.matches('.ball')) hide(); }, { passive: true });

  return {
    show, hide, place,
    owner: () => owner,
    text(fn) { getText = fn; },
  };
}

/* ---------------- disclosures ---------------- */

export function createDisclosures(onOpen = () => {}, onClose = () => {}) {
  const all = [...document.querySelectorAll('.reveal')].map((root) => {
    const btn = $('.reveal__btn', root);
    let openedAt = 0;
    let timer = 0;
    let quiet = false;                 // Escape means "not now" until they leave and come back

    const api = {
      root,
      open() {
        clearTimeout(timer);
        if (quiet || root.classList.contains('is-open')) return;
        for (const other of all) if (other !== api) other.close();
        root.classList.add('is-open');
        btn.setAttribute('aria-expanded', 'true');
        openedAt = performance.now();
        onOpen(root);
      },
      close() {
        clearTimeout(timer);
        if (!root.classList.contains('is-open')) return;
        root.classList.remove('is-open');
        btn.setAttribute('aria-expanded', 'false');
        onClose(root);
      },
      dismiss() { if (root.classList.contains('is-open')) { api.close(); quiet = true; } },
    };

    root.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { quiet = false; api.open(); } });
    root.addEventListener('pointerleave', (e) => {
      if (e.pointerType !== 'mouse') return;
      quiet = false;
      if (!root.contains(document.activeElement) || !document.activeElement.matches(':focus-visible')) timer = setTimeout(api.close, 160);
    });
    root.addEventListener('focusin', () => api.open());
    root.addEventListener('focusout', (e) => {
      if (!root.contains(e.relatedTarget)) { quiet = false; timer = setTimeout(api.close, 60); }
    });
    // A tap focuses and then clicks, so a click straight after opening is the same tap.
    btn.addEventListener('click', () => {
      if (!root.classList.contains('is-open')) { quiet = false; api.open(); } else if (performance.now() - openedAt > 400) api.close();
    });
    return api;
  });

  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') all.forEach((d) => d.dismiss()); });
  document.addEventListener('pointerdown', (e) => {
    for (const d of all) if (!d.root.contains(e.target)) d.close();
  });
  return all;
}
