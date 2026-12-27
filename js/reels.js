/* The road reels.

   Each balloon over the Vagabond spot is an ordinary link to one of Nikita's
   reels, so it works without any of this. With it, pressing a balloon pops it
   and the reel itself comes down hanging from a bigger one, playing in
   Instagram's own player. Nothing is asked of Instagram until then, and closing
   the reel takes the player away again, sound and all.

   To add a reel: copy a balloon in index.html, change its link and place, and
   draw it a stamp. */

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

  function open(balloon) {
    from = balloon;
    leaving = false;
    onPop(balloon);
    balloon.classList.add('is-popped');
    place.textContent = balloon.dataset.place;
    out.href = balloon.href;
    rig.style.setProperty('--c1', balloon.style.getPropertyValue('--c1'));
    rig.style.setProperty('--c2', balloon.style.getPropertyValue('--c2'));
    player = document.createElement('iframe');
    Object.assign(player, { src: `${PLAYER}/reel/${balloon.dataset.reel}/embed/`, title: `Reel: ${balloon.dataset.place}`, allowFullscreen: true });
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
    from?.classList.remove('is-popped');            // a fresh one floats back up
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

  for (const b of document.querySelectorAll('.balloon[data-reel]')) {
    b.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || typeof box.showModal !== 'function') return;     // they want a tab of their own
      e.preventDefault();
      open(b);
    });
  }
  box.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
  box.addEventListener('click', (e) => { if (e.target === box || e.target === rig || e.target.closest('.reel__x')) close(); });

  // The player says how tall it is once it has drawn itself.
  window.addEventListener('message', (e) => {
    if (e.origin !== PLAYER || !player || e.source !== player.contentWindow) return;
    let msg = e.data;
    try { if (typeof msg === 'string') msg = JSON.parse(msg); } catch { return; }
    const h = Number(msg?.type === 'MEASURE' && msg.details?.height);
    if (h > 200 && h < 1200) film.style.height = `${Math.ceil(h)}px`;
  });
}
