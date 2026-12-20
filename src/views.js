import {
  season as S,
  league as L,
  roster as directoryRoster,
  lang,
  t,
  E,
  l,
  date,
  stage,
  name,
  link,
  head,
  back,
  teamMark,
  empty,
  matchRow,
  groupRows,
  selectField,
  assetTeam,
  publicUrl,
  status,
  scoreLabel,
  url,
} from './ui.js';
import { arenaMatch, nextMatchesFor, STAGES, teamType, isRegular, finalScore, jerseyNumber } from './league.js';
import { icon, wordmark } from './graphics.js';
import { kitColors, kitDirectory, lockerProfile } from './kits.js';
import { gallery } from './gallery.js';
import { latestResults, gameBox, playerGames } from './boxscore.js';
import { lineup, matchPoster } from './lineup.js';
import { directoryArt } from './streetball.js';
import { byPoints, directoryFilters, positionLabel } from './players.js';
const listDays = () => [...new Set(S.matches.map((m) => m.date))];
const shell = (x) => '<div class="shell">' + x + '</div>';
const block = (title, action = '', level = 2) =>
  `<div class="block-head"><h${level}>${E(title)}</h${level}>${action}</div>`;
export const pageNames = () => ({
  home: t('Басты бет', 'Главная'),
  calendar: t('Күнтізбе', 'Календарь'),
  teams: t('Командалар', 'Команды'),
  players: t('Ойыншылар', 'Игроки'),
  standings: t('Кесте', 'Таблица'),
  playoffs: t('Плей-офф', 'Плей-офф'),
  media: t('Медиа', 'Медиа'),
  about: t('Лига туралы', 'О лиге'),
  ticket: t('Афиша', 'Афиша дня'),
  match: t('Матч орталығы', 'Матч-центр'),
});
const external = (href, label, cl = 'quiet') =>
  publicUrl(href)
    ? '<a class="' +
      cl +
      '" href="' +
      E(publicUrl(href)) +
      '" target="_blank" rel="noopener noreferrer">' +
      E(label) +
      '</a>'
    : '';
function partners() {
  const items = [
    ['isker', 'ISKER', 'https://isker-group.com/ru'],
    ['supros', 'SUPROS', 'https://supros.kz/'],
    ['yeta', 'YETA', 'https://yeta.global/'],
    ['barsy', 'BC Barsy', 'https://barsy-atyrau.vercel.app/'],
  ];
  return (
    '<section class="partners">' +
    block(t('Лига серіктестері', 'Партнёры лиги')) +
    '<div class="partner-row">' +
    items
      .map(
        ([id, n, url]) =>
          '<a href="' +
          url +
          '" target="_blank" rel="noopener noreferrer" aria-label="' +
          E(n) +
          '"><img loading="lazy" src="/assets/brands/' +
          id +
          '.webp" alt="' +
          E(n) +
          '"></a>'
      )
      .join('') +
    '</div></section>'
  );
}
function directorySummary() {
  const clubs = S.teams.length;
  const players = directoryRoster.length;
  if (lang === 'kk') return `${clubs} команда · ${players} ойыншы`;
  const plural = new Intl.PluralRules('ru');
  const label = (n, one, few, many) => ({one, few, many})[plural.select(n)];
  return `${clubs} ${label(clubs, 'команда', 'команды', 'команд')} · ${players} ${label(players, 'игрок', 'игрока', 'игроков')}`;
}

export function home() {
  const opening = arenaMatch(S.matches);
  const final = S.matches.find((m) => m.stage === 'final');
  const playoffsCount = S.matches.filter(m => !isRegular(m)).length;
  const cupDate = final
    ? `<p>${t('Финал', 'Финал')} <span aria-hidden="true">·</span> <time datetime="${E(final.date)}">${E(date(final.date))}</time></p>`
    : '';
  return (
    '<section id="arena" class="arena"><div class="shell ar-fallback"><p>' +
    t('Атырау · Әуесқой баскетбол лигасы', 'Атырау · Любительская баскетбольная лига') +
    '</p><h1>ISKER CUP 5×5</h1>' +
    (opening
      ? link(
          '#match/' + opening.id,
          date(opening.date) + ' · ' + opening.time,
          'btn primary',
          'clock'
        )
      : '') +
    link('#calendar', t('Ойын күнтізбесі', 'Календарь матчей'), 'ar-fallback-link', 'calendar') +
    '</div></section>' +
    '<div class="home-below">' +
    shell(
      latestResults() +
      lineup() +
      '<section class="home-section league-routes">' +
        '<div class="league-gallery">' +
        `<a class="league-tile tile-players" href="#players">
          <div class="league-tile-copy">
            <span class="league-tile-meta">${directorySummary()}</span>
            <div><h3>${pageNames().players}</h3><p>${t('Аты-жөні немесе нөмірі бойынша іздеу', 'Поиск по имени или номеру')}</p></div>
          </div>
          <span class="league-tile-art">${directoryArt()}</span>
        </a>
        <a class="league-tile tile-cup" href="#playoffs">
          <div class="league-tile-copy">
            <span class="league-tile-meta">${t('Плей-офф', 'Плей-офф')} · ${playoffsCount} ${t('матч', 'матчей')}</span>
            <div><h3>${t('Кубокқа жол', 'Путь к кубку')}</h3>${cupDate}</div>
          </div>
          <img class="league-tile-art" src="/assets/arena/finals-print.svg" width="320" height="320" loading="lazy" alt="">
        </a>` +
        '</div></section>' +
        partners()
    ) +
    '</div>'
  );
}
export function calendar(p) {
  const filter = {
    stage: p.get('stage') || '',
    day: p.get('day') || '',
    team: p.get('team') || '',
  };
  const list = S.matches.filter(
    (m) =>
      (!filter.stage ||
        filter.stage === m.stage ||
        (filter.stage === 'reg' && isRegular(m)) ||
        (filter.stage === 'po' && !isRegular(m))) &&
      (!filter.day || filter.day === m.date) &&
      (!filter.team || [m.home, m.away].some((key) => L.resolve(key)?.id === filter.team))
  );
  const all = (label) => [['', label]];
  const row =
    selectField(
      'stage',
      t('Кезең', 'Стадия'),
      [
        ...all(t('Барлық кезеңдер', 'Все стадии')),
        ['reg', t('Тұрақты маусым', 'Регулярный сезон')],
        ...STAGES.filter((x) => x.startsWith('r')).map((x) => [x, stage(x)]),
        ['po', 'Плей-офф'],
        ...STAGES.filter((x) => !x.startsWith('r')).map((x) => [x, stage(x)]),
      ],
      filter.stage
    ) +
    selectField(
      'day',
      t('Ойын күні', 'Игровой день'),
      [...all(t('Барлық күндер', 'Все дни')), ...listDays().map((d) => [d, date(d)])],
      filter.day
    ) +
    selectField(
      'team',
      t('Команда', 'Команда'),
      [...all(t('Барлық командалар', 'Все команды')), ...S.teams.map((x) => [x.id, name(x)])],
      filter.team
    );
  const desc = t(
    'Сенбі және жексенбі · Атырау уақыты',
    'Суббота и воскресенье · Время Атырау'
  );
  return shell(
    head(t('2026/27 маусымы', 'Сезон 2026/27'), t('Ойын күнтізбесі', 'Календарь матчей'), desc) +
      `<details class="schedule-filters"${Object.values(filter).some(Boolean) ? ' open' : ''}>
        <summary>${icon('calendar', 16)}${t('Кезең, күн, команда', 'Стадия, дата, команда')}${icon('chev', 15)}</summary>
        <div class="filters">${row}</div>
      </details><div class="list-meta"><b>` +
      t('Ойын саны', 'Матчей') +
      ' · ' +
      list.length +
      '</b>' +
      (Object.values(filter).some(Boolean)
        ? link('#calendar', t('Сүзгіні тазалау', 'Сбросить фильтры'), 'mini-link')
        : '') +
      '</div>' +
      (!Object.keys(S.draw).length
        ? '<p class="note">' +
          t(
            'Командалардың нөмірлері жеребе тартылғаннан кейін бекітіледі.',
            'Номера команд определит предстартовая жеребьёвка.'
          ) +
          '</p>'
        : '') +
      (list.length
        ? groupRows(list)
        : empty(
            'calendar',
            t('Ойын табылмады', 'Матчей пока нет'),
            filter.team && !Object.values(S.draw).includes(filter.team)
              ? t(
                  'Команда жеребеден кейін күнтізбеге қосылады.',
                  'Матчи этой команды появятся после жеребьёвки.'
                )
              : t('Басқа кезеңді немесе күнді таңдаңыз.', 'Выберите другую стадию или дату.')
          )) +
      '<p class="footnote">' +
      t('Жаңа жылдық үзіліс', 'Новогодняя пауза') +
      ' · 01.01–08.01.2027</p>'
  );
}
export function teams(selected) {
  const team = L.teams.get(selected);
  return shell(
    head(
      t('2026/27 маусымы · 7 команда', 'Сезон 2026/27 · 7 команд'),
      t('Киім бөлмесі', 'Раздевалка команд'),
      t('Команданың жейдесін, құрамын және матчтарын көру үшін шкафты ашыңыз.', 'Откройте шкафчик, чтобы посмотреть форму, состав и расписание команды.')
    ) + `<div id="locker-explorer">${kitDirectory(S.teams.map(assetTeam), lang, selected)}
      <section id="locker-team-info" tabindex="-1" aria-labelledby="locker-team-name" data-team="${E(team?.id)}"${team ? '' : ' hidden'}>${team ? teamInfo(team, true) : ''}</section></div>`
  );
}
export function teamPage(id) {
  const team = L.teams.get(id);
  return team ? shell(teamInfo(team)) : notFound();
}
export function teamInfo(team, inLockerRoom = false) {
  const id = team.id;
  const games = nextMatchesFor(id, S, L),
    roster = directoryRoster.filter((p) => p.team === id),
    r = L.standings().find((row) => row.team.id === id);
  const rounds = new Set(games.filter(isRegular).map(m => m.stage));
  const bye = rounds.size === 6 && STAGES.find(key => /^r[1-7]$/.test(key) && !rounds.has(key));
  const hasKit = kitColors.has(id);
  const heading = inLockerRoom ? 'h2' : 'h1';
  const subsection = inLockerRoom ? 3 : 2;
  const header = `<header class="team-profile">${teamMark(team, 'profile')}<div>
    <span class="kicker">${E(teamType(team.type, lang))}</span><${heading}${inLockerRoom ? ' id="locker-team-name"' : ''}>${E(name(team))}</${heading}>
    ${external(team.url, t('Команда сайты', 'Сайт команды'), 'mini-link')}</div></header>`;
  const metrics =
    '<div class="metrics">' +
    [
      [r.gp, t('Ойын', 'Игры')],
      [r.w, t('Жеңіс', 'Победы')],
      [r.l, t('Жеңіліс', 'Поражения')],
      [r.pts, t('Турнирлік ұпай', 'Турнирные очки')],
    ]
      .map(([value, label]) => `<div><strong>${value}</strong><span>${E(label)}</span></div>`)
      .join('') +
    '</div>';
  const players =
    '<section class="section club-roster">' +
    block(
      roster.some((p) => p.demo) ? t('Сынақ құрамы', 'Тестовый состав') : t('Маусым құрамы', 'Заявка на сезон'),
      link(url('players', { team: id }), t('Ойыншылар каталогы', 'Каталог игроков'), 'mini-link'),
      subsection
    ) +
    (roster.length
      ? '<div class="roster club-player-list">' +
        roster
          .map((player) => {
            const role = [
              positionLabel(player.position),
              player.id === team.representativePlayerId && t('Команда өкілі', 'Представитель команды'),
            ].filter(Boolean).join(' · ');
            return `<a class="team-card" href="${E(url('player/' + encodeURIComponent(player.id), { from: inLockerRoom ? 'locker' : '' }))}">
              <b class="club-player-number">${E(jerseyNumber(player, '№ '))}</b>
              <span><strong>${E(l(player.name))}</strong>${role ? `<small>${E(role)}</small>` : ''}</span></a>`;
          })
          .join('') +
        '</div>'
      : empty(
          'user',
          t('Өтінім күтілуде', 'Состав ожидается'),
          t(
            'Тіркелгеннен кейін ойыншылардың нөмірлері мен профильдері осында болады.',
            'Состав команды пока не опубликован.'
          )
        )) +
    '</section>';
  const gallery = hasKit ? lockerProfile(assetTeam(team), lang) : '';
  const overview = hasKit
    ? `<div class="club-overview">${header}${metrics}${gallery}${players}</div>`
    : header + metrics + players;
  return (
    back(url('teams', { team: id }), t('Барлық командалар', 'Все команды')) +
      overview +
      '<section class="section">' +
      block(t('Команда ойындары', 'Матчи команды'), '', subsection) +
      (bye ? '<p class="note">' + t(stage(bye) + 'да команда демалады.', 'Команда пропускает ' + stage(bye) + '.') + '</p>' : '') +
      (games.length
        ? groupRows(games)
        : empty(
            'calendar',
            t('Жеребе күтілуде', 'Ожидается жеребьёвка'),
            t('Маусым күндері жалпы күнтізбеде бар.', 'Все игровые даты уже доступны в календаре.')
          )) +
      link('#calendar', t('Күнтізбеге өту', 'В календарь'), 'mini-link') +
      '</section>'
  );
}
export function matchPage(id) {
  const m = L.matches.get(Number(id));
  if (!m) return notFound();
  const kicker = stage(m.stage, m.stageNo) + ' · ' + t('Ойын', 'Матч') + ' ' + String(m.id).padStart(2, '0');
  const when = date(m.date, 'full') + ' · ' + m.time + ' · ' + t('Атырау уақыты', 'время Атырау');
  const poster = matchPoster(L.resolve(m.home), L.resolve(m.away), kicker, when);
  return shell(
    back('#calendar', t('Күнтізбеге', 'К календарю')) +
      (poster || head(kicker, L.side(m.home, lang) + ' — ' + L.side(m.away, lang), when)) +
      '<div id="desk"></div>' + gameBox(m) + '<div class="related">' +
      (S.media.some(a => a.match === m.id && a.photos?.length)
        ? link('#media?tab=photo&game=' + m.id, t('Матч фотолары', 'Фото матча'), 'btn secondary', 'photo') : '') +
      external(m.broadcastUrl, t('Тікелей эфир', 'Трансляция'), 'btn secondary') +
      external(
        m.protocolUrl,
        t('Матчтың ресми хаттамасы', 'Официальный протокол'),
        'btn secondary'
      ) +
      link('#ticket/' + m.date, t('Афиша', 'Афиша дня'), 'btn primary', 'ticket') +
      link(
        isRegular(m) ? '#standings' : '#playoffs',
        isRegular(m) ? t('Турнир кестесі', 'Турнирная таблица') : 'Плей-офф',
        'btn secondary',
        'layers'
      ) +
      '</div>'
  );
}
export function ticketPage(id) {
  const games = S.matches.filter((m) => m.date === id);
  if (!games.length) return notFound();
  return shell(
    back('#calendar', t('Күнтізбеге', 'К календарю')) +
      head('ISKER Cup · 5×5', t('Ойын күнінің афишасы', 'Афиша дня')) +
      '<div id="ticket"></div><div class="day-chooser">' +
      selectField(
        'ticket',
        t('Ойын күні', 'Игровой день'),
        listDays().map((d) => [d, date(d)]),
        id
      ) +
      '</div>'
  );
}
export function playoffs(p = new URLSearchParams()) {
  const games = S.matches.filter(m => !isRegular(m));
  const seeds = [...new Set(games.flatMap(m => [m.home, m.away]).filter(k => /^r\d+$/.test(k)))]
    .sort((a,b) => Number(a.slice(1)) - Number(b.slice(1)));
  const seed = seeds.includes(p.get('path')) ? p.get('path') : '';
  const route = new Map();
  // Trace the winning slot through the draw, including a first-round bye.
  let source = seed;
  while (source) {
    const next = games.find(m => m.home === source || m.away === source);
    if (!next || route.has(next)) break;
    route.set(next, source);
    source = 'w' + next.id;
  }
  const labels = [...route.keys()].map(m => stage(m.stage, m.stageNo));
  const field = selectField('path', t('Маусымдағы орны', 'Место в регулярном сезоне'), [
    ['', t('Барлық орындар', 'Все места')],
    ...seeds.map(k => {
      const place = t(k.slice(1) + '-орын', k.slice(1) + '-е место');
      return [k, place + (L.resolve(k) ? ' · ' + L.side(k, lang) : '')];
    }),
  ], seed);
  function bc(m) {
    return (
      '<a class="bracket-game" data-game-id="' +
      m.id +
      '" href="#match/' + m.id + '"' +
      (route.has(m) ? ' data-on-path' : '') + '><div>' +
      (m.stageNo ? '№' + m.stageNo + ' · ' : '') +
      E(date(m.date, 'short')) +
      ' · ' +
      m.time +
      '</div>' +
      [m.home, m.away]
        .map(
          (k, i) =>
            (route.get(m) === k ? '<p class="winning-slot"><span>' : '<p><span>') + E(L.side(k, lang)) + '</span><b>' + E(m.score?.[i] ?? '—') + '</b></p>'
        )
        .join('') +
      '</a>'
    );
  }
  const inStage = key => games.filter(m => m.stage === key);
  const col = key =>
    '<div class="bracket-col"><h3>' +
    E(stage(key)) +
    '</h3><div>' +
    inStage(key).map(bc).join('') +
    '</div></div>';
  return shell(
    head(
      [games[0], games.at(-1)].map(m => m.date.split('-').reverse().join('.')).join(' — '),
      t('Кубокқа жол', 'Путь к кубку'),
      t(
        'Тұрақты маусымның жеңімпазы бірден жартылай финалға шығады. Қалған алты команда ширек финалда ойнайды.',
        'Первое место даёт прямой выход в полуфинал. Остальные шесть команд начинают с четвертьфинала.'
      )
    ) +
      '<div class="bracket-tools">' + field + '<button class="btn secondary" type="button" id="bracket-angle" aria-pressed="false">' +
      icon('layers') +
      t('3D көрініс', 'Вид в 3D') +
      '</button></div><div class="bracket-frame">' +
      (route.size ? `<p class="route-note" role="status">${t('Финалға жол', 'Путь в финал')} · ${labels.map(label => `<span>${E(label)}</span>`).join(' → ')}</p>` : '') +
      '<div class="bracket">' +
      col('qf') +
      col('sf') +
      '<div class="bracket-col medal"><h3>' +
      stage('final') +
      '</h3><div>' +
      bc(inStage('final')[0]) +
      '<h3>' +
      stage('bronze') +
      '</h3>' +
      bc(inStage('bronze')[0]) +
      '</div></div></div></div><section class="section">' +
      block(t('Маусым кубогы', 'Кубок сезона')) +
      '<div id="trophy"></div></section>'
  );
}
export function cupPath(id) {
  const team = L.teams.get(id);
  if (!team) return '';
  const games = nextMatchesFor(id, S, L).filter((m) => !isRegular(m));
  const content = games.length
    ? games
        .map((m) =>
          link(
            '#match/' + m.id,
            stage(m.stage, m.stageNo) + ' · ' + date(m.date) + ' · ' + scoreLabel(m),
            'btn secondary'
          )
        )
        .join('')
    : '<p>' +
      t(
        'Қарсыласы тұрақты маусымның қорытындысы бойынша анықталады.',
        'Соперник в плей-офф определится по итогам регулярного сезона.'
      ) +
      '</p>';
  return (
    '<div class="cup-path">' +
    teamMark(team, 'large') +
    '<div><h3>' +
    E(name(team)) +
    '</h3>' +
    content +
    link('#team/' + id, t('Команда профилі', 'Профиль команды'), 'mini-link') +
    '</div></div>'
  );
}
export function standings(p) {
  const stat = p.get('stat') || 'pts',
    labels = {
      pts: t('Ұпай', 'Очки'),
      reb: t('Доп алу', 'Подборы'),
      ast: t('Пас', 'Передачи'),
      stl: t('Доп тартып алу', 'Перехваты'),
      blk: t('Блок-шот', 'Блок-шоты'),
      eff: t('Тиімділік', 'Эффективность'),
    };
  const leaders = S.players
    .filter((x) => Number.isFinite(x.stats?.[stat]))
    .sort(stat === 'pts' ? byPoints : (a, b) => b.stats[stat] - a.stats[stat]);
  const labelsTable =
    lang === 'kk'
      ? ['О', 'Ж', 'Жң', 'Жинаған', 'Жіберген', '+/−', 'Ұпай']
      : ['И', 'В', 'П', 'Набрано', 'Пропущено', '+/−', 'Очки'];
  return shell(
    head(
      t('Тұрақты маусым', 'Регулярный сезон'),
      t('Турнир кестесі', 'Турнирная таблица'),
      t(
        'Жеңіс — 2 ұпай, жеңіліс — 1, ойынға келмеу — 0.',
        'За победу — 2 очка, за поражение — 1, за неявку — 0.'
      )
    ) +
      '<div class="table-wrap"><table class="stats-table"><thead><tr><th>№</th><th>' +
      t('Команда', 'Команда') +
      '</th>' +
      labelsTable.map((x) => '<th>' + x + '</th>').join('') +
      '</tr></thead><tbody>' +
      L.standings()
        .map(
          (r, i) =>
            '<tr><td>' +
            (r.gp || S.officialOrder.length ? i + 1 : '—') +
            '</td><th><a href="#team/' +
            r.team.id +
            '">' +
            teamMark(r.team) +
            '<span>' +
            E(name(r.team)) +
            '</span></a></th>' +
            [r.gp, r.w, r.l, r.pf, r.pa, r.pf - r.pa, r.pts]
              .map((x) => '<td>' + x + '</td>')
              .join('') +
            '</tr>'
        )
        .join('') +
      '</tbody></table></div>' +
      (!L.standings().some((x) => x.gp)
        ? '<p class="note">' +
          t(
            'Алғашқы хаттама жарияланғанда командалардың орындары көрсетіледі.',
            'Места команд определятся после первого результата.'
          ) +
          '</p>'
        : S.officialOrder.length
          ? ''
          : '<p class="note">' +
            t(
              'Ұпай тең болған жағдайда кестедегі рет ресми қорытындыға дейін алдын ала болады.',
              'Если очки равны, места команд могут измениться.'
            ) +
            '</p>') +
      '<div class="related">' +
      link('#playoffs', t('Плей-офф торы', 'Сетка плей-офф'), 'btn secondary', 'trophy') +
      '</div>' +
      (S.players.some(player => Object.keys(labels).some(key => Number.isFinite(player.stats?.[key])))
        ? '<section class="section">' + block(t('Маусым көшбасшылары', 'Лидеры сезона')) +
      selectField('stat', t('Көрсеткіш', 'Показатель'), Object.entries(labels), stat) +
      (leaders.length
        ? '<div class="leaders">' +
          leaders
            .map(
              (x, i) =>
                '<a href="#player/' +
                E(encodeURIComponent(x.id)) +
                '"><b>' +
                String(i + 1).padStart(2, '0') +
                '</b><span>' +
                E(l(x.name)) + ' · ' + E(L.teams.get(x.team)?.code) +
                '</span><strong>' +
                E(x.stats[stat]) +
                '</strong></a>'
            )
            .join('') +
          '</div>'
        : '<p class="note">' + t('Бұл көрсеткіш бойынша дерек жоқ.', 'По этому показателю данных пока нет.') + '</p>') +
      '</section>' : '')
  );
}
function mediaItem(entry) {
  const href = publicUrl(entry.url);
  if (!href) return '';
  const title = E(l(entry.title)),
    caption = E(entry.date ? date(entry.date) : ''),
    preview = E(publicUrl(entry.thumbnail) || '');
  if (entry.type === 'photo')
    return (
      '<figure class="media-item"><a href="' +
      E(href) +
      '" target="_blank" rel="noopener"><img loading="lazy" src="' +
      (preview || E(href)) +
      '" alt="' +
      title +
      '"></a><figcaption><strong>' +
      title +
      '</strong> ' +
      caption +
      '</figcaption></figure>'
    );
  if (entry.type === 'video' && /\.(mp4|webm)(?:$|[?#])/i.test(href))
    return (
      '<figure class="media-item"><video controls preload="metadata"' +
      (preview ? ' poster="' + preview + '"' : '') +
      ' src="' +
      E(href) +
      '"></video><figcaption><strong>' +
      title +
      '</strong> ' +
      caption +
      '</figcaption></figure>'
    );
  return (
    '<figure class="media-item"><a href="' +
    E(href) +
    '" target="_blank" rel="noopener">' +
    (preview ? '<img loading="lazy" src="' + preview + '" alt="">' : '') +
    icon('play') +
    ' ' +
    title +
    '</a><figcaption>' +
    caption +
    '</figcaption></figure>'
  );
}
export function media(p) {
  const players = [...S.players].sort((a,b) => l(a.name).localeCompare(l(b.name), lang));
  const tabs = [
    ['posters', t('Афишалар', 'Афиши')],
    ...(players.length ? [['cards', t('Ойыншылар', 'Игроки')]] : []),
    ['photo', t('Фото', 'Фото')],
    ['video', t('Бейне', 'Видео')],
  ];
  const fallback = !p.has('day') && S.media.some(x => x.photos?.length) ? 'photo' : 'posters';
  const tab = tabs.some(([k]) => k === p.get('tab')) ? p.get('tab') : fallback;
  const entries = S.media.filter(x => x.type === tab);
  const albums = tab === 'photo' ? gallery(entries, p.get('game')) : '';
  const standalone = entries.map(mediaItem).join('');
  const days = listDays();
  const day = days.includes(p.get('day')) ? p.get('day') : arenaMatch(S.matches)?.date;
  const content = tab === 'posters'
    ? selectField('day', t('Ойын күні', 'Игровой день'), days.map(d => [d, date(d)]), day) +
      '<div id="ticket"></div>'
    : tab === 'cards'
      ? selectField('player', t('Ойыншы', 'Игрок'), players.map(x => [x.id, l(x.name) + ' · ' + name(L.teams.get(x.team))]), p.get('player')) +
        '<div id="player"></div>'
      : albums || standalone
        ? albums + (standalone ? '<div class="media-grid">' + standalone + '</div>' : '')
        : `<p class="media-wait">${tab === 'photo'
          ? t('Матчтардың фотосуреттері әлі жарияланған жоқ.', 'Фотографий с матчей пока нет.')
          : t('Матчтардың бейнежазбалары әлі жарияланған жоқ.', 'Видеозаписей матчей пока нет.')}</p>`;
  return shell(
    head(t('2026/27 маусымы', 'Сезон 2026/27'), 'Медиа') +
    `<nav class="tabs" aria-label="${t('Медиа түрі', 'Тип медиа')}">${tabs.map(([k, n]) =>
      `<a ${k === tab ? 'class="active" aria-current="page"' : ''} href="#media?tab=${k}">${n}</a>`).join('')}</nav>` +
    `<div class="media-content">${content}</div>` +
    '<div class="contact-actions">' +
    external('https://www.instagram.com/bcbarsy/', 'Instagram · BC Barsy', 'mini-link') +
    '</div>'
  );
}
export function playerPage(id, params = new URLSearchParams()) {
  const player = directoryRoster.find((x) => x.id === id);
  const all = t('Барлық ойыншылар', 'Все игроки');
  const directory = url('players', directoryFilters(params));
  if (!player) return shell(back(directory, all) + head('ISKER Cup', t('Ойыншы табылмады', 'Игрок не найден')));
  const team = L.teams.get(player.team);
  const club = team && (params.get('from') === 'locker'
    ? url('teams', { team: team.id })
    : url('team/' + encodeURIComponent(team.id)));
  const fromDirectory = params.get('from') === 'players' || !team;
  const summary = [l(player.hometown), l(player.profession)].filter(Boolean).join(' · ');
  return shell(
    '<div class="player-trail">' +
      (fromDirectory ? back(directory, all) : back(club, name(team))) +
      (fromDirectory && team ? link(club, name(team), 'mini-link') : !fromDirectory ? link('#players', all, 'mini-link') : '') +
      '</div>' +
      head(player.demo ? t('Сынақ профилі · Ойдан шығарылған ойыншы', 'Тестовый профиль · Вымышленный игрок') :
        t('Ойыншы профилі', 'Профиль игрока'), l(player.name), summary) +
      (l(player.bio) ? `<p class="player-bio">${E(l(player.bio))}</p>` : '') +
      '<div id="player"></div>' + playerGames(player)
  );
}
export function about() {
  const days = listDays().sort();
  const numeric = day => day.split('-').reverse().join('.');
  const rows = [
    [t('Маусым', 'Сезон'), numeric(days[0]) + ' — ' + numeric(days.at(-1))],
    [t('Ойын күндері', 'Игровые дни'), t('Сенбі және жексенбі', 'Суббота и воскресенье')],
    [
      t('Ойын форматы', 'Формат игры'),
      t('5×5, төрт кезең, әрқайсысы 10 минут', '5×5, четыре четверти по 10 минут'),
    ],
    [
      t('Өтінім', 'Заявка'),
      t(
        'Бір командада 8–15 ойыншы. Құрам маусым басталғанда бекітіледі.',
        'От 8 до 15 игроков. Состав закрепляется перед началом сезона.'
      ),
    ],
    [
      t('Тұрақты маусым', 'Регулярный чемпионат'),
      t('Бір айналым, 7 тур, 21 матч. Әр команда 6 ойын өткізіп, бір турда демалады.', 'Один круг, 7 туров, 21 матч. У каждой команды 6 игр и один свободный тур.'),
    ],
    [
      'Плей-офф',
      t('7 матч. Тұрақты маусымның жеңімпазы бірден жартылай финалға шығады. 21 ақпанда 3-орын үшін ойын мен финал өтеді.', '7 матчей. Победитель регулярного сезона сразу выходит в полуфинал. Матч за третье место и финал пройдут 21 февраля.'),
    ],
  ];
  return shell(
    head(t('Атырау · Қазақстан', 'Атырау · Казахстан'), t('Лига туралы', 'О лиге')) +
      '<div class="about-intro"><div>' +
      wordmark() +
      '</div><p>' +
      t(
        'ISKER Cup — Атыраудың ересектер арасындағы әуесқой баскетбол лигасы. Компаниялар мен қалалық клубтардың командалары бір маусым бойы 5×5 форматында ойнайды.',
        'ISKER Cup — любительская лига Атырау для взрослых. В баскетбол 5×5 играют команды предприятий и городских клубов.'
      ) +
      '</p></div><section class="section">' +
      block(t('Турнир ережесі', 'Регламент турнира')) +
      '<dl class="rules">' +
      rows.map(([k, v]) => '<div><dt>' + k + '</dt><dd>' + v + '</dd></div>').join('') +
      '</dl><a class="btn secondary" href="/assets/regulations.pdf" target="_blank" rel="noopener">' +
      icon('file') +
      t('Ереже жобасы · PDF, орысша', 'Проект положения · PDF') +
      '</a><p class="note">' +
      t(
        'Ереже жобасында қараша–наурыз кезеңі көрсетілген. Күнтізбе бойынша алғашқы ойын күні — ',
        'В проекте положения указан период с ноября по март. По календарю первый игровой день — '
      ) +
      E(date(days[0])) + '.</p></section>' +
      partners() +
      '<section class="section contacts">' +
      block(t('Ұйымдастырушылар және байланыс', 'Организаторы и контакты')) +
      '<p>' +
      t(
        'Атырау облысының баскетбол федерациясы · «Атырау Барыстары» баскетбол клубы.',
        'Федерация баскетбола Атырауской области · баскетбольный клуб «Барсы Атырау».'
      ) +
      '</p><h3>' +
      t('«Атырау Барыстары» БК байланыстары', 'Контакты БК «Барсы Атырау»') +
      '</h3><div class="contact-actions"><a href="mailto:bcbarsy@mail.ru">bcbarsy@mail.ru</a><a href="tel:+77122357024">+7 (7122) 357 024</a>' +
      external('https://www.instagram.com/bcbarsy/', 'Instagram · @bcbarsy', 'mini-link') +
      '</div></section>'
  );
}
export function notFound() {
  return shell(
    head('404', t('Бет табылмады', 'Страница не найдена')) +
      link('#home', t('Басты бетке', 'На главную'), 'btn primary')
  );
}
