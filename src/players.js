import { E, playerKitNumber, t, l, lang, league, season, roster, head, empty, name, url, teamMark } from './ui.js';
import { localText, teamName } from './league.js';
import { kitColors, primarySample } from './kits.js';
import { icon } from './graphics.js';
import { streetballArt } from './streetball.js';

const positions = {
  PG: ['Доп таратушы', 'Разыгрывающий'],
  SG: ['Шабуылдаушы қорғаушы', 'Атакующий защитник'],
  SF: ['Жеңіл шабуылшы', 'Лёгкий форвард'],
  PF: ['Ауыр шабуылшы', 'Тяжёлый форвард'],
  C: ['Орталық ойыншы', 'Центровой'],
};
const pageSize = 12;
const normalized = (s) => String(s || '').normalize('NFC').toLowerCase().replace(/ё/g, 'е').trim();

function positionKey(value) {
  const key = normalized(localText(value, 'ru') || localText(value, 'kk'));
  return Object.keys(positions).find((code) =>
    [code, ...positions[code]].some((text) => normalized(text) === key)
  ) || key;
}
export function positionLabel(value) {
  const pair = positions[positionKey(value)];
  return pair ? t(...pair) : l(value);
}
export function coachLabel(role) {
  return role === 'head' ? t('Бас жаттықтырушы', 'Главный тренер') : t('Жаттықтырушы', 'Тренер');
}
export function teamRole(player, team) {
  if (!team || !player.id || player.demo) return '';
  const coach = team.coaches?.find(member => member.playerId === player.id);
  return [
    player.id === team.captainPlayerId && t('Капитан', 'Капитан'),
    player.id === team.representativePlayerId && t('Команда өкілі', 'Представитель команды'),
    coach && coachLabel(coach.role),
  ].filter(Boolean).join(' · ');
}

export function playerRole(player, team) {
  return [positionLabel(player.position), teamRole(player, team)].filter(Boolean).join(' · ');
}

export function coachingStaff(team, level = 2) {
  if (!team?.coaches?.length) return '';
  const members = team.coaches.map(coach => {
    const player = coach.playerId && roster.find(p =>
      p.team === team.id && !p.demo && p.id === coach.playerId);
    const fullName = l(player?.name || coach.name);
    if (!fullName) return '';
    return `<div><dt>${E(coachLabel(coach.role))}</dt><dd>${E(fullName)}</dd></div>`;
  }).join('');
  return members ? `<div class="club-staff">
    <h${level}>${t('Жаттықтырушылар', 'Тренерский состав')}</h${level}><dl>${members}</dl>
  </div>` : '';
}

// The standalone club and the selected locker share the same roster panel.
export function mountTeamRoster(panel, teamId) {
  const team = league.teams.get(teamId);
  if (!panel || !team) return;
  const members = new Map(roster.filter(p => p.team === teamId).map(p =>
    ['#player/' + encodeURIComponent(p.id), p]));
  for (const card of panel.querySelectorAll('.team-card')) {
    const player = members.get(card.hash.split('?')[0]);
    if (!player || !teamRole(player, team)) continue;
    const label = card.querySelector('small') || document.createElement('small');
    label.textContent = playerRole(player, team);
    card.querySelector('strong').after(label);
  }
  panel.querySelector('.club-staff')?.remove();
  panel.insertAdjacentHTML('beforeend', coachingStaff(team, panel.closest('#locker-team-info') ? 3 : 2));
}

export function directoryFilters(p) {
  return {
    q: p.get('q') || '', team: p.get('team') || '', position: p.get('position') || '',
    sort: p.get('sort') === 'name' ? 'name' : '', page: p.get('page') || '',
  };
}

const byName = (a, b) => l(a.name).localeCompare(l(b.name), lang) || String(a.id).localeCompare(String(b.id));
// A scoreless appearance still ranks ahead of players waiting for their first game.
const points = player => player.stats?.gp === 0 ? -1 : player.stats?.pts ?? -1;
export const byPoints = (a, b) => points(b) - points(a) || byName(a, b);

function matchingPlayers(filters) {
  const words = normalized(filters.q).split(/\s+/).filter(Boolean);
  return roster.filter((player) => {
    if (filters.team && player.team !== filters.team) return false;
    if (filters.position && positionKey(player.position) !== filters.position) return false;
    const team = league.teams.get(player.team);
    const terms = ['ru', 'kk'].flatMap((locale) => [
      localText(player.name, locale), localText(player.hometown, locale), team && teamName(team, locale),
    ]);
    const text = normalized([...terms, playerKitNumber(player), team?.code, team?.id].join(' '));
    return words.every((word) => text.includes(word));
  }).sort(filters.sort === 'name' ? byName : byPoints);
}

function playerCard(player, filters, mixed) {
  const team = league.teams.get(player.team);
  const club = team ? name(team) : '';
  const city = l(player.hometown);
  const href = url('player/' + encodeURIComponent(player.id), { from: 'players', ...filters });
  const number = E(playerKitNumber(player));
  const kit = primarySample(player.team);
  const role = playerRole(player, team);
  return `<a class="directory-player" data-roster-player="${E(player.id)}" href="${E(href)}" style="--kit:${kitColors.get(player.team) || '#62796f'}${kit ? ';--kit-edge:' + kit.trim : ''}">
    <span class="directory-print">
      ${streetballArt(player)}
      <span class="directory-number${number === '#' ? ' pending' : number.length > 2 ? ' multi' : ''}"><span class="sr">${number === '#' ? t('Нөмірі көрсетілмеген', 'Номер не указан') : t('Ойын нөмірі', 'Игровой номер')} </span>${number}</span>
      ${teamMark(team)}
    </span>
    <span class="directory-player-copy">
      <span class="directory-club">${E(club)}${mixed && player.demo ? ` · ${t('Үлгі', 'Пример')}` : ''}</span>
      <strong>${E(l(player.name))}</strong>
      ${player.stats?.gp ? `<span class="directory-line">${player.stats.pts} ${t('ұп', 'оч')} · ${player.stats.reb} ${t('доп', 'подб')} · ${player.stats.ast} ${t('пас', 'пас')}</span>` : ''}
      ${role ? `<span class="directory-position">${E(role)}</span>` : ''}
      ${city ? `<span class="directory-origin">${icon('pin', 14)}<span class="sr">${t('Туған жері', 'Родной город')} </span>${E(city)}</span>` : ''}
      ${icon('chev', 14)}
    </span></a>`;
}

function listing(p) {
  const filters = directoryFilters(p);
  const matches = matchingPlayers(filters);
  const pages = Math.ceil(matches.length / pageSize);
  const page = Math.max(1, Math.min(pages, Number.parseInt(filters.page, 10) || 1));
  const start = (page - 1) * pageSize;
  const visible = matches.slice(start, start + pageSize);
  filters.page = page > 1 ? String(page) : '';
  const range = `${start + 1}–${start + visible.length}`;
  const count = pages > 1
    ? t(`${matches.length} ойыншының ${range} аралығы`, `Игроки ${range} из ${matches.length}`)
    : `${t('Табылған ойыншылар', 'Игроков найдено')} · ${matches.length}`;
  if (!matches.length) {
    const noRoster = !roster.length;
    return { count: '', html: empty('user',
      noRoster ? t('Өтінімдер күтілуде', 'Ожидаются заявки команд') : t('Ойыншы табылмады', 'Игроков не найдено'),
      noRoster ? t('Командалардың құрамы жарияланған соң осында шығады.', 'Участники появятся после публикации составов.')
        : t('Басқа есімді енгізіңіз немесе сүзгілерді тазалаңыз.', 'Попробуйте другое имя или сбросьте фильтры.')) };
  }
  const mixed = roster.some((player) => !player.demo);
  const cards = visible.map((player) => playerCard(player, filters, mixed)).join('');
  const pager = pages > 1 ? `<nav class="roster-pages" aria-label="${t('Ойыншылар тізімінің беттері', 'Страницы списка игроков')}">
    ${Array.from({ length: pages }, (_, i) => {
      const n = i + 1;
      return `<a href="${E(url('players', { ...filters, page: n === 1 ? '' : n }))}" aria-label="${E(t(n + '-бет', 'Страница ' + n))}"${n === page ? ' aria-current="page"' : ''}>${n}</a>`;
    }).join('')}</nav>` : '';
  return { count, html: `<div class="directory-grid">${cards}</div>${pager}` };
}

function select(label, key, items, value) {
  return `<label class="field"><span>${E(label)}</span><select name="${key}">${items.map(([id, text]) =>
    `<option value="${E(id)}"${value === id ? ' selected' : ''}>${E(text)}</option>`
  ).join('')}</select></label>`;
}

export function playersPage(p) {
  const filters = directoryFilters(p);
  const result = listing(p);
  const clubs = [['', t('Барлығы', 'Все команды')], ...season.teams.map((team) => [team.id, name(team)])];
  const roles = new Map();
  if (filters.position && Object.hasOwn(positions, filters.position)) roles.set(filters.position, t(...positions[filters.position]));
  for (const player of roster) {
    const code = positionKey(player.position);
    if (code && !roles.has(code)) roles.set(code, positionLabel(player.position));
  }
  const demos = roster.some((player) => player.demo);
  const mixed = demos && roster.some((player) => !player.demo);
  const note = mixed
    ? t('«Үлгі» деп белгіленген ойыншылар ойдан шығарылған.', 'Пометкой «Пример» отмечены вымышленные игроки.')
    : t('Қазір сынақ құрамдары көрсетілген. Ойыншылардың есімдері мен өмірбаяндары ойдан шығарылған.',
        'Пока показаны тестовые составы. Имена и биографии игроков вымышлены.');
  return `<div class="shell" id="player-directory">
    ${head(t(season.season + ' маусымы', 'Сезон ' + season.season), t('Лига ойыншылары', 'Игроки лиги'))}
    ${demos ? `<p class="directory-note">${E(note)}</p>` : ''}
    <form class="directory-filters filters" role="search" aria-label="${t('Ойыншыларды іздеу', 'Поиск игроков')}">
      <label class="field directory-search"><span>${t('Іздеу', 'Поиск')}</span>
        <input type="search" name="q" value="${E(filters.q)}" placeholder="${t('Аты-жөні, нөмірі, клубы', 'Имя, номер или клуб')}" autocomplete="off"></label>
      ${select(t('Команда', 'Команда'), 'team', clubs, filters.team)}
      ${roles.size ? select(t('Амплуа', 'Амплуа'), 'position', [['', t('Барлық амплуа', 'Все амплуа')], ...roles], filters.position) : ''}
      ${select(t('Сұрыптау', 'Сортировка'), 'sort', [
        ['', t('Ұпай бойынша', 'По очкам')], ['name', t('Әліпби ретімен', 'По алфавиту')],
      ], filters.sort)}
      <button class="mini-link roster-reset" type="reset"${filters.q || filters.team || filters.position || filters.sort ? '' : ' hidden'}>${t('Тазалау', 'Сбросить')}</button>
    </form>
    <p class="roster-count" tabindex="-1" role="status" aria-live="polite">${E(result.count)}</p>
    <div class="roster-results">${result.html}</div></div>`;
}

export function mountDirectory(root) {
  const form = root.querySelector('form');
  const search = form.elements.q;
  const count = root.querySelector('.roster-count');
  const results = root.querySelector('.roster-results');
  function refresh() {
    const params = new URLSearchParams();
    for (const [key, value] of new FormData(form)) if (value) params.set(key, value);
    history.replaceState(history.state, '', url('players', Object.fromEntries(params)));
    const result = listing(params);
    count.textContent = result.count;
    results.innerHTML = result.html;
    form.querySelector('[type="reset"]').hidden = !params.size;
  }
  function reset(e) {
    e.preventDefault();
    for (const field of [search, ...form.querySelectorAll('select')]) field.value = '';
    refresh();
    search.focus();
  }
  function submit(e) { e.preventDefault(); refresh(); }
  const events = new AbortController();
  const options = { signal: events.signal };
  search.addEventListener('input', refresh, options);
  for (const field of form.querySelectorAll('select')) field.addEventListener('change', refresh, options);
  form.addEventListener('submit', submit, options);
  form.addEventListener('reset', reset, options);
  return () => events.abort();
}
