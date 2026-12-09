import * as U from '../src/ui.js';
import { arenaMatch, courtPlayers } from '../src/league.js';
import { icon } from '../src/graphics.js';
import { eveningPanel, benchLabel } from '../src/arena-panel.js';
import {
  createHallCamera,
  HALL_FRAME,
  COURT_SPOTS,
  BOARD_FACE,
  BASE_PITCH,
} from './arena/hall-camera.js';
import { mountHallRenderer } from './arena/hall-renderer.js';
import { mountOrbit } from './arena/orbit.js';

const { t, E } = U;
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
  return `<div class="ar-air" aria-hidden="true"><div class="ar-distant-lines"></div><div class="ar-ball-halo"></div><div class="ar-light-shaft"></div></div><div class="shell ar-shell">
    <header class="ar-header">
      <div><div class="ar-kicker"><i></i>${t('Атырау · Әуесқой баскетбол лигасы 5×5', 'Атырау · Любительская баскетбольная лига 5×5')}</div><h1>${title}</h1></div>
    </header>
    <div class="ar-console">
      <section class="ar-stage" aria-label="${t('Интерактивті алаң', 'Интерактивный паркет')}">
        <div class="ar-brow"><span class="ar-caption">${icon('court', 16)}<span data-caption></span></span>
          <div class="ar-orbit" role="group" aria-label="${t('Алаң көрінісі', 'Ракурс площадки')}">
            <button type="button" data-turn="-1" aria-label="${t('Солға бұру', 'Повернуть зал влево')}" title="${t('Солға бұру', 'Повернуть зал влево')}">${mirror(icon('chev', 15))}</button>
            <button type="button" data-turn="0" aria-label="${t('Бастапқы ракурс', 'Исходный ракурс')}" title="${t('Бастапқы ракурс', 'Исходный ракурс')}">${icon('rotate', 15)}<span aria-hidden="true">360°</span></button>
            <button type="button" data-tilt aria-pressed="false" aria-label="${t('Жоғарыдан қарау', 'Вид сверху')}" title="${t('Жоғарыдан қарау', 'Вид сверху')}">${icon('layers', 15)}</button>
            <button type="button" data-turn="1" aria-label="${t('Оңға бұру', 'Повернуть зал вправо')}" title="${t('Оңға бұру', 'Повернуть зал вправо')}">${icon('chev', 15)}</button>
          </div>
        </div>
        <div class="ar-drawing" tabindex="0" role="group" aria-label="${t('Алаңды сүйреп айналдыр. Бағыттау пернелері ракурсты өзгертеді, Home бастапқы көріністі қайтарады.', 'Тяни, чтобы вращать зал. Стрелки меняют поворот и наклон, Home возвращает исходный вид.')}">
          <div class="ar-model" data-model aria-hidden="true"></div><svg data-surface aria-hidden="true" preserveAspectRatio="xMidYMid meet"><g data-zone></g><g data-guides></g></svg>
          <div class="ar-pins" data-pins></div>
        </div>
        <div class="ar-toolbar"><div class="ar-legend" data-legend></div><span class="ar-courtnote" data-courtnote></span></div>
      </section>
      <aside id="ar-sheet" class="ar-sheet" aria-label="${t('Таңдалған матч туралы ақпарат', 'Информация о выбранном матче')}"></aside>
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
  let spot = saved?.spot || params.get('spot') || 'desk';
  if (!spots.includes(spot)) spot = 'desk';
  let yaw = saved?.yaw || 0,
    pitch = saved?.pitch ?? BASE_PITCH;
  const camera = HALL_FRAME;
  let art,
    sceneFrame = 0;
  const compact = matchMedia('(max-width: 760px)');
  let floorPlayers = [];
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  host.innerHTML = layout();
  const find = (selector) => host.querySelector(selector);
  const drawing = find('.ar-drawing'),
    surface = find('[data-surface]');
  const zoneLayer = find('[data-zone]');
  const pinLayer = find('[data-pins]'),
    sheet = find('#ar-sheet'),
    legend = find('[data-legend]');

  const renderer = mountHallRenderer(find('[data-model]'), () => {
    if (!sceneFrame)
      sceneFrame = requestAnimationFrame(() => {
        sceneFrame = 0;
        drawCamera();
      });
  });
  const removeOrbit = mountOrbit(drawing, find('.ar-orbit'), { yaw, pitch }, (a, b) => {
    yaw = a;
    pitch = b;
    drawCamera();
  });

  function remember() {
    const search = new URLSearchParams();
    if (locked && match) search.set('game', match.id);
    if (spot !== 'desk') search.set('spot', spot);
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
    for (const key of ['day', 'step', 'game', 'spot', 'overview', 'turn']) {
      if (el.hasAttribute('data-' + key))
        return {
          selector: `[data-${key}="${CSS.escape(el.getAttribute('data-' + key))}"]`,
          section: el.closest('.ar-pins, .ar-legend, .ar-sheet, .ar-orbit'),
        };
    }
    if (el.matches('a[href]'))
      return {
        selector: 'a[href="' + CSS.escape(el.getAttribute('href')) + '"]',
        section: el.closest('.ar-pins, .ar-legend, .ar-sheet'),
      };
    return null;
  }

  function drawCamera() {
    art = createHallCamera(yaw, pitch);
    drawing.style.aspectRatio = `${camera[2]} / ${camera[3]}`;
    surface.setAttribute('viewBox', camera.join(' '));
    const tint = (id) => {
      const value = match && U.league.resolve(match[id])?.color;
      return /^#[0-9a-f]{6}$/i.test(value) ? value : null;
    };
    renderer.render(art, camera, {
      score: scoreText(match),
      home: tint('home'),
      away: tint('away'),
    });
    paintZones();
    const w = drawing.clientWidth,
      h = drawing.clientHeight;
    const markers = Array.from(pinLayer.children).map((btn) => {
      const id = btn.dataset.spot;
      const point = id ? COURT_SPOTS[id] : floorPlayers[Number(btn.dataset.athlete)].point;
      const [x, y] = art.project(...point);
      return { btn, id, x, y, dx: 0, dy: 0 };
    });
    // Keep the bench targets distinct even when the sideline is seen end-on.
    const benches = markers.filter((m) => m.id);
    for (let i = 0; i < benches.length; i++)
      for (let j = i + 1; j < benches.length; j++) {
        const a = benches[i],
          b = benches[j];
        const dx = ((b.x - a.x) * w) / camera[2] + b.dx - a.dx,
          dy = ((b.y - a.y) * h) / camera[3] + b.dy - a.dy;
        const length = Math.hypot(dx, dy);
        if (length >= 41) continue;
        const spread = (Math.sqrt(Math.max(0, 41 * 41 - dy * dy)) - Math.abs(dx)) * 0.52;
        const sign = Math.abs(dx) > 1 ? Math.sign(dx) : 1;
        a.dx -= spread * sign;
        b.dx += spread * sign;
      }
    const leaders = [];
    for (const { btn, x, y, dx, dy } of markers) {
      const x2 = x + (dx * camera[2]) / Math.max(w, 1),
        y2 = y + (dy * camera[3]) / Math.max(h, 1);
      btn.style.left = `${(100 * (x2 - camera[0])) / camera[2]}%`;
      btn.style.top = `${(100 * (y2 - camera[1])) / camera[3]}%`;
      if (Math.abs(dx) > 1)
        leaders.push(
          `<line x1="${x}" y1="${y}" x2="${x2}" y2="${y2}" stroke="#dac7a7" stroke-width="1.7"/>`
        );
    }
    find('[data-guides]').innerHTML = leaders.join('');
  }

  function paintZones() {
    if (!match) {
      zoneLayer.replaceChildren();
      return;
    }
    const board = BOARD_FACE.map(([x, z, h]) =>
      art.project(x, z + (art.near[1] < 0 ? -0.33 : 0), h).join(',')
    ).join(' ');
    zoneLayer.innerHTML =
      `<polygon class="ar-board-hit" data-spot="desk" points="${board}" />` +
      spots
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
    const reportPlayers = match && match.status !== 'final';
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
    find('[data-caption]').textContent = match
      ? [
          U.date(match.date, 'short'),
          scoreText(match),
          match.status === 'live' ? 'LIVE ' + periodText(match) : '',
        ]
          .filter(Boolean)
          .join(' · ')
      : '';
    if (match) {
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
    sheet.innerHTML = eveningPanel(match, spot);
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
  function onClick(event) {
    const el = event.target.closest('[data-game],[data-step],[data-spot],[data-overview]');
    if (!el || !host.contains(el)) return;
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
  compact.addEventListener('change', drawCamera);
  host.addEventListener('click', onClick);
  host.addEventListener('change', onChange);
  render();

  function dispose() {
    cancelAnimationFrame(sceneFrame);
    removeOrbit();
    renderer.dispose();
    compact.removeEventListener('change', drawCamera);
    host.removeEventListener('click', onClick);
    host.removeEventListener('change', onChange);
  }
  dispose.snapshot = () => ({ locked, matchId: match?.id, spot, yaw, pitch });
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
