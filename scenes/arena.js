import * as U from '../src/ui.js';
import { arenaMatch, courtPlayers } from '../src/league.js';
import { icon } from '../src/graphics.js';
import { eveningPanel, practicePanel, benchLabel } from '../src/arena-panel.js';
import { createCourtArt, COURT_SPOTS } from './arena/court-art.js';
import { possessions, drawPossession, passTargets } from './arena/possession.js';

const { t, E } = U;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const spots = ['home', 'desk', 'away'];
// A team sheet shows the two groups on their respective halves. These are diagram positions.
const lineupPlaces = [
  [2.3, 0],
  [4.1, -5.3],
  [6.3, 5.0],
  [9.2, -3.4],
  [11.3, 2.7],
];
const mirror = (symbol) => `<span class="ar-mirror">${symbol}</span>`;
const spotIcon = (spot) => (spot === 'desk' ? icon('file', 15) : icon('user', 15));
const spotName = (spot) =>
  spot === 'desk' ? t('Төрешілер үстелі', 'Судейский стол') : benchLabel(spot);
const periodText = (m) => (m.period > 4 ? 'OT' + (m.period - 4) : m.period ? 'Q' + m.period : '');

function scoreText(m) {
  if (!m) return 'ISKER';
  if (m.status !== 'scheduled' && Array.isArray(m.score)) return m.score.join(' : ');
  return m.time;
}

function zoneLink(spot, contents, className, match, selected) {
  const label =
    spot === 'desk'
      ? t('Матч хаттамасын ашу', 'Открыть протокол матча')
      : spotName(spot) + ' · ' + U.league.side(match[spot], U.lang);
  const attrs = `class="${className}" data-spot="${spot}" aria-label="${E(label)}" title="${E(label)}"`;
  return spot === 'desk'
    ? `<a ${attrs} href="#match/${match.id}">${contents}</a>`
    : `<button type="button" ${attrs} aria-pressed="${selected === spot}" aria-controls="ar-sheet">${contents}</button>`;
}

function layout() {
  const title = U.lang === 'ru' ? 'Арена <em>ISKER CUP</em>' : '<em>ISKER CUP</em> аренасы';
  return `<div class="shell ar-shell">
    <header class="ar-header">
      <div><div class="ar-kicker"><i></i>${t('Атырау · Әуесқой баскетбол лигасы 5×5', 'Атырау · Любительская баскетбольная лига 5×5')}</div><h1>${title}</h1></div>
      <div class="ar-modes" role="group" aria-label="${t('Алаң режимі', 'Режим площадки')}">
        <button type="button" data-mode="match">${icon('court', 19)}${t('Матчтар', 'Матчи')}</button>
        <button type="button" data-mode="attack">${icon('ball', 19)}${t('Шабуылды ойнау', 'Разыграть атаку')}</button>
      </div>
    </header>
    <div class="ar-console">
      <section class="ar-stage" aria-label="${t('Интерактивті алаң', 'Интерактивный паркет')}">
        <div class="ar-brow"><span class="ar-caption">${icon('court', 16)}<span data-caption></span></span>
          <div class="ar-orbit" role="group" aria-label="${t('Алаң көрінісі', 'Ракурс площадки')}">
            <button type="button" data-turn="-1" aria-label="${t('Солға бұру', 'Повернуть зал влево')}" title="${t('Солға бұру', 'Повернуть зал влево')}">${mirror(icon('chev', 15))}</button>
            <button type="button" data-turn="0" aria-label="${t('Бастапқы ракурс', 'Исходный ракурс')}" title="${t('Бастапқы ракурс', 'Исходный ракурс')}">${icon('rotate', 15)}</button>
            <button type="button" data-turn="1" aria-label="${t('Оңға бұру', 'Повернуть зал вправо')}" title="${t('Оңға бұру', 'Повернуть зал вправо')}">${icon('chev', 15)}</button>
          </div>
        </div>
        <div class="ar-drawing" tabindex="0" role="group" aria-label="${t('Алаң. Бұру үшін солға немесе оңға бағыттамасын бас.', 'Площадка. Стрелки влево и вправо поворачивают зал.')}">
          <svg data-surface aria-hidden="true" preserveAspectRatio="xMidYMid meet"><g data-art></g><g data-zone></g><g data-play></g></svg>
          <div class="ar-pins" data-pins></div>
        </div>
        <div class="ar-toolbar"><div class="ar-legend" data-legend></div><span class="ar-courtnote" data-courtnote></span></div>
      </section>
      <aside id="ar-sheet" class="ar-sheet" aria-label="${t('Алаң деректері', 'Информация о выбранном матче или владении')}"></aside>
    </div>
    <footer class="ar-season"><span>${E(U.season.season)}</span>
      <a href="#teams">${E(U.season.teams.length)} ${t('команда', 'команд')}</a>
      <a href="#calendar">${E(U.season.matches.length)} ${t('матч', 'матчей')}</a>
      <a href="#playoffs">${t('Плей-офф', 'Плей-офф')}</a>
    </footer>
  </div>`;
}

export function mountArena(host, { params = new URLSearchParams(), saved = null } = {}) {
  const requested = U.league.matches.get(Number(params.get('game')));
  let locked = saved?.locked ?? Boolean(requested);
  let match =
    (saved && U.league.matches.get(saved.matchId)) || requested || arenaMatch(U.season.matches);
  let mode = (saved?.mode || params.get('mode')) === 'attack' ? 'attack' : 'match';
  let spot = saved?.spot || params.get('spot') || 'desk';
  if (!spots.includes(spot)) spot = 'desk';
  let drill = clamp(saved?.drill || 0, 0, possessions.length - 1);
  let choice = saved?.choice ?? null,
    progress = choice === null ? 0 : 1;
  let yaw = saved?.yaw || 0,
    paintedYaw = null,
    art,
    camera;
  let actionFrame = 0,
    orbitFrame = 0,
    targetYaw = yaw,
    drag = null;
  const poses = new Map();
  const compact = matchMedia('(max-width: 760px)');
  let floorPlayers = [];
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  host.innerHTML = layout();
  const find = (selector) => host.querySelector(selector);
  const drawing = find('.ar-drawing'),
    surface = find('[data-surface]');
  const artLayer = find('[data-art]'),
    zoneLayer = find('[data-zone]'),
    playLayer = find('[data-play]');
  const pinLayer = find('[data-pins]'),
    sheet = find('#ar-sheet'),
    legend = find('[data-legend]');

  function remember() {
    const search = new URLSearchParams();
    if (locked && match) search.set('game', match.id);
    if (mode === 'attack') search.set('mode', mode);
    if (mode === 'match' && spot !== 'desk') search.set('spot', spot);
    const suffix = search.toString();
    history.replaceState(
      history.state,
      '',
      location.pathname + location.search + '#home' + (suffix ? '?' + suffix : '')
    );
  }

  function focusKey() {
    const el = document.activeElement;
    if (!el || !host.contains(el)) return null;
    for (const key of [
      'day',
      'step',
      'game',
      'mode',
      'spot',
      'overview',
      'pass',
      'next',
      'replay',
      'turn',
    ]) {
      if (el.hasAttribute('data-' + key))
        return {
          selector: `[data-${key}="${CSS.escape(el.getAttribute('data-' + key))}"]`,
          section: el.closest('.ar-pins, .ar-legend, .ar-sheet, .ar-orbit, .ar-modes'),
        };
    }
    if (el.matches('a[href]'))
      return {
        selector: 'a[href="' + CSS.escape(el.getAttribute('href')) + '"]',
        section: el.closest('.ar-pins, .ar-legend, .ar-sheet'),
      };
    return null;
  }

  function paintPlay() {
    playLayer.innerHTML =
      mode === 'attack' ? drawPossession(art.project, drill, choice, progress) : '';
  }

  function drawCamera() {
    if (paintedYaw !== yaw) {
      if (!poses.has(yaw)) poses.set(yaw, createCourtArt(yaw));
      art = poses.get(yaw);
      artLayer.innerHTML = art.markup;
      paintedYaw = yaw;
    }
    const [ox, oy, width, height] = art.viewBox.split(/\s+/).map(Number);
    camera = [ox, oy, width, height];
    if (mode === 'attack') {
      const ratio = compact.matches ? 1.31 : width / height;
      const corners = [art.project(12.425, 0, 3.1)];
      for (const x of [2, 14]) for (const z of [-7.25, 7.25]) corners.push(art.project(x, z, 0.55));
      const xs = corners.map(([x]) => x),
        ys = corners.map(([, y]) => y);
      const left = Math.min(...xs),
        top = Math.min(...ys);
      const spanX = Math.max(...xs) - left,
        spanY = Math.max(...ys) - top;
      const w = Math.max(spanX + width * 0.062, (spanY + height * 0.11) * ratio),
        h = w / ratio;
      camera = [left + (spanX - w) / 2, top + (spanY - h) / 2, w, h];
    }
    drawing.style.aspectRatio = `${camera[2]} / ${camera[3]}`;
    surface.setAttribute('viewBox', camera.join(' '));
    for (const board of artLayer.querySelectorAll('[data-court-readout],[data-court-board]')) {
      board.textContent = mode === 'attack' ? '5 × 5' : scoreText(match);
    }
    const terminal = artLayer.querySelector('[data-terminal]');
    if (mode === 'match' && match) terminal?.setAttribute('data-spot', 'desk');
    else terminal?.removeAttribute('data-spot');
    paintZones();
    paintPlay();
    for (const btn of pinLayer.children) {
      const spotId = btn.dataset.spot;
      let p;
      if (spotId) p = COURT_SPOTS[spotId];
      else if (btn.hasAttribute('data-athlete'))
        p = floorPlayers[Number(btn.dataset.athlete)].point;
      else p = passTargets(drill)[Number(btn.dataset.pass)].point;
      const [x, y] = art.project(...p);
      btn.style.left = `${(100 * (x - camera[0])) / camera[2]}%`;
      btn.style.top = `${(100 * (y - camera[1])) / camera[3]}%`;
    }
    for (const b of host.querySelectorAll('[data-turn]')) {
      const turn = Number(b.dataset.turn);
      b.setAttribute('aria-disabled', String(turn === 0 ? yaw === 0 : yaw === 15 * turn));
    }
  }

  function paintZones() {
    if (mode !== 'match' || !match) {
      zoneLayer.replaceChildren();
      return;
    }
    zoneLayer.innerHTML = spots
      .map((id) => {
        const [x, z] = COURT_SPOTS[id],
          size = id === 'desk' ? 1.65 : 2.55;
        // A footprint on the physical object is also clickable, beside its labelled pin.
        const outline = [
          [-size, -0.62],
          [size, -0.62],
          [size, 0.68],
          [-size, 0.68],
        ]
          .map(([dx, dz]) => art.project(x + dx, z + dz, 0.12).join(','))
          .join(' ');
        return `<polygon class="ar-footprint${spot === id ? ' selected' : ''}" data-spot="${id}" points="${outline}"/>`;
      })
      .join('');
  }

  function controls() {
    host.dataset.mode = mode;
    const reportPlayers = mode === 'match' && match && match.status !== 'final';
    floorPlayers = reportPlayers
      ? ['home', 'away'].flatMap((side) =>
          courtPlayers(match, U.season, U.league, side).map((player, i) => {
            const [x, z] = lineupPlaces[i],
              sign = side === 'home' ? -1 : 1;
            return { side, player, point: [sign * x, sign * z, 0.25] };
          })
        )
      : [];
    find('[data-courtnote]').textContent = floorPlayers.length
      ? t('Хаттамадағы құрам · орналасуы шартты', 'Составы по протоколу · расстановка условная')
      : '';
    find('[data-caption]').textContent =
      mode === 'attack'
        ? choice === null
          ? t('Пасты кімге бересің?', 'Кому отдашь пас?')
          : U.l(possessions[drill].choices[choice].outcome)
        : match
          ? [
              U.date(match.date, 'short'),
              scoreText(match),
              match.status === 'live' ? 'LIVE ' + periodText(match) : '',
            ]
              .filter(Boolean)
              .join(' · ')
          : '';
    for (const btn of host.querySelectorAll('[data-mode]'))
      btn.setAttribute('aria-pressed', String(btn.dataset.mode === mode));
    if (mode === 'attack') {
      legend.innerHTML = `<span class="ar-piecekey"><i></i>${t('Шабуыл', 'Атака')}</span><span class="ar-piecekey def"><i></i>${t('Қорғаныс', 'Защита')}</span>`;
      pinLayer.innerHTML =
        choice === null
          ? passTargets(drill)
              .map(
                (target, i) =>
                  `<button type="button" class="ar-passpin" data-number="${target.number}" data-pass="${i}" aria-label="${E(U.l(possessions[drill].choices[i].label))}" title="${E(U.l(possessions[drill].choices[i].label))}"></button>`
              )
              .join('')
          : '';
    } else if (match) {
      legend.innerHTML = spots
        .map((id) =>
          zoneLink(
            id,
            spotIcon(id) +
              `<span>${E(id === 'desk' ? t('Хаттама', 'Протокол') : benchLabel(id))}</span>`,
            'ar-key',
            match,
            spot
          )
        )
        .join('');
      pinLayer.innerHTML = spots
        .map((id) => zoneLink(id, `<span>${spotIcon(id)}</span>`, 'ar-pin', match, spot))
        .join('');
      for (const [index, { side, player }] of floorPlayers.entries()) {
        const title = `${U.l(player.name)} · ${U.league.side(match[side], U.lang)}`;
        pinLayer.insertAdjacentHTML(
          'beforeend',
          `<a href="#player/${E(encodeURIComponent(player.id))}" class="ar-athlete ${side}" data-athlete="${index}" aria-label="${E(title)}" title="${E(title)}"><span>${E(player.number ?? '·')}</span></a>`
        );
      }
      for (const side of ['home', 'away']) {
        const color = U.league.resolve(match[side])?.color;
        if (color && /^#[0-9a-f]{6}$/i.test(color))
          drawing.style.setProperty('--arena-' + side, color);
        else drawing.style.removeProperty('--arena-' + side);
      }
    } else {
      pinLayer.replaceChildren();
      legend.replaceChildren();
    }
  }

  function render(focusTo = '') {
    const before = focusKey();
    controls();
    drawCamera();
    sheet.innerHTML =
      mode === 'attack'
        ? practicePanel(possessions[drill], passTargets(drill), drill, possessions.length, choice)
        : eveningPanel(match, spot);
    if (focusTo) {
      find(focusTo)?.focus({ preventScroll: true });
    } else if (
      before &&
      (!host.contains(document.activeElement) || document.activeElement === document.body)
    ) {
      (before.section?.querySelector(before.selector) || find(before.selector))?.focus({
        preventScroll: true,
      });
    }
  }

  function setGame(game) {
    if (!game) return;
    match = game;
    locked = true;
    spot = 'desk';
    remember();
    render();
  }
  function applyPass(id) {
    if (choice !== null || !possessions[drill].choices[id]) return;
    choice = id;
    progress = reducedMotion.matches ? 1 : 0;
    render(document.activeElement?.matches(':focus-visible') ? '.ar-sheet [data-next]' : '');
    if (progress === 1) return;
    const start = performance.now();
    let previousFrame = -Infinity;
    function tick(now) {
      if (now - previousFrame < 1000 / 30 && now - start < 2050) {
        actionFrame = requestAnimationFrame(tick);
        return;
      }
      previousFrame = now;
      progress = Math.min(1, (now - start) / 2050);
      paintPlay();
      if (progress < 1) actionFrame = requestAnimationFrame(tick);
      else actionFrame = 0;
    }
    actionFrame = requestAnimationFrame(tick);
  }
  function stopPlay() {
    cancelAnimationFrame(actionFrame);
    actionFrame = 0;
    if (choice !== null) progress = 1;
  }
  function rotate(angle) {
    targetYaw = clamp(Math.round(angle / 3) * 3, -15, 15);
    if (orbitFrame || targetYaw === yaw) return;
    orbitFrame = requestAnimationFrame(() => {
      orbitFrame = 0;
      if (targetYaw === yaw) return;
      yaw = targetYaw;
      drawCamera();
    });
  }
  function onClick(event) {
    const el = event.target.closest(
      '[data-mode],[data-game],[data-step],[data-spot],[data-turn],[data-pass],[data-replay],[data-next],[data-overview]'
    );
    if (!el || !host.contains(el)) return;
    if (el.hasAttribute('data-mode')) {
      if (mode === el.dataset.mode) return;
      stopPlay();
      mode = el.dataset.mode;
      remember();
      render();
      return;
    }
    if (el.hasAttribute('data-turn')) {
      const by = Number(el.dataset.turn);
      rotate(by ? targetYaw + by * 6 : 0);
      return;
    }
    if (el.hasAttribute('data-pass')) {
      applyPass(Number(el.dataset.pass));
      return;
    }
    if (el.hasAttribute('data-replay') || el.hasAttribute('data-next')) {
      const next = el.hasAttribute('data-next');
      stopPlay();
      choice = null;
      progress = 0;
      if (next) drill = (drill + 1) % possessions.length;
      render(document.activeElement?.matches(':focus-visible') ? '.ar-passlist button' : '');
      return;
    }
    if (el.hasAttribute('data-game')) {
      setGame(U.league.matches.get(Number(el.dataset.game)));
      return;
    }
    if (el.hasAttribute('data-step')) {
      const days = [...new Set(U.season.matches.map((m) => m.date))].sort();
      const day = days[days.indexOf(match.date) + Number(el.dataset.step)];
      if (day) setGame(arenaMatch(U.season.matches, day));
      return;
    }
    const id = el.dataset.spot;
    if (id === 'desk') {
      if (el.tagName.toLowerCase() !== 'a') location.hash = 'match/' + match.id;
      return;
    }
    if (id === 'home' || id === 'away' || el.hasAttribute('data-overview')) {
      locked = true;
      spot = id || 'desk';
      remember();
      const fromMap = el.closest('.ar-pins, .ar-legend') || el.classList.contains('ar-footprint');
      const back = el.hasAttribute('data-overview');
      const keyboard = document.activeElement?.matches(':focus-visible');
      render(keyboard && !fromMap ? (back ? '.ar-sides button' : '.ar-sheet [data-overview]') : '');
      if (fromMap && compact.matches) {
        sheet.scrollIntoView({
          block: 'nearest',
          behavior: reducedMotion.matches ? 'instant' : 'smooth',
        });
      }
    }
  }
  function onChange(e) {
    if (e.target.matches('[data-day]')) setGame(arenaMatch(U.season.matches, e.target.value));
  }
  function down(e) {
    if (!e.isPrimary || e.button !== 0 || e.target.closest('button,a,[data-spot]')) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, start: yaw, active: false };
  }
  function move(e) {
    if (!drag || drag.id !== e.pointerId) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    if (!drag.active) {
      if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 8) {
        drag = null;
        return;
      }
      if (Math.abs(dx) < 7) return;
      drawing.setPointerCapture(e.pointerId);
      drag.active = true;
    }
    rotate(drag.start + (dx / drawing.clientWidth) * 65);
  }
  function up() {
    drag = null;
  }
  function onKey(e) {
    if (e.target !== drawing || !['ArrowLeft', 'ArrowRight', 'Home'].includes(e.key)) return;
    e.preventDefault();
    rotate(e.key === 'Home' ? 0 : targetYaw + (e.key === 'ArrowLeft' ? -6 : 6));
  }
  compact.addEventListener('change', drawCamera);
  host.addEventListener('click', onClick);
  host.addEventListener('change', onChange);
  drawing.addEventListener('pointerdown', down);
  drawing.addEventListener('pointermove', move);
  drawing.addEventListener('pointerup', up);
  drawing.addEventListener('pointercancel', up);
  drawing.addEventListener('lostpointercapture', up);
  drawing.addEventListener('keydown', onKey);
  render();

  function dispose() {
    stopPlay();
    cancelAnimationFrame(orbitFrame);
    compact.removeEventListener('change', drawCamera);
    host.removeEventListener('click', onClick);
    host.removeEventListener('change', onChange);
    drawing.removeEventListener('pointerdown', down);
    drawing.removeEventListener('pointermove', move);
    drawing.removeEventListener('pointerup', up);
    drawing.removeEventListener('pointercancel', up);
    drawing.removeEventListener('lostpointercapture', up);
    drawing.removeEventListener('keydown', onKey);
    poses.clear();
  }
  dispose.snapshot = () => ({ locked, matchId: match?.id, mode, spot, drill, choice, yaw });
  dispose.update = () => {
    match = (locked && U.league.matches.get(match?.id)) || arenaMatch(U.season.matches);
    render();
  };
  dispose.followClock = () => {
    if (locked) return;
    const next = arenaMatch(U.season.matches);
    if (next?.id !== match?.id) {
      match = next;
      render();
    }
  };
  return dispose;
}
