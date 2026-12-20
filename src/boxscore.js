import { E, t, l, date, name, teamMark, season, league, lang, matchRow } from './ui.js';
import { finalScore } from './league.js';

export function latestResults() {
  const games = season.matches.filter(finalScore);
  const last = games.map(m => m.date).sort().at(-1);
  if (!last) return '';
  return `<section class="match-day latest-results"><header>
    <h3>${t('Нәтижелер', 'Результаты')} <small>${E(date(last))}</small></h3>
    <a class="mini-link" href="#standings">${t('Кесте', 'Таблица')} →</a></header>
    ${games.filter(m => m.date === last).map(matchRow).join('')}</section>`;
}

const signed = n => n > 0 ? '+' + n : n;
const shot = (made, att) => att ? `${made}/${att} <small>${Math.round(100 * made / att)}%</small>` : '—';
const columns = () => [
  [t('Мин', 'Мин'), r => r.minutes],
  [t('Ұпай', 'Очки'), r => r.pts],
  [t('Доп алу', 'Подб'), r => r.def + r.off],
  [t('Пас', 'Пас'), r => r.ast],
  [t('Тартып алу', 'Перех'), r => r.stl],
  [t('Блок', 'Блок'), r => r.blk],
  [t('Тиімд.', 'КПИ'), r => r.eff],
  ['+/−', r => signed(r.pm)],
  [t('2 ұп.', '2 очка'), r => shot(r.two, r.twoAtt)],
  [t('3 ұп.', '3 очка'), r => shot(r.three, r.threeAtt)],
  [t('Ойыннан', 'С игры'), r => shot(r.two + r.three, r.twoAtt + r.threeAtt)],
  [t('Айып', 'Штраф.'), r => shot(r.ft, r.ftAtt)],
  [t('Қорғаныс', 'Св. щит'), r => r.def],
  [t('Шабуыл', 'Чуж. щит'), r => r.off],
  [t('Жоғалту', 'Потери'), r => r.to],
  [t('Фол', 'Фолы'), r => r.pf],
  [t('Қарс. фолы', 'На игроке'), r => r.fd],
];

function statTable(title, label, rows, footer = '') {
  const cols = columns();
  return `<div class="box-scroll" role="region" tabindex="0" aria-label="${E(title)}">
    <table class="game-box"><thead><tr><th scope="col">${label}</th>
    ${cols.map(([heading]) => `<th scope="col">${heading}</th>`).join('')}</tr></thead>
    <tbody>${rows}</tbody>${footer}</table></div>`;
}

function line(title, r, isTeam = false) {
  const cells = columns().map(([, value], i) => {
    // DNP may carry a foul. The separate team row has only rebounds and turnovers.
    if (isTeam && ![2, 12, 13, 14].includes(i)) return '<td></td>';
    if (!isTeam && !r.minutes && !(i === 15 && r.pf)) return '<td>—</td>';
    return `<td>${value(r)}</td>`;
  });
  return `<tr><th scope="row">${title}</th>${cells.join('')}</tr>`;
}

function teamBox(m, key, roster) {
  const team = league.resolve(m[key]);
  const report = m.boxscore[key];
  const rows = report.players.map(r => {
    const player = roster.get(r.id);
    const label = `<b>${r.number}${r.starter ? '*' : ''}</b> ${E(player ? l(player.name) : r.name)}`;
    return line(player ? `<a href="#player/${encodeURIComponent(r.id)}">${label}</a>` : label, r);
  }).join('');
  const sum = { ...m.stats[key], pm: report.pm, minutes: report.minutes };
  const footer = '<tfoot>' + line(t('Команда', 'Команда'), report.extra, true)
    + line(t('Барлығы', 'Итого'), sum) + '</tfoot>';
  return `<h3>${teamMark(team)}${E(name(team))}</h3>` +
    statTable(name(team), t('Ойыншы', 'Игрок'), rows, footer);
}

export function gameBox(m) {
  if (!finalScore(m) || !m.boxscore) return '';
  const roster = new Map(season.players.map(p => [p.id, p]));
  const { leadChanges, ties, reportedTime } = m.boxscore;
  const overtime = m.quarters?.slice(4) || [];
  const regulation = [0, 1].map(i => m.score[i] - overtime.reduce((sum, q) => sum + q[i], 0));
  const facts = [
    [t('Допқа иелік ету', 'Владение'), 'possession', '%'],
    [t('Ең үлкен басымдық', 'Максимальный отрыв'), 'maxLead'],
    [t('Қатарынан жинаған ұпай', 'Очки подряд'), 'run'],
    [t('Тайм-ауттар', 'Тайм-ауты'), 'timeouts'],
  ];
  return `<section class="section box-report">
    <h2>${t('Ойыншылар статистикасы', 'Статистика игроков')}</h2>
    ${overtime.length ? `<p class="ot-summary">${t('Негізгі уақыт','Основное время')} <b>${regulation.join(':')}</b>${overtime.map((q, i) => ` · Овертайм${overtime.length > 1 ? ' ' + (i+1) : ''} <b>${q.join(':')}</b>`).join('')}</p>` : ''}
    <p class="note">${t('* Бастапқы бестік. Уақыт көрсетілмесе, ойыншы алаңға шықпаған.', '* Стартовая пятёрка. Прочерк в графе минут означает, что игрок не выходил на площадку.')}</p>
    <p class="box-tip">${t('Лақтыру көрсеткіштерін көру үшін кестені оңға жылжытыңыз.', 'Прокрутите таблицу вправо, чтобы увидеть броски, потери и фолы.')} →</p>
    ${teamBox(m, 'home', roster)}${teamBox(m, 'away', roster)}
    <div class="box-facts"><h3>${t('Матч барысы', 'Ход матча')}</h3>
    <p>${t('Көшбасшының ауысуы', 'Смены лидера')} · ${leadChanges} &nbsp; / &nbsp; ${t('Тең есеп', 'Равный счёт')} · ${ties}</p>
    <table><thead><tr><th>${E(name(league.resolve(m.home)))}</th><th></th><th>${E(name(league.resolve(m.away)))}</th></tr></thead>
    <tbody>${facts.map(([label, key, unit = '']) => `<tr><td>${m.stats.home[key]}${unit}</td><th scope="row">${label}</th><td>${m.stats.away[key]}${unit}</td></tr>`).join('')}</tbody></table>
    ${reportedTime && reportedTime !== m.time ? `<p class="note">${t('Кестедегі уақыт', 'По расписанию')} · ${E(m.time)} &nbsp; / &nbsp; ${t('Хаттамадағы уақыт', 'В протоколе')} · ${E(reportedTime)}</p>` : ''}
    </div></section>`;
}

export function playerGames(player) {
  const rows = [];
  for (const m of season.matches) {
    if (!finalScore(m) || !m.boxscore) continue;
    for (const side of ['home', 'away']) {
      const row = m.boxscore[side].players.find(r => r.id === player.id);
      if (!row) continue;
      const other = side === 'home' ? m.away : m.home;
      rows.push(line(`<a href="#match/${m.id}"><b>${row.number}${row.starter ? '*' : ''}</b>
        ${E(league.side(other, lang))}<small>${E(date(m.date))} · ${m.score.join(':')}</small></a>`, row));
    }
  }
  if (!rows.length) return '';
  const heading = t('Матчтар бойынша статистика', 'Статистика по матчам');
  return `<section class="section box-report"><h2>${heading}</h2>
    <p class="note">${t('Матчтағы нөмір · * Бастапқы бестік · Есеп алаң иелерінен басталады', 'Номер в матче · * Стартовая пятёрка · Счёт указан в порядке «хозяева — гости»')}</p>
    ${statTable(heading, t('№ · Қарсылас', '№ · Соперник'), rows.join(''))}</section>`;
}
