export function mountDemoClock(stage, button, motion, initial, draw) {
  let seconds = initial?.seconds ?? 0;
  let paused = initial?.paused ?? motion.matches;
  let visible = true, frame = 0, prior = 0, next = 0;
  const step = 1000 / 60;
  function tick(now) {
    frame = requestAnimationFrame(tick);
    if (!prior) { prior = now; next = now + step; return; }
    if (now + 1 < next) return;
    // Keep the display cadence on high refresh screens. Cap long stalls so the
    // athlete and the ball cannot skip an entire gesture on a busy device.
    next = Math.max(next + step, now + 1);
    seconds += Math.min(.08, (now - prior) / 1000);
    prior = now;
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
