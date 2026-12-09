// Reveal content as it enters the viewport, keeping focused links immediately visible.
export function pageMotion(main) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const cards = [
    ...main.querySelectorAll(
      '.league-tile,.partners .partner-row a,.teams-grid .team-card,.locker-choice,.match-day,.media-item'
    ),
  ];
  const seen = new WeakSet(),
    animations = new Set();
  let observer = null;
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
    for (const a of animations) a.cancel();
    animations.clear();
  }
  function configure() {
    stop();
    if (reduced.matches) return;
    if ('IntersectionObserver' in window && typeof Element.prototype.animate === 'function') {
      observer = new IntersectionObserver(reveal, { threshold: 0.06 });
      for (const el of cards) if (!seen.has(el)) observer.observe(el);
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
