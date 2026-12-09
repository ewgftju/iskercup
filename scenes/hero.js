const base = new URL('../assets/shot/', import.meta.url);
const fallbackTimes = [
  0, 0.1, 0.18, 0.26, 0.345, 0.39, 0.435, 0.47, 0.53, 0.59, 0.65, 0.71, 0.77, 0.815, 0.86, 0.895,
  0.945, 1,
];
const language = {
  kk: {
    shot: 'Лақтыру',
    pause: 'Кідірту',
    replay: 'Қайталау',
    step: 'Келесі сәт',
    camera: 'Камера',
    auto: 'Доптың ізімен',
    back: 'Иық тұсынан',
    side: 'Бүйірден',
    wide: 'Жалпы көрініс',
    time: 'Лақтыру сәті',
    hint: 'Доп лақтыру үшін айналдырыңыз',
    alt: 'Атырау жейдесіндегі ойыншы допты себетке лақтыруға дайындалуда',
    scene: 'Баскетболшының 3D лақтыруы',
    orbit: 'Камераны бұру. Бағыттау пернелерін пайдаланыңыз.',
  },
  ru: {
    shot: 'Бросок',
    pause: 'Пауза',
    replay: 'Ещё бросок',
    step: 'Следующий момент',
    camera: 'Камера',
    auto: 'За мячом',
    back: 'Через плечо',
    side: 'Сбоку',
    wide: 'Вся площадка',
    time: 'Момент броска',
    hint: 'Прокрутите для броска',
    alt: 'Игрок в форме Атырау готовится бросить мяч в кольцо',
    scene: 'Бросок баскетболиста в 3D',
    orbit: 'Поворот камеры. Используйте клавиши со стрелками.',
  },
};
const cameraIcon =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="3.5" y="7" width="12" height="10" rx="2"/><path d="m16 10 4-2v8l-4-2"/></svg>';
const playIcon =
  '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M3.8 2.1a.6.6 0 0 1 .9-.5l9.1 5.9a.6.6 0 0 1 0 1l-9.1 5.9a.6.6 0 0 1-.9-.5z"/></svg>';
const pauseIcon =
  '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M3 2h3.5v12H3zm6.5 0H13v12H9.5z"/></svg>';

export function mountHero(root, { lang = 'kk' } = {}) {
  const labels = language[lang === 'ru' ? 'ru' : 'kk'];
  if (!document.querySelector('link[data-shot-styles]')) {
    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = new URL('hero.css', base).href;
    css.dataset.shotStyles = '';
    document.head.append(css);
  }
  const shell = document.createElement('div');
  shell.className = 'shot-scene';
  shell.dataset.renderer = 'poster';
  shell.innerHTML = `<div class="shot-scene__stage" tabindex="0" role="group" aria-label="${labels.orbit}" aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown Home"><img width="1120" height="896" fetchpriority="high" decoding="async" alt="${labels.alt}"><canvas class="shot-scene__film" hidden aria-hidden="true"></canvas><canvas class="shot-scene__webgl" hidden aria-label="${labels.scene}"></canvas></div><span class="shot-scene__hint" aria-hidden="true">${labels.hint}</span><div class="shot-scene__mode"><label class="shot-scene__camera">${cameraIcon}<select aria-label="${labels.camera}">${['auto', 'back', 'side', 'wide'].map((key) => `<option value="${key}">${labels[key]}</option>`).join('')}</select></label></div><div class="shot-scene__tools"><button type="button" class="shot-scene__play"><span></span><b></b></button><label class="shot-scene__timeline"><input type="range" min="0" max="1000" step="1" value="345" aria-label="${labels.time}"></label></div>`;
  root.replaceChildren(shell);
  const q = (selector) => shell.querySelector(selector);
  const stage = q('.shot-scene__stage'),
    poster = q('img'),
    film = q('.shot-scene__film'),
    canvas = q('.shot-scene__webgl');
  const button = q('button'),
    icon = q('button span'),
    text = q('button b'),
    select = q('select'),
    slider = q('input');
  const hint = q('.shot-scene__hint');
  poster.src = new URL('poster.webp', base).href;
  const ctrl = new AbortController();
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const sheets = new Map(),
    options = { signal: ctrl.signal };
  let t = 0.345,
    selected = 'auto',
    appliedIcon = '',
    playing = false,
    activated = false;
  let askedForLive = false,
    gpuLost = false,
    flatOnly = false,
    live = null,
    raf = 0,
    previous = 0,
    dead = false;
  let yaw = 0,
    pitch = 0,
    drag = null,
    visible = true;

  function angle() {
    return selected === 'auto' ? (t < 0.468 ? 'back' : 'wide') : selected;
  }
  function sync() {
    slider.value = String(Math.round(t * 1000));
    slider.setAttribute('aria-valuetext', `${Math.round(t * 100)} %`);
    slider.style.setProperty('--shot-progress', `${t * 100}%`);
    const currentIcon = playing ? pauseIcon : playIcon;
    if (appliedIcon !== currentIcon) {
      icon.innerHTML = currentIcon;
      appliedIcon = currentIcon;
    }
    text.textContent = playing
      ? labels.pause
      : t >= 1
        ? labels.replay
        : motion.matches
          ? labels.step
          : labels.shot;
  }
  function mark(renderer) {
    shell.dataset.renderer = renderer;
    poster.hidden = renderer !== 'poster';
    canvas.hidden = renderer !== 'webgl';
    film.hidden = renderer !== 'frames';
  }
  function askSheet(name) {
    if (!sheets.has(name)) {
      const atlas = new Image();
      sheets.set(name, atlas);
      atlas.onload = () => {
        if (!dead && !live) redraw();
      };
      atlas.src = new URL(`${name}.webp`, base).href;
    }
    return sheets.get(name);
  }
  function drawFilm(name) {
    const atlas = askSheet(name);
    if (!atlas.naturalWidth) return;
    const w = atlas.naturalWidth / 6,
      h = atlas.naturalHeight / 3;
    if (film.width !== w || film.height !== h) {
      film.width = w;
      film.height = h;
    }
    const index = fallbackTimes.reduce(
      (closest, item, i) => (Math.abs(item - t) < Math.abs(fallbackTimes[closest] - t) ? i : closest),
      0
    );
    const context = film.getContext('2d');
    if (!context) return;
    context.drawImage(atlas, (index % 6) * w, Math.floor(index / 6) * h, w, h, 0, 0, w, h);
    mark('frames');
  }
  function redraw() {
    if (dead || !activated) return;
    if (live && !gpuLost) {
      mark('webgl');
      live.render(t, angle(), yaw, pitch);
    } else drawFilm(angle());
  }
  function schedule() {
    if (!dead && !raf) raf = requestAnimationFrame(frame);
  }
  function frame(now) {
    raf = 0;
    if (playing) {
      if (previous) t = Math.min(1, t + Math.min(80, now - previous) / 2400);
      previous = now;
      if (t >= 1) playing = false;
      sync();
    }
    redraw();
    if (playing) schedule();
  }
  function stop() {
    playing = false;
    previous = 0;
    sync();
  }
  function activate() {
    activated = true;
    hint.hidden = true;
    if (askedForLive) return;
    askedForLive = true;
    askSheet(angle());
    import('../assets/shot/live.js')
      .then((runtime) => {
        if (dead) return null;
        return runtime.createLive(canvas, ctrl.signal);
      })
      .then((result) => {
        if (!result) return;
        if (dead || gpuLost) {
          result.dispose();
          return;
        }
        live = result;
        schedule();
      })
      .catch(() => {
        if (!dead) {
          flatOnly = true;
          schedule();
        }
      });
  }
  button.addEventListener(
    'click',
    () => {
      activate();
      if (playing) {
        stop();
        return;
      }
      if (motion.matches) {
        t = fallbackTimes.find((value) => value > t + 0.04) ?? 0;
        stop();
        schedule();
        return;
      }
      if (t >= 1) t = 0;
      previous = 0;
      playing = true;
      sync();
      schedule();
    },
    options
  );
  slider.addEventListener(
    'input',
    () => {
      activate();
      t = Number(slider.value) / 1000;
      stop();
      schedule();
    },
    options
  );
  select.addEventListener(
    'change',
    () => {
      selected = select.value;
      yaw = 0;
      pitch = 0;
      activate();
      schedule();
    },
    options
  );
  stage.addEventListener(
    'wheel',
    (event) => {
      if (
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        Math.abs(event.deltaX) > Math.abs(event.deltaY) ||
        motion.matches
      )
        return;
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? stage.clientHeight : 1;
      const delta = Math.max(-160, Math.min(160, event.deltaY * unit));
      const next = Math.max(0, Math.min(1, t + delta / 960));
      if (next === t || !event.cancelable) return;
      event.preventDefault();
      activate();
      t = next;
      stop();
      schedule();
    },
    { passive: false, signal: ctrl.signal }
  );
  function nextFallbackAngle(step) {
    const views = ['back', 'side', 'wide'];
    selected = views[(views.indexOf(angle()) + step + views.length) % views.length];
    select.value = selected;
  }
  stage.addEventListener(
    'keydown',
    (event) => {
      if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home'].includes(event.key)) return;
      event.preventDefault();
      activate();
      const step = event.key === 'ArrowLeft' || event.key === 'ArrowDown' ? -1 : 1;
      if (event.key === 'Home') {
        yaw = 0;
        pitch = 0;
      } else if (flatOnly) nextFallbackAngle(step);
      else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') yaw += step * 0.18;
      else pitch = Math.max(-0.37, Math.min(0.59, pitch + step * 0.1));
      schedule();
    },
    options
  );
  stage.addEventListener(
    'pointerdown',
    (event) => {
      if (event.button !== 0) return;
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY, yaw, pitch, moved: false };
    },
    options
  );
  stage.addEventListener(
    'pointermove',
    (event) => {
      if (!drag || event.pointerId !== drag.id) return;
      const dx = event.clientX - drag.x,
        dy = event.clientY - drag.y;
      if (!drag.moved) {
        if (Math.abs(dx) + Math.abs(dy) < 6) return;
        if (event.pointerType === 'touch' && Math.abs(dy) > Math.abs(dx)) {
          drag = null;
          return;
        }
        drag.moved = true;
        stage.setPointerCapture(event.pointerId);
        stage.classList.add('is-dragging');
        activate();
      }
      if (flatOnly && Math.abs(dx) > 72) {
        nextFallbackAngle(dx < 0 ? 1 : -1);
        drag.x = event.clientX;
      }
      yaw = drag.yaw - dx * 0.008;
      pitch = Math.max(-0.37, Math.min(0.59, drag.pitch + dy * 0.004));
      schedule();
    },
    options
  );
  const endDrag = () => {
    drag = null;
    stage.classList.remove('is-dragging');
  };
  stage.addEventListener('pointerup', endDrag, options);
  stage.addEventListener('pointercancel', endDrag, options);
  stage.addEventListener('lostpointercapture', endDrag, options);
  canvas.addEventListener(
    'webglcontextlost',
    (event) => {
      event.preventDefault();
      gpuLost = true;
      flatOnly = true;
      stop();
      mark('poster');
      schedule();
    },
    options
  );
  const resize = new ResizeObserver(() => {
    if (activated && visible) schedule();
  });
  resize.observe(stage);
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (!visible) stop();
  });
  observer.observe(stage);
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) stop();
    },
    options
  );
  motion.addEventListener('change', stop, options);
  sync();
  return () => {
    dead = true;
    ctrl.abort();
    cancelAnimationFrame(raf);
    observer.disconnect();
    resize.disconnect();
    for (const atlas of sheets.values()) atlas.onload = null;
    live?.dispose();
    if (shell.parentNode === root) shell.remove();
  };
}
