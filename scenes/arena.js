import * as U from '../src/ui.js';
import { arenaMatch, courtPlayers, jerseyNumber } from '../src/league.js';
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
import { courtUniforms } from '../src/kits.js';
import { samplePlay } from './arena/demo-play.js';
import { mountDemoClock } from './arena/demo-clock.js';

const { t, E } = U;
const spots = ['home', 'desk', 'away'];
const mirror = (symbol) => `<span class="ar-mirror">${symbol}</span>`;
const spotIcon = (spot) => (spot === 'desk' ? icon('file', 15) : icon('user', 15));
const spotName = (spot) =>
  spot === 'desk' ? t('Төрешілер үстелі', 'Судейский стол') : benchLabel(spot);
const periodText = (m) => (m.period > 4 ? 'OT' + (m.period - 4) : m.period ? 'Q' + m.period : '');

// Dimension lines are a continuation of the two playing boundaries in the current projection.
function dimensions(camera) {
  const { measures, project } = camera;
  function measure(start, end, label) {
    let [a, b] = [project(...start), project(...end)];
    if (a[0] > b[0]) [a, b] = [b, a];
    const dx = b[0] - a[0], dy = b[1] - a[1], length = Math.hypot(dx, dy);
    const angle = Math.atan2(dy, dx) * 180 / Math.PI;
    const mid = length / 2;
    return `<g transform="translate(${a[0]} ${a[1]}) rotate(${angle})">
      <path d="M-7 0H${mid-23} M${mid+23} 0H${length+7} M-3 5l6-10 M${length-3} 5l6-10"/>
      <text x="${mid}" y="0" text-anchor="middle" dominant-baseline="central">${label}</text></g>`;
  }
  return measure(...measures[0], '28 м') + measure(...measures[1], '15 м');
}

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
    </header>
    <div class="ar-console">
      <section class="ar-stage" aria-label="${t('Интерактивті алаң', 'Интерактивный паркет')}">
        <div class="ar-brow"><span class="ar-caption">${icon('court', 16)}<span data-caption></span></span>
          <div class="ar-orbit" role="group" aria-label="${t('Алаң көрінісі', 'Ракурс площадки')}">
            <button type="button" class="ar-close-view" data-close-view aria-pressed="false" aria-label="${t('Жақын көрініс', 'Крупный план')}" title="${t('Жақын көрініс', 'Крупный план')}">${icon('zoom', 15)}<span class="ar-full-label" aria-hidden="true">${t('Жақын көрініс', 'Крупный план')}</span><span class="ar-short-label" aria-hidden="true">${t('Жақын', 'Крупно')}</span></button>
            <button type="button" data-turn="-1" aria-label="${t('Солға бұру', 'Повернуть зал влево')}" title="${t('Солға бұру', 'Повернуть зал влево')}">${mirror(icon('chev', 15))}</button>
            <button type="button" data-turn="0" aria-label="${t('Бастапқы ракурс', 'Исходный ракурс')}" title="${t('Бастапқы ракурс', 'Исходный ракурс')}">${icon('rotate', 15)}<span aria-hidden="true">360°</span></button>
            <button type="button" data-tilt aria-pressed="false" aria-label="${t('Жоғарыдан қарау', 'Вид сверху')}" title="${t('Жоғарыдан қарау', 'Вид сверху')}">${icon('layers', 15)}</button>
            <button type="button" data-turn="1" aria-label="${t('Оңға бұру', 'Повернуть зал вправо')}" title="${t('Оңға бұру', 'Повернуть зал вправо')}">${icon('chev', 15)}</button>
          </div>
        </div>
        <div class="ar-drawing" tabindex="0" role="group" aria-label="${t('Алаңды сүйреп айналдыр. Бағыттау пернелері ракурсты өзгертеді, Home бастапқы көріністі қайтарады.', 'Тяни, чтобы вращать зал. Стрелки меняют поворот и наклон, Home возвращает исходный вид.')}">
          <svg class="ar-measures" aria-hidden="true" viewBox="${HALL_FRAME.join(' ')}"></svg>
          <div class="ar-model" data-model aria-hidden="true"></div><svg data-surface aria-hidden="true" preserveAspectRatio="xMidYMid meet"><g data-zone></g><g data-guides></g></svg>
          <div class="ar-pins" data-pins></div>
        </div>
        <div class="ar-toolbar"><div class="ar-legend" data-legend></div>
          <button type="button" class="ar-demo" data-demo aria-label="${t('Демо-ойын', 'Демо-игра')}" data-resume="${t('Демо-ойынды жалғастыру', 'Продолжить демо-игру')}" data-pause="${t('Демо-ойынды кідірту', 'Приостановить демо-игру')}">${icon('pause', 13)}${icon('play', 13)}<span class="ar-full-label" aria-hidden="true">${t('Демо-ойын', 'Демо-игра')}</span><span class="ar-short-label" aria-hidden="true">Демо</span></button>
        </div>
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
  let camera = HALL_FRAME;
  let closeView = saved?.closeView ?? false;
  let play = samplePlay(saved?.demo?.seconds ?? 0);
  let closeEnd = Math.sign(play.ball.x) || 1;
  let kits, hallState;
  let art,
    sceneFrame = 0;
  const compact = matchMedia('(max-width: 760px)');
  let playerLinks = [];
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  host.innerHTML = layout();
  const find = (selector) => host.querySelector(selector);
  const drawing = find('.ar-drawing'),
    surface = find('[data-surface]');
  const measures = find('.ar-measures');
  const zoneLayer = find('[data-zone]');
  const pinLayer = find('[data-pins]'),
    sheet = find('#ar-sheet'),
    legend = find('[data-legend]');

  const createRenderer = () => mountHallRenderer(find('[data-model]'), () => {
    if (!sceneFrame)
      sceneFrame = requestAnimationFrame(() => {
        sceneFrame = 0;
        drawCamera();
      });
  });
  let renderer = createRenderer();
  const removeOrbit = mountOrbit(drawing, find('.ar-orbit'), { yaw, pitch }, (a, b) => {
    yaw = a;
    pitch = b;
    drawCamera();
  });

  const zoomButton = find('[data-close-view]');
  function zoom() {
    closeView = !closeView;
    closeEnd = Math.sign(play.ball.x) || 1;
    drawCamera();
  }
  zoomButton.addEventListener('click', zoom);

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
    camera = compact.matches ? art.compactFrame : HALL_FRAME;
    if (closeView) {
      const [cx, cy] = art.project(closeEnd * 6.1, 0, 1.15);
      const width = compact.matches ? 510 : 555;
      const height = width * (compact.matches ? .68 : HALL_FRAME[3] / HALL_FRAME[2]);
      camera = [cx - width / 2, cy - height / 2, width, height];
    }
    zoomButton.setAttribute('aria-pressed', String(closeView));
    measures.innerHTML = closeView || compact.matches ? '' : dimensions(art);
    drawing.style.aspectRatio = `${camera[2]} / ${camera[3]}`;
    surface.setAttribute('viewBox', camera.join(' '));
    paintGame();
    paintZones();
    const w = drawing.clientWidth,
      h = drawing.clientHeight;
    const benches = [...pinLayer.querySelectorAll('.ar-pin')].map((btn) => {
      const id = btn.dataset.spot;
      const [x, y] = art.project(...COURT_SPOTS[id]);
      return { btn, id, x, y, dx: 0, dy: 0 };
    });
    // Keep the bench targets distinct even when the sideline is seen end-on.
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
    for (const { btn, x, y, dx, dy } of benches) {
      const x2 = x + (dx * camera[2]) / Math.max(w, 1),
        y2 = y + (dy * camera[3]) / Math.max(h, 1);
      positionPin(btn, x2, y2);
      if (Math.abs(dx) > 1)
        leaders.push(
          `<line x1="${x}" y1="${y}" x2="${x2}" y2="${y2}" stroke="#716656" stroke-width="1.35"/>`
        );
    }
    find('[data-guides]').innerHTML = leaders.join('');
  }

  function positionPin(button, x, y) {
    const left = (x - camera[0]) / camera[2], top = (y - camera[1]) / camera[3];
    button.hidden = left < 0 || left > 1 || top < 0 || top > 1;
    button.style.left = `${100 * left}%`;
    button.style.top = `${100 * top}%`;
  }
  function paintGame() {
    renderer.render(art, camera, hallState, play, kits);
    for (const link of playerLinks) {
      const player = play.players[Number(link.dataset.athlete)];
      positionPin(link, ...art.project(player.x, player.z, 1.38 + player.jump));
    }
    if (drawing.dataset.play !== play.phase) drawing.dataset.play = play.phase;
  }
  function advance(seconds) {
    play = samplePlay(seconds);
    if (closeView && closeEnd * play.ball.x < -3.8) {
      closeEnd *= -1;
      drawCamera();
    } else paintGame();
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
    const sides = ['home', 'away'];
    const teams = sides.map((side) => match && U.league.resolve(match[side]));
    const lineups = sides.map((side) => match && match.status !== 'final'
      ? courtPlayers(match, U.season, U.league, side) : []);
    kits = courtUniforms(teams, lineups);
    const [home, away] = kits.map(kit => kit.splash ? kit.trim : kit.body);
    hallState = { score: scoreText(match), home, away };
    sides.forEach((side, i) => {
      host.style.setProperty('--arena-' + side, kits[i].body);
      host.style.setProperty('--arena-' + side + '-trim', kits[i].trim);
    });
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
            (id === 'desk' ? spotIcon(id) : icon('jersey', 19)) +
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
      for (const [sideIndex, lineup] of lineups.entries()) {
        const side = sides[sideIndex];
        lineup.forEach((player, i) => {
          const title = `${U.l(player.name)} · ${U.league.side(match[side], U.lang)}`;
          pinLayer.insertAdjacentHTML('beforeend',
            `<a href="#player/${E(encodeURIComponent(player.id))}" class="ar-athlete ${side}" data-athlete="${sideIndex * 5 + i}" aria-label="${E(title)}" title="${E(title)}"><span>${E(jerseyNumber(player))}</span></a>`);
        });
      }
    } else {
      pinLayer.replaceChildren();
      legend.replaceChildren();
    }
    playerLinks = [...pinLayer.querySelectorAll('.ar-athlete')];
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
  const demo = mountDemoClock(drawing, find('[data-demo]'), reducedMotion, saved?.demo, advance);

  function dispose() {
    cancelAnimationFrame(sceneFrame);
    demo.dispose();
    zoomButton.removeEventListener('click', zoom);
    removeOrbit();
    renderer.dispose();
    compact.removeEventListener('change', drawCamera);
    host.removeEventListener('click', onClick);
    host.removeEventListener('change', onChange);
  }
  dispose.snapshot = () => ({ locked, matchId: match?.id, spot, yaw, pitch, closeView, demo: demo.snapshot() });
  dispose.setTheme = () => {
    renderer.dispose();
    renderer = createRenderer();
    drawCamera();
  };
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
