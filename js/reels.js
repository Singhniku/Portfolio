/* The Vagabond's reels.

   Each window is an ordinary link to one of Nikita's reels, so it works without
   any of this. With it, pressing a window that carries data-reel lets the reel
   itself down on a balloon, playing in Instagram's own player. Nothing is asked
   of Instagram until then, and closing the reel takes the player away again,
   sound and all. Reels set to a licensed song only play on Instagram, so their
   windows leave data-reel out and simply open there.

   To add a reel: copy a window in index.html, change its link, name and picture
   (assets/reels, 520 by 650). Give it data-reel only if
   instagram.com/reel/<id>/embed/ plays when you are signed out. */

const PLAYER = 'https://www.instagram.com';

export function createReels({ gsap, still, onPop = () => {}, onOpen = () => {}, onClose = () => {} }) {
  const box = document.getElementById('reel');
  const rig = box.querySelector('.reel__rig');
  const film = box.querySelector('.reel__film');
  const place = box.querySelector('.reel__place');
  const out = box.querySelector('.reel__out');
  let from = null;
  let player = null;
  let leaving = false;

  function open(view) {
    from = view;
    leaving = false;
    onPop(view);
    view.classList.add('is-popped');
    place.textContent = view.dataset.place;
    out.href = view.href;
    rig.style.setProperty('--c1', view.style.getPropertyValue('--c1'));
    rig.style.setProperty('--c2', view.style.getPropertyValue('--c2'));
    player = document.createElement('iframe');
    Object.assign(player, { src: `${PLAYER}/reel/${view.dataset.reel}/embed/`, title: `Reel: ${view.dataset.place}`, allowFullscreen: true });
    player.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture';
    film.append(player);
    box.showModal();
    box.scrollTop = 0;
    onOpen();
    if (still) return;
    gsap.killTweensOf(rig);
    gsap.fromTo(rig, { y: -innerHeight, rotate: -7 }, { y: 0, duration: 0.95, ease: 'back.out(1.15)' });
    gsap.to(rig, { rotate: 0, duration: 2.6, ease: 'elastic.out(1, 0.3)' });
  }

  function gone() {
    if (box.open) box.close();
    player?.remove();
    player = null;
    film.style.height = '';
    from?.classList.remove('is-popped');            // back in its frame
    leaving = false;
    onClose();
  }
  function close() {
    if (!box.open || leaving) return;
    leaving = true;
    if (still) { gone(); return; }
    gsap.killTweensOf(rig);
    gsap.to(rig, { y: -innerHeight * 1.1, rotate: 5, duration: 0.45, ease: 'power2.in', onComplete: gone });
  }

  for (const b of document.querySelectorAll('.view[data-reel]')) {
    b.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || typeof box.showModal !== 'function') return;     // they want a tab of their own
      e.preventDefault();
      open(b);
    });
  }
  box.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
  box.addEventListener('click', (e) => { if (e.target === box || e.target === rig || e.target.closest('.reel__x')) close(); });

  // Three windows at a time; the buttons bring the next three.
  const strip = document.getElementById('views-strip');
  const back = document.getElementById('views-back');
  const next = document.getElementById('views-next');
  const move = (dir) => strip.scrollBy({ left: dir * (strip.clientWidth - 28), behavior: still ? 'auto' : 'smooth' });
  function ends() {
    const end = strip.scrollWidth - strip.clientWidth;
    back.hidden = strip.scrollLeft < 8;
    next.hidden = strip.scrollLeft > end - 8;
  }
  back.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => move(1));
  strip.addEventListener('scroll', ends, { passive: true });
  new ResizeObserver(ends).observe(strip);

  // The player says how tall it is once it has drawn itself.
  window.addEventListener('message', (e) => {
    if (e.origin !== PLAYER || !player || e.source !== player.contentWindow) return;
    let msg = e.data;
    try { if (typeof msg === 'string') msg = JSON.parse(msg); } catch { return; }
    const h = Number(msg?.type === 'MEASURE' && msg.details?.height);
    if (h > 200 && h < 1200) film.style.height = `${Math.ceil(h)}px`;
  });
}
