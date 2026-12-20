import * as U from './ui.js';
import * as V from './views.js';
import { acceptsSeason, currentGameDay, icsFile } from './league.js';
import { icon } from './graphics.js';
import { mountGallery } from './gallery.js';
import { mountLineup } from './lineup.js';
import { pageMotion } from './motion.js';
import { playersPage, mountDirectory, positionLabel, teamRole } from './players.js';
import { kitColors, primarySample } from './kits.js';

const main = document.getElementById('content'),
  mast = document.getElementById('mast'),
  foot = document.getElementById('foot');
let removeMotion = null;
let removeLineup;
let disposed = null,
  renderId = 0,
  previousRoute = '',
  dataSignature = '',
  loading = false;
function readPref(key, otherwise) {
  try {
    return localStorage.getItem('isker-' + key) || otherwise;
  } catch {
    return otherwise;
  }
}
function savePref(key, value) {
  try {
    localStorage.setItem('isker-' + key, value);
  } catch {}
}
const queryLang = new URL(location.href).searchParams.get('lang');
U.setLang(queryLang === 'ru' || queryLang === 'kk' ? queryLang : readPref('lang', 'kk'));
function route() {
  const value = location.hash.slice(1) || 'home';
  const idx = value.indexOf('?');
  let path = idx === -1 ? value : value.slice(0, idx);
  const [page, id] = path.replace(/^\/+|\/+$/g, '').split('/');
  let decoded;
  try {
    decoded = decodeURIComponent(id || '');
  } catch {
    decoded = '';
  }
  const params = new URLSearchParams(idx === -1 ? '' : value.slice(idx + 1));
  if (U.season && (page === 'ticket' || page === 'calendar')) {
    const oldDay = page === 'ticket' ? decoded : params.get('day');
    const day = currentGameDay(U.season.matches, oldDay);
    if (day !== oldDay) {
      if (page === 'ticket') {
        decoded = day;
        path = 'ticket/' + day;
      } else params.set('day', day);
      history.replaceState(history.state, '', location.pathname + location.search + U.url(path, Object.fromEntries(params)));
    }
  }
  // Keep links shared before the seventh participant changed usable.
  const oldClub = page === 'team' && decoded === 'silleno';
  const oldPlayer = page === 'player' && /^demo-silleno-\d+$/.test(decoded);
  const oldFilter = params.get('team') === 'silleno';
  if (oldClub || oldPlayer || oldFilter) {
    if (oldClub) decoded = 'pride';
    if (oldPlayer) decoded = decoded.replace('demo-silleno-', 'demo-pride-');
    if (oldClub || oldPlayer) path = page + '/' + encodeURIComponent(decoded);
    if (oldFilter) params.set('team', 'pride');
    history.replaceState(history.state, '', location.pathname + location.search + U.url(path, Object.fromEntries(params)));
  }
  if (page === 'playbook' || (page === 'home' && params.has('mode'))) {
    params.delete('mode');
    history.replaceState(
      history.state,
      '',
      location.pathname + location.search + U.url('home', Object.fromEntries(params))
    );
    return { page: 'home', id: '', p: params, path: 'home' };
  }
  return {
    page: page || 'home',
    id: decoded,
    p: params,
    path,
  };
}
function navLink(target, label, active) {
  return (
    '<a href="#' +
    target +
    '"' +
    (active === target ? ' aria-current="page"' : '') +
    '>' +
    U.E(label) +
    '</a>'
  );
}
function activeParent(page) {
  return { team: 'teams', player: 'players', match: 'calendar', ticket: 'calendar' }[page] || page;
}
function frame(page) {
  const t = U.t,
    n = V.pageNames(),
    active = activeParent(page),
    dark = document.documentElement.dataset.theme === 'dark';
  const brand =
    '<a class="brand" href="#home" aria-label="ISKER Cup · ' +
    n.home +
    '"><svg viewBox="0 0 812 200" fill="currentColor" fill-rule="evenodd" aria-hidden="true">' +
    '<use class="brand-ball" href="/assets/isker-cup.svg#emblem"/>' +
    '<use class="brand-name" href="/assets/isker-cup.svg#name"/>' +
    '<use class="brand-city" href="/assets/isker-cup.svg#city"/></svg></a>';
  const nav = ['calendar', 'teams', 'players', 'standings', 'playoffs', 'media', 'about']
    .map((k) => navLink(k, n[k], active))
    .join('');
  mast.innerHTML =
    '<div class="shell mast-row">' +
    brand +
    '<nav id="global-nav" aria-label="' +
    t('Негізгі мәзір', 'Главное меню') +
    '">' +
    nav +
    '</nav><div class="nav-tools"><div class="lang-switch" role="group" aria-label="' +
    t('Тіл', 'Язык') +
    '">' +
    ['kk', 'ru']
      .map(
        (k) =>
          '<button type="button" lang="' +
          k +
          '" data-lang="' +
          k +
          '" aria-pressed="' +
          (U.lang === k) +
          '">' +
          (k === 'kk' ? 'ҚАЗ' : 'РУС') +
          '</button>'
      )
      .join('') +
    '</div><button type="button" class="iconbtn" data-theme aria-pressed="' +
    dark +
    '" aria-label="' +
    t('Түнгі тақырып', 'Тёмная тема') +
    '">' +
    icon(dark ? 'sun' : 'moon', 19) +
    '</button><button type="button" class="iconbtn mobile-menu" data-menu aria-controls="global-nav" aria-expanded="false" aria-label="' +
    t('Мәзір', 'Меню') +
    '">' +
    icon('menu') +
    '</button></div></div>';
  foot.innerHTML =
    '<div class="shell footer-row">' +
    brand +
    '<div><b>' +
    t('Атырау, Қазақстан', 'Атырау, Казахстан') +
    '</b><small>' +
    t('Әуесқой баскетбол лигасы · 2026/27', 'Любительская баскетбольная лига · 2026/27') +
    '</small></div><nav>' +
    navLink('about', t('Ереже және байланыс', 'Регламент и контакты'), active) +
    navLink('media', n.media, active) +
    '</nav></div>';
  document.getElementById('skip').textContent = t('Мазмұнға өту', 'Перейти к содержанию');
}
function localizedMatch(m) {
  return {
    ...m,
    home: U.league.side(m.home, U.lang),
    away: U.league.side(m.away, U.lang),
    quarters: m.quarters || [],
    events: m.events || [],
  };
}
async function mount(page, id, token, p, savedArena) {
  const options = { lang: U.lang };
  let module,
    fn,
    args = options,
    keepMarkup = false,
    element;
  if (page === 'home') {
    element = 'arena';
    module = await import('../scenes/arena.js');
    fn = module.mountArena;
    args = { params: p, saved: savedArena };
  }
  if (page === 'calendar' && window.matchMedia('(min-width: 761px)').matches) {
    const filters = main.querySelector('.schedule-filters');
    if (filters) filters.open = true;
  }
  if (page === 'players') {
    element = 'player-directory';
    keepMarkup = true;
    fn = mountDirectory;
  }
  if (page === 'teams' || page === 'team') {
    element = page === 'teams' ? 'locker-explorer' : 'locker-profile';
    if (!document.getElementById(element)) return;
    keepMarkup = true;
    module = await import('../scenes/lockers.js');
    fn = page === 'teams' ? module.mountLockerDirectory : module.mountLockerProfile;
    if (page === 'teams') {
      args = { ...options, renderProfile: (teamId) => V.teamInfo(U.league.teams.get(teamId), true) };
    }
  }
  if (page === 'playoffs') {
    element = 'trophy';
    module = await import('../scenes/trophy.js');
    fn = module.mountTrophy;
    const final = U.season.matches.find((m) => m.stage === 'final');
    args = {
      ...options,
      final: final && {
        id: final.id, time: final.time,
        date: U.date(final.date), weekday: U.date(final.date, 'weekday'),
      },
      teams: U.season.teams.map(U.assetTeam),
      onTeam: (id) => {
        const details = document.getElementById('cup-path');
        if (details) details.innerHTML = V.cupPath(id);
        for (const link of main.querySelectorAll('[data-game-id]')) {
          const m = U.league.matches.get(Number(link.dataset.gameId));
          link.classList.toggle(
            'team-route',
            Boolean(id) && [m.home, m.away].some((key) => U.league.resolve(key)?.id === id)
          );
        }
      },
    };
  }
  if (page === 'match') {
    const m = U.league.matches.get(Number(id));
    if (!m) return;
    element = 'desk';
    module = await import('../scenes/desk.js');
    fn = module.mountDesk;
    args = { ...options, match: localizedMatch(m), openProtocol: p.get('protocol') === '1' };
  }
  if (page === 'media' && main.querySelector('#gallery')) {
    element = 'gallery';
    keepMarkup = true;
    fn = mountGallery;
  }
  if (page === 'ticket' || (page === 'media' && main.querySelector('#ticket'))) {
    const day = page === 'ticket' ? id : main.querySelector('[data-filter="day"]').value;
    const games = U.season.matches.filter((m) => m.date === day);
    if (!games.length) return;
    element = 'ticket';
    module = await import('../scenes/ticket.js');
    fn = module.mountTicket;
    args = {
      ...options,
      date: day,
      dateText: U.date(day, 'full'),
      games: games.map((m) => ({ ...localizedMatch(m), stage: U.stage(m.stage, m.stageNo) })),
      onMatch: (n) => (location.hash = 'match/' + n),
      onShare: () => U.sharePage('ISKER Cup · ' + U.date(day), '#ticket/' + day),
      onCalendar: () =>
        U.saveFile(
          icsFile(games, U.league, U.lang),
          'text/calendar;charset=utf-8',
          'ISKER-Cup-' + day + '.ics'
        ),
    };
  }
  if (page === 'player' || (page === 'media' && main.querySelector('#player'))) {
    const playerId = page === 'player' ? id : main.querySelector('[data-filter="player"]').value;
    const player = U.roster.find(x => x.id === playerId);
    if (!player) return;
    element = 'player';
    module = await import('../scenes/player.js');
    fn = module.mountPlayer;
    const team = player && U.league.teams.get(player.team);
    args = {
      ...options,
      inProfile: page === 'player',
      player: { ...player, position: positionLabel(player.position), role: teamRole(player, team) },
      teamName: team ? U.name(team) : '',
      teamColor: team && (kitColors.get(team.id) || team.color),
      kit: team && primarySample(team.id),
    };
  }
  if (token !== renderId || !fn) return;
  const region = document.getElementById(element);
  if (region) {
    if (!keepMarkup) region.replaceChildren();
    disposed = fn(region, args);
  }
}
function render({ reason = 'route' } = {}) {
  if (!U.season) return;
  const r = route(),
    token = ++renderId,
    keepFilter = document.activeElement?.dataset?.filter;
  const angle = r.page === 'playoffs' && main.querySelector('#bracket-angle')?.getAttribute('aria-pressed') === 'true';
  const savedArena = r.page === 'home' && reason === 'lang' ? disposed?.snapshot?.() : null;
  if (disposed) disposed();
  removeMotion?.();
  removeLineup?.();
  removeLineup = null;
  removeMotion = null;
  disposed = null;
  const lookup = {
    home: V.home,
    calendar: () => V.calendar(r.p),
    standings: () => V.standings(r.p),
    teams: () => V.teams(r.p.get('team')),
    players: () => playersPage(r.p),
    team: () => V.teamPage(r.id),
    match: () => V.matchPage(r.id),
    ticket: () => V.ticketPage(r.id),
    playoffs: () => V.playoffs(r.p),
    media: () => V.media(r.p),
    player: () => V.playerPage(r.id, r.p),
    about: V.about,
  };
  frame(r.page);
  main.innerHTML = (lookup[r.page] || V.notFound)();
  if (angle) {
    main.querySelector('#bracket-angle')?.setAttribute('aria-pressed', 'true');
    main.querySelector('.bracket-frame')?.classList.add('dimensional');
  }
  main.className = r.page === 'home' ? 'home' : 'inner-page';
  const title = main.querySelector('h1')?.textContent.trim();
  document.title =
    r.page === 'home'
      ? 'ISKER Cup 5×5 · Атырау'
      : (title || V.pageNames()[r.page] || 'ISKER Cup') + ' · ISKER Cup 5×5';
  const restoreClub = reason === 'route' && previousRoute === 'teams' && history.state?.lineupClub;
  mount(r.page, r.id, token, r.p, savedArena)
    .catch((err) => {
      if (token !== renderId) return;
      console.error('Scene unavailable', err);
      const region = main.querySelector('#arena,#trophy,#desk,#locker-directory,#locker-profile,#ticket,#player');
      if (region && !region.children.length)
        region.innerHTML = U.empty(
          'grid',
          U.t('Көріністі қайта жүктеңіз', 'Обновите сцену'),
          U.t('Бетті жаңартыңыз.', 'Перезагрузите страницу.')
        );
    })
    .finally(() => {
      if (token !== renderId) return;
      removeMotion = pageMotion(main);
      if (r.page === 'home') {
        removeLineup = mountLineup(main, restoreClub);
        if (r.p.get('section') === 'teams' && !restoreClub && ['first', 'route'].includes(reason))
          main.querySelector('.lineup').scrollIntoView({ block: 'start', behavior: 'instant' });
      }
    });
  const lockerPanel = r.page === 'teams' && main.querySelector('#locker-team-info:not([hidden])');
  if (lockerPanel && previousRoute && !previousRoute.startsWith('team/') && reason === 'route') {
    lockerPanel.focus({ preventScroll: true });
    lockerPanel.scrollIntoView({ block: 'start', behavior: 'instant' });
  } else if (r.page === 'teams' && previousRoute === r.path && reason === 'route') {
    main.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: 'instant' });
  } else if (previousRoute && previousRoute !== r.path && reason === 'route') {
    window.scrollTo({ top: 0, behavior: 'instant' });
    const backToKit = r.page === 'teams' && previousRoute.startsWith('team/') && r.p.get('team');
    let origin = backToKit && main.querySelector('.locker-choice[data-team="' + CSS.escape(backToKit) + '"]');
    if (r.page === 'players' && previousRoute.startsWith('player/')) {
      origin = Array.from(main.querySelectorAll('[data-roster-player]')).find(
        (card) => 'player/' + encodeURIComponent(card.dataset.rosterPlayer) === previousRoute
      );
    }
    if (origin) {
      origin.focus({ preventScroll: true });
      origin.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    } else main.focus({ preventScroll: true });
  } else if (r.page === 'players' && previousRoute === r.path && reason === 'route') {
    const count = main.querySelector('.roster-count');
    count.focus({ preventScroll: true });
    count.scrollIntoView({ block: 'start', behavior: 'instant' });
  } else if (keepFilter && reason === 'route')
    main
      .querySelector('[data-filter="' + CSS.escape(keepFilter) + '"]')
      ?.focus({ preventScroll: true });
  previousRoute = r.path;
}
function closeMenu() {
  mast.removeAttribute('data-open');
  const btn = mast.querySelector('[data-menu]');
  if (btn) {
    btn.setAttribute('aria-expanded', 'false');
    btn.innerHTML = icon('menu');
  }
}
mast.addEventListener('click', (e) => {
  const langButton = e.target.closest('[data-lang]');
  if (langButton) {
    const value = langButton.dataset.lang;
    U.setLang(value);
    savePref('lang', value);
    const u = new URL(location.href);
    u.searchParams.set('lang', value);
    history.replaceState(null, '', u);
    render({ reason: 'lang' });
    mast.querySelector('[data-lang="' + value + '"]')?.focus({ preventScroll: true });
    return;
  }
  if (e.target.closest('button[data-theme]')) {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    document.querySelector('meta[name="theme-color"]').content = getComputedStyle(document.documentElement)
      .getPropertyValue('--paper').trim();
    savePref('theme', next);
    disposed?.setTheme?.();
    frame(route().page);
    mast.querySelector('[data-theme]')?.focus({ preventScroll: true });
    return;
  }
  const button = e.target.closest('[data-menu]');
  if (button) {
    const open = !mast.hasAttribute('data-open');
    mast.toggleAttribute('data-open', open);
    button.setAttribute('aria-expanded', String(open));
    button.innerHTML = icon(open ? 'close' : 'menu');
    return;
  }
  if (e.target.closest('a')) closeMenu();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && mast.hasAttribute('data-open')) {
    closeMenu();
    mast.querySelector('[data-menu]')?.focus();
  }
});
document.getElementById('skip').addEventListener('click', (e) => {
  e.preventDefault();
  main.focus();
});
main.addEventListener('click', (e) => {
  const button = e.target.closest('#bracket-angle');
  if (!button) return;
  const frame = main.querySelector('.bracket-frame');
  button.setAttribute('aria-pressed', String(frame.classList.toggle('dimensional')));
});
main.addEventListener('change', (e) => {
  const key = e.target.dataset.filter;
  if (!key) return;
  const r = route();
  if (key === 'ticket') {
    location.hash = 'ticket/' + e.target.value;
    return;
  }
  const p = r.p;
  if (e.target.value) p.set(key, e.target.value);
  else p.delete(key);
  location.hash = r.path + (p.size ? '?' + p : '');
});
async function refresh(initial = false) {
  if (loading || (document.hidden && !initial)) return;
  loading = true;
  try {
    const endpoint = initial ? '/data/season.json' : '/api/season?window=' + Math.floor(Date.now() / 30000);
    const res = await fetch(endpoint, { cache: 'no-store' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    if (!acceptsSeason(U.season, data)) {
      if (route().page === 'home') disposed?.followClock?.();
      return;
    }
    const signature = JSON.stringify(data);
    if (signature === dataSignature) {
      if (route().page === 'home') disposed?.followClock?.();
      return;
    }
    const previous = U.season;
    U.setData(data);
    dataSignature = signature;
    const r = route();
    if (previous && r.page === 'home' && disposed?.update &&
        JSON.stringify(previous.matches.filter(m => m.status === 'final')) ===
        JSON.stringify(data.matches.filter(m => m.status === 'final'))) {
      disposed.update();
      return;
    }
    if (
      previous &&
      r.page === 'match' &&
      disposed?.update &&
      JSON.stringify(previous.matches.find(m => m.id === +r.id)?.boxscore) ===
        JSON.stringify(U.league.matches.get(+r.id)?.boxscore) &&
      JSON.stringify(previous.draw) === JSON.stringify(data.draw) &&
      JSON.stringify(previous.officialOrder) === JSON.stringify(data.officialOrder)
    ) {
      const m = U.league.matches.get(Number(r.id));
      const title = main.querySelector('h1');
      if (
        m &&
        title &&
        title.textContent === U.league.side(m.home, U.lang) + ' — ' + U.league.side(m.away, U.lang)
      ) {
        disposed.update(localizedMatch(m));
        return;
      }
    }
    render({ reason: initial ? 'first' : 'data' });
  } catch (error) {
    if (!U.season) {
      frame('home');
      main.innerHTML =
        '<div class="shell initial"><h1>ISKER Cup 5×5</h1><p>' +
        U.t('Маусым деректері жүктелмеді.', 'Не удалось загрузить данные сезона.') +
        '</p><button class="btn primary" id="retry">' +
        U.t('Қайта жүктеу', 'Попробовать ещё раз') +
        '</button></div>';
      main.querySelector('#retry').onclick = () => refresh(true);
    }
  } finally {
    loading = false;
  }
}
window.addEventListener('hashchange', () => render());
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) refresh();
});
setInterval(() => refresh(), 30000);
refresh(true);
