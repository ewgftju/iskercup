import { catchTime, clamp, decisionTime, duration, phaseAt, phaseStarts } from './playbook/model.js';
import { labels } from './playbook/labels.js';
import { drawCourt } from './playbook/render.js';

const styles = `
.ic-pb{--pb-ink:#172634;--pb-soft:#52616a;--pb-rule:#bfc2b8;--pb-paper:#f5f1e6;--pb-active:#f48853;background:var(--pb-paper);color:var(--pb-ink);display:block;isolation:isolate;font-family:inherit;min-width:0;box-sizing:border-box}
.ic-pb *{box-sizing:border-box}.ic-pb button,.ic-pb input{font:inherit}.ic-pb button{cursor:pointer;font-weight:650;line-height:1.14}
.ic-pb button:focus-visible,.ic-pb input:focus-visible,.ic-pb canvas:focus-visible{outline:3px solid #1474b1;outline-offset:3px}
.ic-pb .ip-heading{display:flex;align-items:end;justify-content:space-between;flex-wrap:wrap;gap:14px 22px;padding:18px clamp(14px,3.1%,32px) 16px}
.ic-pb h3{margin:4px 0 0;line-height:1.05;font-size:clamp(1.28rem,3.1vw,1.9rem);font-weight:750;letter-spacing:-.045em;color:var(--pb-ink)}
.ic-pb .ip-kicker{margin:0;font-size:.78rem;color:var(--pb-soft);font-weight:700;letter-spacing:.075em;text-transform:uppercase}
.ic-pb .ip-cameras,.ic-pb .ip-options{display:flex;align-items:stretch;flex-wrap:wrap;gap:0}
.ic-pb .ip-cameras{border-bottom:1px solid var(--pb-rule);gap:9px}
.ic-pb .ip-cameras button{color:var(--pb-soft);background:transparent;border:0;border-bottom:2px solid transparent;border-radius:0;margin-bottom:-1px;padding:8px 3px;font-size:.87rem}
.ic-pb .ip-cameras button[aria-pressed="true"]{color:var(--pb-ink);border-bottom-color:var(--pb-ink)}
.ic-pb .ip-view{position:relative;overflow:hidden;background:#1a2a35;aspect-ratio:2.1;max-height:460px;min-height:245px}
.ic-pb .ip-canvas{display:block;touch-action:pan-y;width:100%;height:100%;cursor:grab}.ic-pb .ip-canvas:active{cursor:grabbing}.ic-pb .ip-canvas[data-orbit="false"]{cursor:default}
.ic-pb .ip-overlay{position:absolute;inset:auto 12px 11px;display:flex;align-items:end;justify-content:space-between;pointer-events:none;gap:9px}
.ic-pb .ip-key{display:flex;gap:11px;flex-wrap:wrap;color:#f0ede0;align-items:center;font-size:.75rem;line-height:1.1;font-weight:600;letter-spacing:.01em}
.ic-pb .ip-key span{display:flex;align-items:center;gap:5px;text-shadow:0 1px 3px #162032,0 0 7px #1b2630}
.ic-pb .ip-key b{width:.67em;height:.67em;display:inline-block;border-radius:50%;background:#f49761;box-shadow:0 0 0 1px #19262c}
.ic-pb .ip-key span+span b{background:#d0dad5}
.ic-pb .ip-orbit{display:flex;gap:5px;pointer-events:auto}.ic-pb .ip-orbit[hidden]{visibility:hidden;display:flex;pointer-events:none}
.ic-pb .ip-orbit button{width:34px;height:32px;background:#15242de8;color:#f1eee2;border:1px solid #77909a;border-radius:3px;display:grid;place-items:center;padding:6px}
.ic-pb .ip-orbit svg{width:17px;height:17px;display:block}
.ic-pb .ip-controls{padding:16px clamp(14px,3.1%,32px) 19px;display:grid;grid-template-columns:auto minmax(8rem,1fr) auto;align-items:center;gap:12px}
.ic-pb .ip-play{background:var(--pb-ink);border:1px solid var(--pb-ink);color:#f7f2e6;font-size:.94rem;min-height:42px;min-width:111px;display:inline-flex;gap:9px;align-items:center;justify-content:center;border-radius:3px;padding:9px 13px}
.ic-pb .ip-transport{display:block;width:0;height:0;border-left:9px solid currentColor;border-top:5.25px solid transparent;border-bottom:5.25px solid transparent}
.ic-pb .ip-play[data-playing="true"] .ip-transport{display:block;height:12px;width:9px;border:0;border-left:3px solid currentColor;border-right:3px solid currentColor}
.ic-pb .ip-time{color:var(--pb-soft);font:600 .85rem/1 ui-monospace,monospace;white-space:nowrap}
.ic-pb .ip-range{accent-color:#bf522c;display:block;width:100%;min-width:0;height:28px;margin:0;cursor:pointer}
.ic-pb .ip-foot{border-top:1px solid var(--pb-rule);display:grid;grid-template-columns:minmax(190px,1fr) auto;align-items:start;gap:16px 30px;margin:0 clamp(14px,3.1%,32px);padding:17px 0 20px}
.ic-pb .ip-phase{margin:0 0 6px;color:var(--pb-ink);font-size:1.02rem;line-height:1.18;font-weight:750}
.ic-pb .ip-copy{margin:0;max-width:41em;font-size:.91rem;line-height:1.4;color:var(--pb-soft)}
.ic-pb .ip-choice>span{display:block;margin:0 0 8px;font-size:.79rem;color:var(--pb-soft);font-weight:700}
.ic-pb .ip-options{gap:6px}.ic-pb .ip-options button{border:1px solid #929c98;background:transparent;color:var(--pb-ink);border-radius:3px;font-size:.85rem;padding:7px 10px;min-height:33px}
.ic-pb .ip-options button[aria-pressed="true"]{background:#e8d6bd;border-color:#986343}.ic-pb button:hover{filter:brightness(.95)}
.ic-pb .ip-sr{position:absolute;width:1px;height:1px;margin:-1px;clip:rect(0,0,0,0);overflow:hidden;white-space:nowrap}
@media(pointer:coarse){.ic-pb .ip-orbit button,.ic-pb .ip-cameras button,.ic-pb .ip-options button,.ic-pb .ip-play{min-height:44px}.ic-pb .ip-orbit button{min-width:44px}}
@container(max-width:620px){.ic-pb .ip-foot{grid-template-columns:1fr}.ic-pb .ip-view{aspect-ratio:1.55}.ic-pb .ip-heading{align-items:flex-start}}
@container(max-width:410px){.ic-pb .ip-heading{gap:9px}.ic-pb .ip-view{aspect-ratio:1.25;min-height:214px}.ic-pb .ip-controls{grid-template-columns:auto minmax(3rem,1fr) auto;gap:8px}.ic-pb .ip-play{min-width:0;font-size:.84rem;padding:8px 10px}.ic-pb .ip-time{font-size:.76rem}.ic-pb .ip-copy{font-size:.88rem}.ic-pb .ip-cameras{gap:8px}}
`;
let counter = 0;
const angleIcon = (flip) =>
  `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><g${flip ? ' transform="translate(24) scale(-1 1)"' : ''}><path d="M5 11a7.2 7.2 0 1 1 1.9 6.3M5 6v5h5"/></g></svg>`;
const formatTime = (time) => `0:${String(Math.floor(time + 0.00001)).padStart(2, '0')}`;

export function mountPlaybook(root, { lang = 'kk' } = {}) {
  const ru = String(lang).toLowerCase().startsWith('ru'),
    l = ru ? labels.ru : labels.kk;
  const group = document.createElement('section'),
    id = `ic-playbook-${++counter}`;
  group.className = 'ic-pb';
  group.lang = ru ? 'ru' : 'kk';
  group.style.containerType = 'inline-size';
  group.setAttribute('aria-labelledby', `${id}-heading`);
  group.innerHTML = `<style>${styles}</style>
    <div class="ip-heading"><div><p class="ip-kicker">${l.context}</p><h3 id="${id}-heading">${l.title}</h3></div>
      <div class="ip-cameras" role="group" aria-label="${l.camera}">${['orbit', 'top', 'eyes'].map((k, i) => `<button type="button" data-camera="${k}" aria-pressed="${i === 0}">${l[k]}</button>`).join('')}</div></div>
    <div class="ip-view"><canvas class="ip-canvas" tabindex="0" role="img" aria-label="${l.surface}" aria-describedby="${id}-tip" aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown" data-orbit="true"></canvas>
      <div class="ip-overlay"><div class="ip-key"><span><b></b>${l.attack}</span><span><b></b>${l.defense}</span></div>
      <div class="ip-orbit"><button type="button" data-angle="-1" aria-label="${l.rotateLeft}" title="${l.rotateLeft}">${angleIcon(false)}</button><button type="button" data-angle="1" aria-label="${l.rotateRight}" title="${l.rotateRight}">${angleIcon(true)}</button></div></div></div>
    <span class="ip-sr" id="${id}-tip">${l.instruction}</span>
    <div class="ip-controls"><button type="button" class="ip-play" data-playing="false"><i class="ip-transport" aria-hidden="true"></i><span>${l.play}</span></button>
      <input type="range" class="ip-range" aria-label="${l.time}" min="0" max="${duration}" value="0" step="0.01"><span class="ip-time" aria-hidden="true">0:00 / 0:08</span></div>
    <div class="ip-foot"><div aria-live="polite" aria-atomic="true"><p class="ip-phase"></p><p class="ip-copy"></p></div>
      <div class="ip-choice"><span id="${id}-choice">${l.choice}</span><div class="ip-options" role="group" aria-labelledby="${id}-choice"><button data-branch="roll" type="button" aria-pressed="true">${l.roll}</button><button data-branch="corner" type="button" aria-pressed="false">${l.corner}</button></div></div></div>`;
  root.replaceChildren(group);
  const get = (sel) => group.querySelector(sel);
  const stage = get('.ip-view'),
    canvas = get('canvas'),
    ctx = canvas.getContext('2d', { alpha: false }),
    range = get('.ip-range'),
    output = get('.ip-time'),
    play = get('.ip-play'),
    playText = play.querySelector('span'),
    phaseLabel = get('.ip-phase'),
    caption = get('.ip-copy'),
    orbitControls = get('.ip-orbit');
  const abort = new AbortController(),
    options = { signal: abort.signal };
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const state = { mode: 'orbit', branch: 'roll', time: 0, yaw: -0.56, pitch: 0.54 };
  let disposed = false,
    playing = false,
    frame = 0,
    previous = 0,
    observer,
    hits = [],
    drag = null,
    phaseKey = '';
  let w = 0,
    h = 0,
    ratio = 1;
  function draw() {
    if (!ctx || disposed) return;
    hits = drawCourt(ctx, w, h, ratio, state);
  }
  function sync() {
    const i = phaseAt(state.time),
      key = `${i}-${state.branch}`;
    if (key !== phaseKey) {
      phaseLabel.textContent = l.phases[i];
      caption.textContent = i < 3 ? l.captions[i] : l.ends[state.branch][i - 3];
      phaseKey = key;
    }
    const formatted = formatTime(state.time);
    range.value = String(state.time);
    range.setAttribute('aria-valuetext', `${formatted} · ${l.phases[i]}`);
    output.textContent = `${formatted} / ${formatTime(duration)}`;
    play.dataset.playing = String(playing);
    playText.textContent = playing
      ? l.pause
      : state.time >= duration
        ? l.replay
        : motion.matches
          ? l.next
          : l.play;
  }
  function paint(now) {
    frame = 0;
    if (disposed) return;
    if (playing) {
      if (previous)
        state.time = Math.min(duration, state.time + Math.min(0.1, (now - previous) / 1000));
      previous = now;
      if (state.time >= duration) {
        playing = false;
        previous = 0;
      }
      sync();
    }
    draw();
    if (playing) schedule();
  }
  function schedule() {
    if (!disposed && !frame) frame = requestAnimationFrame(paint);
  }
  function pause() {
    playing = false;
    previous = 0;
    sync();
  }
  function resize() {
    const r = stage.getBoundingClientRect();
    w = r.width;
    h = r.height;
    ratio = Math.min(window.devicePixelRatio || 1, 1.7);
    const px = Math.max(1, Math.round(w * ratio)),
      py = Math.max(1, Math.round(h * ratio));
    if (canvas.width !== px || canvas.height !== py) {
      canvas.width = px;
      canvas.height = py;
    }
    schedule();
  }
  function selectBranch(value) {
    if (state.branch !== value || state.time < decisionTime || state.time > catchTime)
      state.time = decisionTime;
    state.branch = value;
    pause();
    for (const b of group.querySelectorAll('[data-branch]'))
      b.setAttribute('aria-pressed', String(b.dataset.branch === value));
    schedule();
  }
  function setMode(value) {
    state.mode = value;
    canvas.dataset.orbit = String(value === 'orbit');
    orbitControls.hidden = value !== 'orbit';
    for (const b of group.querySelectorAll('[data-camera]'))
      b.setAttribute('aria-pressed', String(b.dataset.camera === value));
    schedule();
  }
  function rotate(dYaw, dPitch = 0) {
    state.yaw = (state.yaw + dYaw) % (Math.PI * 2);
    state.pitch = clamp(state.pitch + dPitch, 0.28, 1.29);
    schedule();
  }
  play.addEventListener(
    'click',
    () => {
      if (playing) {
        pause();
        return;
      }
      if (motion.matches) {
        if (state.time >= duration) state.time = 0;
        else state.time = phaseStarts.find((s) => s > state.time + 0.02) ?? duration;
        pause();
        schedule();
        return;
      }
      if (state.time >= duration) state.time = 0;
      playing = true;
      previous = 0;
      sync();
      schedule();
    },
    options
  );
  range.addEventListener(
    'input',
    () => {
      state.time = clamp(Number(range.value) || 0, 0, duration);
      pause();
      schedule();
    },
    options
  );
  for (const b of group.querySelectorAll('[data-camera]'))
    b.addEventListener('click', () => setMode(b.dataset.camera), options);
  for (const b of group.querySelectorAll('[data-angle]'))
    b.addEventListener('click', () => rotate(Number(b.dataset.angle) * 0.25), options);
  for (const b of group.querySelectorAll('[data-branch]'))
    b.addEventListener('click', () => selectBranch(b.dataset.branch), options);
  canvas.addEventListener(
    'keydown',
    (e) => {
      if (state.mode !== 'orbit') return;
      const key = {
        ArrowLeft: [-0.13, 0],
        ArrowRight: [0.13, 0],
        ArrowUp: [0, 0.07],
        ArrowDown: [0, -0.07],
      }[e.key];
      if (key) {
        e.preventDefault();
        rotate(...key);
      }
    },
    options
  );
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      if (!e.isPrimary || e.button !== 0) return;
      drag = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        lastX: e.clientX,
        lastY: e.clientY,
        moved: false,
      };
    },
    options
  );
  canvas.addEventListener(
    'pointermove',
    (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      const dx = e.clientX - drag.x,
        dy = e.clientY - drag.y;
      if (!drag.moved) {
        if (Math.abs(dx) + Math.abs(dy) < 6) return;
        if (e.pointerType === 'touch' && Math.abs(dy) > Math.abs(dx)) {
          drag = null;
          return;
        }
        drag.moved = true;
        canvas.setPointerCapture(e.pointerId);
      }
      if (state.mode === 'orbit')
        rotate(-(e.clientX - drag.lastX) * 0.009, (e.clientY - drag.lastY) * 0.005);
      drag.lastX = e.clientX;
      drag.lastY = e.clientY;
    },
    options
  );
  canvas.addEventListener(
    'pointerup',
    (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      if (!drag.moved) {
        const r = canvas.getBoundingClientRect(),
          x = e.clientX - r.left,
          y = e.clientY - r.top;
        const hit = hits
          .map((p) => ({ ...p, d: Math.hypot(x - p.x, y - p.y) }))
          .filter((p) => p.d <= p.r)
          .sort((a, b) => a.d - b.d)[0];
        if (hit) selectBranch(hit.number === 5 ? 'roll' : 'corner');
      }
      drag = null;
      if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
    },
    options
  );
  canvas.addEventListener(
    'pointercancel',
    () => {
      drag = null;
    },
    options
  );
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden && playing) pause();
    },
    options
  );
  const changeMotion = () => {
    pause();
    schedule();
  };
  motion.addEventListener?.('change', changeMotion);
  if ('ResizeObserver' in window) {
    observer = new ResizeObserver(resize);
    observer.observe(stage);
  } else window.addEventListener('resize', resize, options);
  if (!ctx)
    canvas.replaceWith(Object.assign(document.createElement('p'), { textContent: l.surface }));
  sync();
  resize();
  return () => {
    disposed = true;
    abort.abort();
    observer?.disconnect();
    motion.removeEventListener?.('change', changeMotion);
    if (frame) cancelAnimationFrame(frame);
    group.remove();
  };
}
