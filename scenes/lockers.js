import { kitColors, kitCopy, kitImage } from '../src/kits.js';

export function mountLockers(stage, { lang, teams, onOpen }) {
  const copy = kitCopy[lang];
  const room = stage.closest('.kit-room');
  const cards = [...(room?.querySelectorAll('.kit-choice') || [])];
  const tabs = [...stage.querySelectorAll('button[data-mode]')];
  let team = teams.find((t) => t.id === stage.dataset.selected) || teams[0];
  let mode = stage.dataset.mode,
    back = false,
    angle = 0,
    tilt = 0,
    detail = false;
  let live = false,
    loading = false,
    failed = false,
    viewer = null,
    task = null;
  let frame = 0,
    sequence = 0,
    pointer = null,
    dragged = false;
  const abort = new AbortController(),
    events = { signal: abort.signal };
  const find = (selector) => stage.querySelector(selector);
  const surface = find('[data-photo]'),
    canvas = find('canvas'),
    still = find('[data-still]');
  const mono = find('[data-monogram]'),
    start = find('[data-start]'),
    orbit = find('[data-orbit]');
  const flip = find('[data-flip]'),
    zoom = find('[data-detail]'),
    status = find('[data-status]');
  const lockerTools = find('[data-locker-tools]'),
    uniformTools = find('[data-uniform-tools]'),
    tablist = find('.kit-tabs'),
    waiting = find('[data-loading]');
  const canOrbit = () => mode === 'locker' && !failed && kitColors.has(team.id);
  function refresh() {
    const known = kitColors.has(team.id),
      locker = mode === 'locker';
    if (known) {
      const path = kitImage(locker ? 'locker' : back ? 'back' : 'front', team.id);
      if (still.getAttribute('src') !== path) still.src = path;
    }
    const label = (locker ? copy.lockerAlt : copy.kitAlt) + ' · ' + team.name;
    still.alt = locker ? label : label + ' · ' + (back ? copy.back : copy.front);
    mono.textContent = team.code || team.name;
    if (room) surface.href = '#team/' + encodeURIComponent(team.id);
    else if (canOrbit()) surface.tabIndex = 0;
    else surface.removeAttribute('tabindex');
    surface.setAttribute('aria-label', room ? copy.open + ' · ' + team.name : label);
    surface.setAttribute('aria-busy', String(loading));
    stage.dataset.selected = team.id;
    stage.dataset.mode = mode;
    stage.dataset.live = String(live);
    stage.dataset.detail = String(detail);
    still.hidden = !known;
    mono.hidden = known;
    canvas.hidden = !live;
    tablist.hidden = !known;
    lockerTools.hidden = !known || !locker || failed;
    uniformTools.hidden = !known || locker;
    start.hidden = live || loading;
    waiting.hidden = !loading;
    orbit.hidden = !live;
    flip.textContent = back ? copy.front : copy.back;
    zoom.setAttribute('aria-pressed', String(detail));
    zoom.setAttribute('aria-label', detail ? copy.full : copy.detail);
    zoom.title = detail ? copy.full : copy.detail;
    zoom.firstElementChild.textContent = detail ? '−' : '+';
    for (const tab of tabs) tab.setAttribute('aria-pressed', String(tab.dataset.mode === mode));
    if (room && room.dataset.previewTeam !== team.id) {
      room.dataset.previewTeam = team.id;
      const [primary, trim] = kitColors.get(team.id) || ['#596764', '#b7b7a3'];
      room.style.setProperty('--kit-color', primary);
      room.style.setProperty('--kit-trim', trim);
      room.querySelector('[data-name]').textContent = team.name;
      for (const card of cards) card.dataset.preview = String(card.dataset.team === team.id);
    }
  }
  function draw() {
    frame = 0;
    if (viewer && live) viewer.render(angle, tilt);
  }
  function queueDraw() {
    if (live && !frame) frame = requestAnimationFrame(draw);
  }
  const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(queueDraw) : null;
  observer?.observe(surface);
  window.addEventListener('resize', queueDraw, { signal: abort.signal });
  async function inspectLocker() {
    if (!canOrbit()) return;
    const current = ++sequence;
    const focusedStart = document.activeElement === start;
    loading = true;
    live = false;
    refresh();
    status.textContent = copy.loading;
    try {
      if (!task)
        task = import('./kit-viewer.js').then((m) => m.createLockerViewer(canvas, abort.signal));
      const active = await task;
      if (abort.signal.aborted) return;
      viewer = active;
      if (current !== sequence) return;
      const ready = await viewer.prepare(team.id);
      if (abort.signal.aborted || current !== sequence || !ready) return;
      live = true;
      loading = false;
      status.textContent = '';
      refresh();
      draw();
      if (
        focusedStart &&
        (document.activeElement === start || document.activeElement === document.body)
      )
        orbit.querySelector('[data-move="0"]').focus({ preventScroll: true });
    } catch {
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
    if (mode === 'locker') status.textContent = copy.fallback;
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
    status.textContent = team.name;
    if (wasInteractive) inspectLocker();
  }
  function turn(value) {
    if (!canOrbit()) return;
    if (value) angle += value;
    else {
      angle = 0;
      tilt = 0;
    }
    if (live) queueDraw();
    else if (!loading) inspectLocker();
  }
  function switchMode(next) {
    if (next === mode) return;
    sequence++;
    finish();
    dragged = false;
    mode = next;
    back = false;
    detail = false;
    angle = 0;
    tilt = 0;
    live = false;
    loading = false;
    status.textContent = '';
    refresh();
  }
  stage.addEventListener(
    'click',
    (e) => {
      const button = e.target.closest('button');
      if (!button) return;
      if (button.hasAttribute('data-mode')) switchMode(button.dataset.mode);
      else if (button === start) inspectLocker();
      else if (button.hasAttribute('data-move')) turn((Number(button.dataset.move) * Math.PI) / 6);
      else if (button === zoom) {
        detail = !detail;
        refresh();
      } else if (button === flip) {
        back = !back;
        refresh();
        status.textContent = back ? copy.back : copy.front;
      }
    },
    events
  );
  if (room) {
    const list = room.querySelector('.kit-list');
    const preview = (e) => {
      const card = e.target.closest('.kit-choice');
      if (card) choose(teams.find((t) => t.id === card.dataset.team));
    };
    list.addEventListener('focusin', preview, events);
    list.addEventListener(
      'pointerover',
      (e) => {
        if (e.pointerType === 'mouse') preview(e);
      },
      events
    );
    const primaryClick = (e) =>
      e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;
    surface.addEventListener(
      'click',
      (e) => {
        if (dragged && e.detail) {
          e.preventDefault();
          return;
        }
        if (primaryClick(e)) onOpen?.(team.id);
      },
      events
    );
    list.addEventListener(
      'click',
      (e) => {
        const card = e.target.closest('.kit-choice');
        if (card && primaryClick(e)) onOpen?.(card.dataset.team);
      },
      events
    );
    list.addEventListener(
      'keydown',
      (e) => {
        const card = e.target.closest('.kit-choice');
        if (!card) return;
        const i = cards.indexOf(card),
          n = cards.length;
        const cols = getComputedStyle(list).gridTemplateColumns.trim().split(/\s+/).length;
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
        cards[((next % n) + n) % n].focus();
      },
      events
    );
  }
  function keyDown(e) {
    if (e.target !== surface || !canOrbit()) return;
    if (['ArrowLeft', 'ArrowRight', 'Home'].includes(e.key)) {
      e.preventDefault();
      turn(e.key === 'Home' ? 0 : e.key === 'ArrowLeft' ? -0.35 : 0.35);
    }
  }
  function pointerDown(e) {
    dragged = false;
    if (e.button !== 0 || !e.isPrimary || (!room && !canOrbit())) return;
    pointer = { id: e.pointerId, x: e.clientX, y: e.clientY, angle, tilt, drag: false };
  }
  function pointerMove(e) {
    if (!pointer || pointer.id !== e.pointerId) return;
    const dx = e.clientX - pointer.x,
      dy = e.clientY - pointer.y;
    if (!pointer.drag) {
      if (Math.abs(dy) > 7 && Math.abs(dy) > Math.abs(dx) && e.pointerType === 'touch') {
        pointer = null;
        return;
      }
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 5) return;
      dragged = true;
      // A drag on the linked photograph is not a click through to the profile.
      if (!canOrbit()) {
        pointer = null;
        return;
      }
      pointer.drag = true;
      surface.setPointerCapture(e.pointerId);
      stage.classList.add('is-dragging');
      if (!live && !loading) inspectLocker();
    }
    angle = pointer.angle - (dx / Math.max(180, surface.clientWidth)) * 2 * Math.PI;
    tilt = Math.max(
      -0.45,
      Math.min(0.66, pointer.tilt + (dy / Math.max(260, surface.clientHeight)) * 0.88)
    );
    queueDraw();
  }
  function finish() {
    if (pointer && surface.hasPointerCapture(pointer.id)) surface.releasePointerCapture(pointer.id);
    pointer = null;
    stage.classList.remove('is-dragging');
  }
  surface.addEventListener('keydown', keyDown, events);
  surface.addEventListener('pointerdown', pointerDown, events);
  surface.addEventListener('pointermove', pointerMove, events);
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
    surface.addEventListener(type, finish, events);
  surface.addEventListener('pointerleave', () => {
    if (!pointer?.drag) finish();
  }, events);
  refresh();
  return () => {
    sequence++;
    finish();
    abort.abort();
    observer?.disconnect();
    cancelAnimationFrame(frame);
    if (viewer) viewer.dispose();
  };
}
