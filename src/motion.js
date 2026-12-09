// Keep the document's native scrolling. Only the scenery follows scroll progress.
export function pageMotion(main, page) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const tiles = [...main.querySelectorAll('.league-tile')];
  const cards = [
    ...main.querySelectorAll(
      '.league-tile,.partners .partner-row a,.teams-grid .team-card,.locker-choice,.match-day,.media-item'
    ),
  ];
  const lower = main.querySelector('.home-below'),
    seam = main.querySelector('[data-seam]'),
    ball = main.querySelector('[data-trace-ball]');
  const length = seam?.getTotalLength() || 0;
  const seen = new WeakSet(),
    animations = new Set();
  const limit = (n, a, b) => Math.max(a, Math.min(b, n));
  let observer = null,
    frame = 0;
  function scrollDraw() {
    frame = 0;
    if (reduced.matches || !lower) return;
    const rect = lower.getBoundingClientRect(),
      vh = window.innerHeight;
    const y = limit(window.scrollY, 0, 900);
    main.style.setProperty('--orb-rise', `${y * 0.15}px`);
    main.style.setProperty('--orb-turn', `${y * 0.028 - 13}deg`);
    const progress = limit((vh - rect.top) / (vh * 0.88 + rect.height * 0.62), 0, 1);
    main.style.setProperty('--line-shift', `${(progress - 0.45) * 42}px`);
    if (ball && length) {
      const p = seam.getPointAtLength(length * progress);
      ball.setAttribute('transform', `translate(${p.x} ${p.y}) rotate(${progress * 310})`);
    }
    if (rect.top > vh + 45 || rect.bottom < 0) return;
    for (const tile of tiles) {
      const r = tile.getBoundingClientRect(),
        p = limit((vh / 2 - r.top - r.height / 2) / vh, -1, 1);
      tile.style.setProperty('--art-shift', `${p * 18}px`);
    }
  }
  function scroll() {
    if (!frame) frame = requestAnimationFrame(scrollDraw);
  }
  function reveal(entries) {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting || seen.has(target)) continue;
      seen.add(target);
      observer?.unobserve(target);
      const siblings = [...target.parentElement.children],
        i = Math.max(0, siblings.indexOf(target));
      const large = target.classList.contains('league-tile');
      const animation = target.animate(
        [
          {
            opacity: 0.18,
            transform: `translate3d(0,${large ? 34 : 18}px,0) scale(${large ? 0.977 : 0.99})`,
          },
          { opacity: 1, transform: 'translate3d(0,0,0) scale(1)' },
        ],
        {
          duration: large ? 660 : 440,
          delay: Math.min(i, 3) * 56,
          easing: 'cubic-bezier(.18,.74,.23,1)',
          fill: 'backwards',
        }
      );
      animations.add(animation);
      animation.onfinish = animation.oncancel = () => animations.delete(animation);
    }
  }
  function focus(e) {
    const el = e.target.closest(
      '.league-tile,.team-card,.locker-choice,.match-day,.media-item,.partner-row a'
    );
    if (!el) return;
    for (const a of el.getAnimations?.() || []) if (animations.has(a)) a.finish();
    seen.add(el);
    observer?.unobserve(el);
  }
  function stop() {
    observer?.disconnect();
    observer = null;
    cancelAnimationFrame(frame);
    frame = 0;
    window.removeEventListener('scroll', scroll);
    window.removeEventListener('resize', scroll);
    for (const a of animations) a.cancel();
    animations.clear();
  }
  function configure() {
    stop();
    if (reduced.matches) {
      for (const prop of ['--orb-rise', '--orb-turn', '--line-shift'])
        main.style.removeProperty(prop);
      for (const tile of tiles) tile.style.removeProperty('--art-shift');
      if (ball) ball.setAttribute('transform', 'translate(356 116)');
      return;
    }
    if ('IntersectionObserver' in window && typeof Element.prototype.animate === 'function') {
      observer = new IntersectionObserver(reveal, { threshold: 0.06 });
      for (const el of cards) if (!seen.has(el)) observer.observe(el);
    }
    if (page === 'home') {
      window.addEventListener('scroll', scroll, { passive: true });
      window.addEventListener('resize', scroll);
      scroll();
    }
  }
  configure();
  reduced.addEventListener('change', configure);
  main.addEventListener('focusin', focus);
  return () => {
    stop();
    reduced.removeEventListener('change', configure);
    main.removeEventListener('focusin', focus);
  };
}
