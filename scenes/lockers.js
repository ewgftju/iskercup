import { kitColors, kitCopy, kitImage } from '../src/kits.js';

export function mountLockers(stage, { lang, teams, onOpen }) {
  const copy = kitCopy[lang];
  const room = stage.closest('.kit-room');
  const cards = [...(room?.querySelectorAll('.kit-choice') || [])];
  const tabs = [...stage.querySelectorAll('button[data-mode]')];
  let team = teams.find((t) => t.id === stage.dataset.selected) || teams[0];
  let mode = stage.dataset.mode,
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
  const tools = find('.kit-stage-tools'),
    tablist = find('.kit-tabs'),
    waiting = find('[data-loading]');
  const backFacing = () => Math.cos(angle) < 0;
  function refresh() {
    const known = kitColors.has(team.id),
      back = backFacing();
    if (known) {
      const path = kitImage(mode === 'locker' ? 'locker' : back ? 'back' : 'front', team.id);
      if (still.getAttribute('src') !== path) still.src = path;
    }
    const label = (mode === 'locker' ? copy.lockerAlt : copy.kitAlt) + ' · ' + team.name;
    still.alt = mode === 'locker' ? label : label + ' · ' + (back ? copy.back : copy.front);
    mono.textContent = team.code || team.name;
    if (room) surface.href = '#team/' + encodeURIComponent(team.id);
    surface.setAttribute('aria-label', room ? copy.open + ' · ' + team.name : label);
    surface.setAttribute('aria-busy', String(loading));
    stage.dataset.selected = team.id;
    stage.dataset.mode = mode;
    stage.dataset.live = String(live);
    stage.dataset.detail = String(detail);
    still.hidden = !known;
    mono.hidden = known;
    canvas.hidden = !live;
    tools.hidden = tablist.hidden = !known;
    start.hidden = live || failed || loading;
    waiting.hidden = !loading;
    orbit.hidden = !live;
    flip.hidden = zoom.hidden = mode !== 'uniform';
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
    if (viewer && live) viewer.render(mode, angle, tilt, detail);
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
    const focusedStart = document.activeElement === start;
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
    status.textContent = copy.fallback;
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
    const resume = live || loading;
    mode = next;
    detail = false;
    angle = 0;
    tilt = 0;
    live = false;
    loading = false;
    refresh();
    if (resume) inspect();
  }
  stage.addEventListener(
    'click',
    (e) => {
      const button = e.target.closest('button');
      if (!button) return;
      if (button.hasAttribute('data-mode')) switchMode(button.dataset.mode);
      else if (button === start) inspect();
      else if (button.hasAttribute('data-move')) turn((Number(button.dataset.move) * Math.PI) / 6);
      else if (button === zoom) {
        detail = !detail;
        refresh();
        if (live) queueDraw();
      } else if (button === flip) {
        angle = backFacing() ? 0 : Math.PI;
        tilt = 0;
        refresh();
        if (live) queueDraw();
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
  surface.addEventListener('keydown', (e) => {
    if (e.target !== surface) return;
    if (['ArrowLeft', 'ArrowRight', 'Home'].includes(e.key)) {
      e.preventDefault();
      turn(e.key === 'Home' ? 0 : e.key === 'ArrowLeft' ? -0.35 : 0.35);
    }
  });
  surface.addEventListener('pointerdown', (e) => {
    dragged = false;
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
      dragged = true;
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
    if (mode === 'uniform' && wasBack !== backFacing()) refresh();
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
  };
}
