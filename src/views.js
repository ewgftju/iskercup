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
import { arenaMatch, nextMatchesFor, STAGES, teamType, isRegular, finalScore } from './league.js';
import { icon, wordmark } from './graphics.js';
import { kitColors, kitDirectory, lockerProfile } from './kits.js';
import { directoryFilters, positionLabel } from './players.js';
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
  ticket: t('Кеш билеті', 'Билет вечера'),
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
export function home() {
  const opening = arenaMatch(S.matches);
  const final = S.matches.find((m) => m.stage === 'final');
  const seeds = new Set(S.matches.filter((m) => m.stage === 'qf').flatMap((m) => [m.home, m.away]));
  const bracket = `<svg class="cup-mini-bracket" viewBox="0 0 56 40" fill="none" aria-hidden="true">
    <g stroke="currentColor" stroke-linejoin="round" stroke-linecap="round">
      <path d="M2 2h9v5H2m0 5h9v5H2m0 6h9v5H2m0 5h9v5H2"/>
      <path d="M11 4.5h11v10H11m0 11h11v10H11"/>
      <path d="M22 9.5h12v21H22m12-10.5h15"/></g><circle cx="50" cy="20" r="2.7" fill="currentColor"/></svg>`;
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
    '<div class="home-below"><div class="league-print" aria-hidden="true"><svg viewBox="0 0 1440 540" preserveAspectRatio="xMidYMid slice"><g fill="none" stroke="currentColor"><path d="M-85 65 405-170 1415 317 925 552zM160-52l1010 487m-469-480L214 194"/><ellipse cx="653" cy="233" rx="220" ry="104" transform="rotate(24 653 233)"/><path data-seam d="M-100 377C155 314 103 106 356 116S760 465 1074 293s257-216 488-165" stroke-dasharray="7 10"/></g><g data-trace-ball><circle r="14" fill="currentColor"/><path d="M-13-4q12 3 25 0M-5-12q8 14 1 25M9-9Q-6-3-11 7" fill="none" stroke="var(--paper)" stroke-width="1.6"/></g></svg></div>' +
    shell(
      '<section class="home-section league-routes">' +
        block(t('Лига ішінде', 'Внутри лиги')) +
        '<div class="league-gallery">' +
        `<a class="league-tile tile-lockers" href="#teams">
          <img class="league-tile-art" src="/assets/locker-room/room.webp" width="1080" height="454" loading="lazy" decoding="async" alt="">
          <div class="league-tile-copy"><h3>${t('Киім бөлмесі', 'Раздевалка команд')}</h3><p>${t('Ойыншылар мен өтінімдер', 'Игроки и заявки на сезон')}</p></div></a>
        <a class="league-tile tile-cup" href="#playoffs">
          <img class="league-tile-art" src="/assets/arena/trophy-courtside.webp" width="1450" height="610" loading="lazy" decoding="async" alt="">
          <div class="league-tile-copy cup-tile-copy">
            <div class="cup-format">${bracket}<div><strong>Плей-офф</strong>${seeds.size ? `<span>${t('Команда саны', 'Команд в сетке')} · ${seeds.size}</span>` : ''}</div></div>
            <div><h3>${t('Кубокқа жол', 'Путь к кубку')}</h3>${cupDate}</div>
          </div></a>` +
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
    '18 ойын күні. Кестедегі уақыт Атырау уақытымен көрсетілген.',
    '18 игровых дней. В расписании указано время Атырау.'
  );
  return shell(
    head(t('2026/27 маусымы', 'Сезон 2026/27'), t('Ойын күнтізбесі', 'Календарь матчей'), desc) +
      '<div class="filters">' +
      row +
      '</div><div class="list-meta"><b>' +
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
              : t('Басқа кезеңді немесе күнді таңдаңыз.', 'Выбери другую стадию или игровой день.')
          )) +
      '<p class="footnote">' +
      t('Жаңа жылдық үзіліс', 'Новогодняя пауза') +
      ' · 01.01–10.01.2027</p>'
  );
}
export function teams(selected) {
  const team = L.teams.get(selected);
  return shell(
    head(
      t('2026/27 маусымы · Алдын ала құрам', 'Сезон 2026/27 · Предварительный состав'),
      t('Киім бөлмесі', 'Раздевалка команд'),
      t('Команданың жейдесін, құрамын және матчтарын көру үшін шкафты ашыңыз.', 'Откройте шкафчик команды, чтобы увидеть её майку, состав и матчи.')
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
  const hasKit = kitColors.has(id);
  const heading = inLockerRoom ? 'h2' : 'h1';
  const subsection = inLockerRoom ? 3 : 2;
  const header = `<header class="team-profile">${teamMark(team, 'profile')}<div>
    <span class="kicker">${E(teamType(team.type, lang))}</span><${heading}${inLockerRoom ? ' id="locker-team-name"' : ''}>${E(name(team))}</${heading}>
    ${external(team.url, t('Команданың ресурсы', 'Ресурс команды'), 'mini-link')}</div></header>`;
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
          .map((player) => `<a class="team-card" href="${E(url('player/' + encodeURIComponent(player.id), { from: inLockerRoom ? 'locker' : '' }))}">
            <b class="club-player-number">№ ${E(player.number ?? '—')}</b>
            <span><strong>${E(l(player.name))}</strong><small>${E(positionLabel(player.position))}</small></span></a>`)
          .join('') +
        '</div>'
      : empty(
          'user',
          t('Өтінім күтілуде', 'Состав ожидается'),
          t(
            'Тіркелгеннен кейін ойыншылардың нөмірлері мен профильдері осында болады.',
            'После подачи заявки здесь появятся игровые номера и профили игроков.'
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
  return shell(
    back('#calendar', t('Күнтізбеге', 'К календарю')) +
      head(
        stage(m.stage) + ' · ' + t('Ойын', 'Матч') + ' ' + String(m.id).padStart(2, '0'),
        L.side(m.home, lang) + ' — ' + L.side(m.away, lang),
        date(m.date, 'full') + ' · ' + m.time + ' · ' + t('Атырау уақыты', 'время Атырау')
      ) +
      '<div id="desk"></div><div class="related">' +
      external(m.broadcastUrl, t('Тікелей эфир', 'Трансляция'), 'btn secondary') +
      external(
        m.protocolUrl,
        t('Матчтың ресми хаттамасы', 'Официальный протокол'),
        'btn secondary'
      ) +
      link('#ticket/' + m.date, t('Кеш билеті', 'Билет игрового вечера'), 'btn primary', 'ticket') +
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
      head('ISKER Cup · 5×5', t('Ойын кешінің билеті', 'Билет игрового вечера')) +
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
export function playoffs() {
  function bc(m) {
    return (
      '<a class="bracket-game" data-game-id="' +
      m.id +
      '" href="#match/' +
      m.id +
      '"><div>' +
      E(date(m.date, 'short')) +
      ' · ' +
      m.time +
      '</div>' +
      [m.home, m.away]
        .map(
          (k, i) =>
            '<p><span>' + E(L.side(k, lang)) + '</span><b>' + E(m.score?.[i] ?? '—') + '</b></p>'
        )
        .join('') +
      '</a>'
    );
  }
  const by = (n) => L.matches.get(n);
  const col = (title, ids) =>
    '<div class="bracket-col"><h3>' +
    E(title) +
    '</h3><div>' +
    ids.map((i) => bc(by(i))).join('') +
    '</div></div>';
  return shell(
    head(
      '19.02 — 07.03.2027',
      t('Кубокқа жол', 'Путь к кубку'),
      t(
        'Плей-оффқа барлық сегіз команда шығады. Әр кезеңнің тағдырын бір ойын шешеді.',
        'В плей-офф выходят все восемь команд. На каждой стадии всё решает один матч.'
      )
    ) +
      '<div class="bracket-tools"><button class="btn secondary" type="button" id="bracket-angle" aria-pressed="false">' +
      icon('layers') +
      t('Торды 3D түрінде көру', 'Объёмный вид сетки') +
      '</button></div><div class="bracket-frame"><div class="bracket">' +
      col(stage('qf'), [29, 32, 30, 31]) +
      col(stage('sf'), [33, 34]) +
      '<div class="bracket-col medal"><h3>' +
      stage('final') +
      '</h3><div>' +
      bc(by(36)) +
      '<h3>' +
      stage('bronze') +
      '</h3>' +
      bc(by(35)) +
      '</div></div></div></div><section class="section">' +
      block(t('Сегіз доғадан құралған кубок', 'Кубок из восьми дуг')) +
      '<div id="trophy"></div><div id="cup-path" aria-live="polite"></div></section>'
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
            stage(m.stage) + ' · ' + date(m.date) + ' · ' + scoreLabel(m),
            'btn secondary'
          )
        )
        .join('')
    : '<p>' +
      t(
        'Қарсыласы тұрақты маусымның қорытындысы бойынша анықталады.',
        'Соперник по четвертьфиналу определится по итогам регулярного сезона.'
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
    .sort((a, b) => b.stats[stat] - a.stats[stat]);
  const labelsTable =
    lang === 'kk'
      ? ['О', 'Ж', 'Жң', 'СҰ', 'ЖҰ', '+/−', 'Ұпай']
      : ['И', 'В', 'П', 'ЗМ', 'ПМ', '+/−', 'Очки'];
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
            'Места появятся после первого опубликованного результата.'
          ) +
          '</p>'
        : S.officialOrder.length
          ? ''
          : '<p class="note">' +
            t(
              'Ұпай тең болған жағдайда кестедегі рет ресми қорытындыға дейін алдын ала болады.',
              'При равенстве турнирных очков порядок предварительный до публикации официальных мест.'
            ) +
            '</p>') +
      '<div class="related">' +
      link('#playoffs', t('Плей-офф торы', 'Сетка плей-офф'), 'btn secondary', 'trophy') +
      '</div><section class="section">' +
      block(t('Ойыншылар көшбасшылары', 'Лидеры сезона')) +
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
                E(l(x.name)) +
                '</span><strong>' +
                E(x.stats[stat]) +
                '</strong></a>'
            )
            .join('') +
          '</div>'
        : empty(
            'user',
            t('Жеке статистика күтілуде', 'Ожидается личная статистика'),
            t(
              'Ойыншылардың көрсеткіштері матч хаттамасынан кейін беріледі.',
              'Показатели игроков появятся после публикации протоколов.'
            )
          )) +
      '</section>'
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
  const tab = p.get('tab') || 'cards';
  const tabs = [
    ['cards', t('Ойыншы картасы', 'Карточка игрока')],
    ['photo', t('Фото', 'Фото')],
    ['video', t('Бейне', 'Видео')],
  ];
  const entries = S.media.filter((x) => x.type === tab);
  return shell(
    head('ISKER Cup · ' + t('Медиа', 'Медиа'), t('Паркет сыртында', 'За пределами паркета')) +
      '<nav class="tabs" aria-label="' +
      t('Медиа түрі', 'Тип медиа') +
      '">' +
      tabs
        .map(
          ([k, n]) =>
            '<a class="' +
            (k === tab ? 'active' : '') +
            '" href="#media?tab=' +
            k +
            '">' +
            n +
            '</a>'
        )
        .join('') +
      '</nav>' +
      (tab === 'cards'
        ? '<section>' +
          block(t('Жұмыстан кейін — алаңға', 'После работы — на паркет')) +
          '<div id="player"></div></section>'
        : entries.length
          ? '<div class="media-grid">' + entries.map((x) => mediaItem(x)).join('') + '</div>'
          : empty(
              tab === 'photo' ? 'photo' : 'play',
              tab === 'photo'
                ? t('Ойын күндерінің фотолары', 'Фотографии игровых дней')
                : t('Бейнешолулар', 'Обзоры и хайлайты'),
              t(
                'Материалдар ойындардан кейін жарияланады.',
                'Материалы появятся после игровых вечеров.'
              )
            )) +
      '<section class="section">' +
      block(t('Клубтардың жарияланымдары', 'Публикации клубов')) +
      '<div class="contact-actions">' +
      external('https://www.instagram.com/bcbarsy/', 'Instagram · BC Barsy', 'mini-link') +
      external(
        'https://www.instagram.com/western_wolves_kz/',
        'Instagram · Western Wolves',
        'mini-link'
      ) +
      '</div></section>'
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
      '<div id="player"></div>'
  );
}
export function about() {
  const rows = [
    [t('Маусым', 'Сезон'), '18.12.2026 — 07.03.2027'],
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
      t('Бір айналым, 7 тур және 28 матч.', 'Один круг, 7 туров и 28 матчей.'),
    ],
    [
      'Плей-офф',
      t('8 матч, 3-орын үшін ойын және финал.', '8 матчей, включая игру за третье место и финал.'),
    ],
  ];
  return shell(
    head(t('Атырау · Қазақстан', 'Атырау · Казахстан'), t('Лига туралы', 'О лиге')) +
      '<div class="about-intro"><div>' +
      wordmark() +
      '</div><p>' +
      t(
        'ISKER Cup — Атыраудың ересектер арасындағы әуесқой баскетбол лигасы. Компаниялар мен қалалық клубтардың командалары бір маусым бойы 5×5 форматында ойнайды.',
        'ISKER Cup — взрослая любительская баскетбольная лига Атырау. Команды компаний и городских клубов играют сезон в классическом формате 5×5.'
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
        'PDF жобасында қараша–наурыз кезеңі көрсетілген. Жарияланған күнтізбе бойынша алғашқы ойын 18 желтоқсанда.',
        'В проекте положения указан период с ноября по март. По календарю первый игровой день — 18 декабря.'
      ) +
      '</p></section>' +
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
