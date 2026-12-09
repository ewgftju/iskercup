import { BASE_PITCH, MIN_PITCH, MAX_PITCH, shortestTurn } from './hall-camera.js';

const limit = (n, min, max) => Math.max(min, Math.min(max, n));
export function mountOrbit(drawing, group, initial, changed) {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let yaw = initial.yaw,
    pitch = initial.pitch;
  let target = yaw,
    elevation = pitch,
    frame = 0,
    last = 0,
    velocity = 0,
    drag = null,
    suppress = false;
  const reset = group.querySelector('[data-turn="0"]');
  const overhead = group.querySelector('[data-tilt]');
  function describe() {
    reset.setAttribute(
      'aria-disabled',
      String(Math.abs(shortestTurn(yaw, 0)) < 0.2 && Math.abs(pitch - BASE_PITCH) < 0.2)
    );
    overhead.setAttribute('aria-pressed', String(pitch >= 53));
  }
  function animate(time) {
    frame = 0;
    const dt = last ? Math.min(40, time - last) : 16;
    last = time;
    if (!drag && Math.abs(velocity) > 0.013 && !motion.matches) {
      target += velocity * dt;
      velocity *= Math.exp(-dt / 116);
    } else velocity = 0;
    const rate = motion.matches || drag?.active ? 1 : 1 - Math.exp(-dt / 74);
    yaw += (target - yaw) * rate;
    pitch += (elevation - pitch) * rate;
    if (Math.abs(target - yaw) < 0.09) yaw = target;
    if (Math.abs(elevation - pitch) < 0.09) pitch = elevation;
    changed(yaw, pitch);
    describe();
    if (yaw !== target || pitch !== elevation || velocity) frame = requestAnimationFrame(animate);
    else last = 0;
  }
  function paint() {
    if (!frame) frame = requestAnimationFrame(animate);
  }
  function step(n) {
    velocity = 0;
    target += n;
    paint();
  }
  function resetView() {
    velocity = 0;
    target = yaw + shortestTurn(yaw, 0);
    elevation = BASE_PITCH;
    paint();
  }
  function tilt(by) {
    velocity = 0;
    elevation = limit(elevation + by, MIN_PITCH, MAX_PITCH);
    paint();
  }
  function toolbar(e) {
    const button = e.target.closest('button');
    if (!button) return;
    if (button.hasAttribute('data-tilt'))
      tilt(elevation < 53 ? 61 - elevation : BASE_PITCH - elevation);
    else if (button.dataset.turn === '0') resetView();
    else if (button.dataset.turn) step(Number(button.dataset.turn) * 36);
  }
  function down(e) {
    if (!e.isPrimary || e.button !== 0) return;
    cancelAnimationFrame(frame);
    frame = 0;
    last = 0;
    velocity = 0;
    target = yaw;
    elevation = pitch;
    suppress = false;
    drag = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      base: yaw,
      pitch,
      prevX: e.clientX,
      time: e.timeStamp,
      speed: 0,
      active: false,
    };
  }
  function move(e) {
    if (!drag || drag.id !== e.pointerId) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    if (!drag.active) {
      if (e.pointerType === 'touch' && Math.abs(dy) > 7 && Math.abs(dy) > Math.abs(dx) * 1.15) {
        drag = null;
        return;
      }
      if (Math.hypot(dx, dy) < 5) return;
      drawing.setPointerCapture(e.pointerId);
      drag.active = true;
      drawing.classList.add('turning');
    }
    const turn = 335 / Math.max(240, drawing.clientWidth);
    target = drag.base + dx * turn;
    elevation = limit(
      drag.pitch - (dy * 77) / Math.max(150, drawing.clientHeight),
      MIN_PITCH,
      MAX_PITCH
    );
    const dt = limit(e.timeStamp - drag.time, 4, 70);
    drag.speed =
      0.4 * drag.speed + 0.6 * limit(((e.clientX - drag.prevX) * turn) / dt, -0.62, 0.62);
    drag.time = e.timeStamp;
    drag.prevX = e.clientX;
    paint();
  }
  function end(e) {
    if (
      !drag ||
      e.pointerId !== drag.id ||
      (e.type === 'lostpointercapture' && e.target !== drawing)
    )
      return;
    if (drag.active) {
      suppress = true;
      drawing.classList.remove('turning');
      velocity =
        e.type === 'pointerup' && e.timeStamp - drag.time < 72 && !motion.matches ? drag.speed : 0;
      paint();
    }
    drag = null;
  }
  function blockDragClick(e) {
    if (!suppress || e.detail === 0) return;
    suppress = false;
    e.preventDefault();
    e.stopImmediatePropagation();
  }
  function keys(e) {
    if (e.target !== drawing) return;
    if (e.key === 'ArrowLeft') step(-18);
    else if (e.key === 'ArrowRight') step(18);
    else if (e.key === 'ArrowUp') tilt(8);
    else if (e.key === 'ArrowDown') tilt(-8);
    else if (e.key === 'Home') resetView();
    else return;
    e.preventDefault();
  }
  group.addEventListener('click', toolbar);
  drawing.addEventListener('pointerdown', down);
  drawing.addEventListener('pointermove', move);
  drawing.addEventListener('pointerup', end);
  drawing.addEventListener('pointercancel', end);
  drawing.addEventListener('lostpointercapture', end);
  drawing.addEventListener('click', blockDragClick, true);
  drawing.addEventListener('keydown', keys);
  describe();
  return () => {
    cancelAnimationFrame(frame);
    group.removeEventListener('click', toolbar);
    drawing.removeEventListener('pointerdown', down);
    drawing.removeEventListener('pointermove', move);
    drawing.removeEventListener('pointerup', end);
    drawing.removeEventListener('pointercancel', end);
    drawing.removeEventListener('lostpointercapture', end);
    drawing.removeEventListener('click', blockDragClick, true);
    drawing.removeEventListener('keydown', keys);
  };
}
