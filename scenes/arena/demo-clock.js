export function mountDemoClock(stage, button, motion, initial, draw) {
  let seconds = initial?.seconds ?? 0;
  let paused = initial?.paused ?? motion.matches;
  let visible = true, frame = 0, prior = 0;
  function tick(now) {
    frame = requestAnimationFrame(tick);
    if (!prior) { prior = now; return; }
    const elapsed = now - prior;
    if (elapsed < 1000 / 30 - 1) return;
    prior = now;
    seconds += Math.min(.2, elapsed / 1000);
    draw(seconds);
  }
  function sync() {
    cancelAnimationFrame(frame);
    prior = 0;
    button.setAttribute('aria-pressed', String(!paused));
    button.title = paused ? button.dataset.resume : button.dataset.pause;
    if (!paused && visible && !document.hidden) frame = requestAnimationFrame(tick);
  }
  function toggle() { paused = !paused; sync(); }
  function preference() { paused = motion.matches; sync(); }
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  });
  observer.observe(stage);
  button.addEventListener('click', toggle);
  document.addEventListener('visibilitychange', sync);
  motion.addEventListener('change', preference);
  sync();
  return {
    snapshot: () => ({ seconds, paused }),
    dispose() {
      observer.disconnect();
      cancelAnimationFrame(frame);
      button.removeEventListener('click', toggle);
      document.removeEventListener('visibilitychange', sync);
      motion.removeEventListener('change', preference);
    },
  };
}
