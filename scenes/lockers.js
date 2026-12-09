import { E } from '../src/ui.js';
import { icon } from '../src/graphics.js';

export const kitColors = new Map([
  ['isker', ['#117250', '#f5e8c4']],
  ['supros', ['#16b5ce', '#182d4a']],
  ['barsy', ['#f1ae39', '#173d37']],
  ['egmg', ['#7953b5', '#d4d8df']],
  ['kursai', ['#dc592e', '#faf0d7']],
  ['dostyq', ['#f5edd9', '#157975']],
  ['silleno', ['#2457b5', '#f1efe7']],
  ['wolves', ['#9b2e4b', '#d6dfe4']],
]);
const captions = {
  ru: {
    room: 'Раздевалка команд',
    select: 'Выберите команду',
    concept: 'Концепты формы для сайта',
    locker: 'Шкафчик',
    jersey: 'Майка',
    profile: 'Профиль команды',
    front: 'Спереди',
    back: 'Сзади',
    turn: 'Вращать в 3D',
    left: 'Повернуть влево',
    right: 'Повернуть вправо',
    reset: 'Исходный ракурс',
    preview: 'Шкафчик команды',
    fabric: 'Майка команды',
    loading: 'Загружается модель',
    unnamed: 'Форма в разработке',
    unavailable: 'Доступны изображения формы спереди и сзади.',
  },
  kk: {
    room: 'Командалардың киім бөлмесі',
    select: 'Команданы таңдаңыз',
    concept: 'Сайтқа арналған форма үлгілері',
    locker: 'Шкаф',
    jersey: 'Майка',
    profile: 'Команда парақшасы',
    front: 'Алдынан',
    back: 'Артынан',
    turn: '3D көрінісін бұру',
    left: 'Солға бұру',
    right: 'Оңға бұру',
    reset: 'Бастапқы ракурс',
    preview: 'Команданың шкафы',
    fabric: 'Команданың майкасы',
    loading: 'Модель жүктелуде',
    unnamed: 'Форма әзірленуде',
    unavailable: 'Форманы алдынан және артынан көруге болады.',
  },
};
const imagePath = (part, id) => `/assets/kits/${part}/${id}.webp`;
const teamName = (t, lang) =>
  typeof t.name === 'string' ? t.name : t.name?.[lang] || t.name?.ru || t.code || t.id;
const defaults = [...kitColors.keys()].map((id) => ({
  id,
  name:
    {
      barsy: { ru: 'Барсы Атырау Фарм', kk: 'Атырау Барыстары Фарм' },
      wolves: 'Western Wolves',
      kursai: 'Kursai',
      dostyq: 'Dostyq',
    }[id] || id.toUpperCase(),
}));

export function mountLockers(
  root,
  { lang = 'kk', teams = defaults, selected, onSelect, onTeam } = {}
) {
  const copy = captions[lang] || captions.kk;
  if (!teams.length) return () => {};
  let team = teams.find((x) => x.id === selected) || teams[0];
  let mode = 'locker',
    angle = 0,
    tilt = 0,
    live = false,
    loading = false,
    failed = false;
  let viewer = null,
    task = null,
    frame = 0,
    sequence = 0,
    pointer = null,
    lastDraw = '';
  const abort = new AbortController();
  const section = document.createElement('section');
  section.className = 'kit-room';
  section.setAttribute('aria-label', copy.room);
  const palette = (t) => kitColors.get(t.id) || ['#596764', '#b7b7a3'];
  section.innerHTML = `
    <div class="kit-stage" data-stage>
      <div class="kit-photo" data-photo tabindex="0" role="group">
        <img data-still decoding="async" draggable="false" alt="">
        <span data-monogram hidden></span><canvas data-model aria-hidden="true" hidden></canvas>
      </div>
      <div class="kit-tabs" role="group" aria-label="${E(copy.room)}">
        <button type="button" data-mode="locker">${icon('locker', 15)} ${E(copy.locker)}</button>
        <button type="button" data-mode="jersey">${icon('layers', 15)} ${E(copy.jersey)}</button>
      </div>
      <div class="kit-stage-tools">
        <button type="button" data-start>${icon('rotate', 16)} <span>${E(copy.turn)}</span></button>
        <div class="kit-orbit" data-orbit hidden>
          <button type="button" data-move="-1" title="${E(copy.left)}" aria-label="${E(copy.left)}"><span class="kit-mirror">${icon('chev', 15)}</span></button>
          <button type="button" data-move="0" title="${E(copy.reset)}" aria-label="${E(copy.reset)}">360°</button>
          <button type="button" data-move="1" title="${E(copy.right)}" aria-label="${E(copy.right)}">${icon('chev', 15)}</button>
        </div>
        <button type="button" data-flip hidden></button>
      </div>
    </div>
    <div class="kit-rail">
      <div class="kit-active"><span class="kit-swatches" aria-hidden="true"><i></i><i></i></span><h2 data-name></h2>
        <a class="kit-profile" data-profile>${E(copy.profile)} ${icon('chev', 14)}</a></div>
      <div class="kit-choose"><h3>${E(copy.select)}</h3>
        <div class="kit-list" role="group" aria-label="${E(copy.select)}">${teams
          .map((t) => {
            const [primary] = palette(t);
            const fullName = E(teamName(t, lang));
            const label =
              t.id === 'barsy'
                ? `<span class="kit-full-name">${fullName}</span><span class="kit-short-name">${lang === 'ru' ? 'Барсы Фарм' : 'Барыстар Фарм'}</span>`
                : fullName;
            return `<button type="button" class="kit-choice" data-team="${E(t.id)}" aria-label="${fullName}" style="--choice:${primary}">
            <span class="kit-tile-figure" aria-hidden="true">${kitColors.has(t.id) ? `<img src="${imagePath('front', t.id)}" alt="" decoding="async" loading="lazy">` : E(t.code || t.id)}</span>
            <span class="kit-tile-name">${label}</span></button>`;
          })
          .join('')}</div>
      </div>
      <p class="kit-concept">${E(copy.concept)}</p>
    </div><span class="sr" aria-live="polite" data-status></span>`;
  root.replaceChildren(section);
  const find = (s) => section.querySelector(s),
    surface = find('[data-photo]'),
    stage = find('[data-stage]'),
    canvas = find('canvas'),
    still = find('[data-still]'),
    mono = find('[data-monogram]'),
    start = find('[data-start]'),
    orbit = find('[data-orbit]'),
    flip = find('[data-flip]'),
    status = find('[data-status]'),
    profile = find('[data-profile]');
  const buttons = [...section.querySelectorAll('[data-team]')],
    tabs = [...section.querySelectorAll('[data-mode]')];
  const backFacing = () => Math.cos(angle) < 0;
  function refresh() {
    const known = kitColors.has(team.id),
      name = teamName(team, lang),
      [primary, trim] = palette(team);
    const key = known
      ? imagePath(mode === 'locker' ? 'locker' : backFacing() ? 'back' : 'front', team.id)
      : '';
    if (key && lastDraw !== key) {
      still.src = key;
      lastDraw = key;
    }
    still.hidden = !known;
    mono.hidden = known;
    const caption = (mode === 'locker' ? copy.preview : copy.fabric) + ' · ' + name;
    mono.textContent = team.code || name;
    still.alt =
      caption + (mode === 'jersey' ? ' · ' + (backFacing() ? copy.back : copy.front) : '');
    surface.setAttribute('aria-label', caption);
    surface.setAttribute('aria-busy', String(loading));
    stage.dataset.mode = mode;
    stage.dataset.live = String(live && known);
    canvas.hidden = !live || !known;
    start.hidden = !known || live || failed || loading;
    orbit.hidden = !known || !live;
    flip.hidden = !known || mode !== 'jersey';
    flip.textContent = backFacing() ? copy.front : copy.back;
    start.disabled = loading;
    tabs.forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.mode === mode));
      b.disabled = !known;
    });
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.team === team.id)));
    profile.href = '#team/' + encodeURIComponent(team.id);
    section.style.setProperty('--kit-color', primary);
    section.style.setProperty('--kit-trim', trim);
    find('[data-name]').textContent = name;
  }
  function draw() {
    frame = 0;
    if (viewer && live) viewer.render(mode, angle, tilt);
  }
  function queueDraw() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(queueDraw) : null;
  observer?.observe(surface);
  window.addEventListener('resize', queueDraw, { signal: abort.signal });
  async function inspect() {
    if (failed || !kitColors.has(team.id)) return;
    const current = ++sequence;
    loading = true;
    live = false;
    refresh();
    status.textContent = copy.loading;
    try {
      if (!task)
        task = import('./kit-viewer.js').then((m) => m.createKitViewer(canvas, abort.signal));
      const active = await task;
      if (abort.signal.aborted) return;
      viewer = active;
      if (current !== sequence) return;
      const ready = await viewer.prepare(team.id, mode);
      if (abort.signal.aborted || current !== sequence || !ready) return;
      live = true;
      loading = false;
      status.textContent = '';
      refresh();
      draw();
    } catch (error) {
      if (abort.signal.aborted || current !== sequence) return;
      fallback();
    }
  }
  function fallback() {
    sequence++;
    failed = true;
    live = false;
    loading = false;
    refresh();
    status.textContent = copy.unavailable;
  }
  canvas.addEventListener(
    'webglcontextlost',
    (e) => {
      e.preventDefault();
      fallback();
    },
    { signal: abort.signal }
  );
  function choose(t) {
    if (!t || team === t) return;
    const wasInteractive = live || loading;
    sequence++;
    team = t;
    live = false;
    loading = false;
    refresh();
    onSelect?.(t.id);
    status.textContent = teamName(t, lang);
    if (wasInteractive && kitColors.has(t.id)) inspect();
  }
  function turn(value) {
    if (!kitColors.has(team.id)) return;
    if (value) angle += value;
    else {
      angle = 0;
      tilt = 0;
    }
    refresh();
    if (live) queueDraw();
    else if (!loading) inspect();
  }
  function switchMode(next) {
    if (next === mode) return;
    sequence++;
    mode = next;
    angle = 0;
    tilt = 0;
    live = false;
    loading = false;
    refresh();
    if (next === 'jersey') inspect();
  }
  section.addEventListener('click', (e) => {
    const b = e.target.closest('button, [data-profile]');
    if (!b) return;
    if (b.hasAttribute('data-team')) choose(teams.find((t) => t.id === b.dataset.team));
    else if (b.hasAttribute('data-mode')) switchMode(b.dataset.mode);
    else if (b.hasAttribute('data-start')) inspect();
    else if (b.hasAttribute('data-move')) turn((Number(b.dataset.move) * Math.PI) / 6);
    else if (b.hasAttribute('data-flip')) {
      angle = backFacing() ? 0 : Math.PI;
      tilt = 0;
      refresh();
      if (live) draw();
      else if (!loading) inspect();
    } else if (b === profile && onTeam && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
      e.preventDefault();
      onTeam(team.id);
    }
  });
  section.addEventListener('keydown', (e) => {
    const b = e.target.closest('[data-team]');
    if (b) {
      const i = buttons.indexOf(b),
        n = buttons.length;
      const cols = getComputedStyle(b.parentElement).gridTemplateColumns.trim().split(/\s+/).length;
      const next = {
        ArrowLeft: i - 1,
        ArrowRight: i + 1,
        ArrowUp: i - cols,
        ArrowDown: i + cols,
        Home: 0,
        End: n - 1,
      }[e.key];
      if (next === undefined) return;
      e.preventDefault();
      const idx = ((next % n) + n) % n;
      buttons[idx].focus();
      choose(teams[idx]);
      return;
    }
    if (e.target !== surface) return;
    if (['ArrowLeft', 'ArrowRight', 'Home'].includes(e.key)) {
      e.preventDefault();
      turn(e.key === 'Home' ? 0 : e.key === 'ArrowLeft' ? -0.35 : 0.35);
    }
  });
  surface.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || !e.isPrimary || !kitColors.has(team.id) || failed) return;
    pointer = { id: e.pointerId, x: e.clientX, y: e.clientY, angle, tilt, drag: false };
  });
  surface.addEventListener('pointermove', (e) => {
    if (!pointer || pointer.id !== e.pointerId) return;
    const dx = e.clientX - pointer.x,
      dy = e.clientY - pointer.y;
    if (!pointer.drag) {
      if (Math.abs(dy) > 7 && Math.abs(dy) > Math.abs(dx) && e.pointerType === 'touch') {
        pointer = null;
        return;
      }
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 5) return;
      pointer.drag = true;
      surface.setPointerCapture(e.pointerId);
      stage.classList.add('is-dragging');
      if (!live && !loading) inspect();
    }
    const wasBack = backFacing();
    angle = pointer.angle - (dx / Math.max(180, surface.clientWidth)) * 2 * Math.PI;
    tilt = Math.max(
      -0.45,
      Math.min(0.66, pointer.tilt + (dy / Math.max(260, surface.clientHeight)) * 0.88)
    );
    if (mode === 'jersey' && wasBack !== backFacing()) refresh();
    queueDraw();
  });
  function finish() {
    pointer = null;
    stage.classList.remove('is-dragging');
  }
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
    surface.addEventListener(type, finish);
  surface.addEventListener('pointerleave', () => {
    if (!pointer?.drag) finish();
  });
  refresh();
  return () => {
    sequence++;
    abort.abort();
    observer?.disconnect();
    cancelAnimationFrame(frame);
    if (viewer) viewer.dispose();
    section.remove();
  };
}
