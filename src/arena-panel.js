import * as U from './ui.js';
import { courtPlayers, jerseyNumber } from './league.js';
import { icon } from './graphics.js';

const { t, E, date, stage, teamMark } = U;
const jersey = (n) => `<span class="ar-number" aria-hidden="true">${E(n)}</span>`;
const btnLink = (href, label, symbol, primary = false) =>
  U.link(href, label, 'ar-action' + (primary ? ' ar-primary' : ''), symbol);

export function benchLabel(spot) {
  return spot === 'home' ? t('Алаң иелері', 'Хозяева') : t('Қонақтар', 'Гости');
}

export function eveningTabs(match) {
  const all = U.season.matches;
  const days = [...new Set(all.map((m) => m.date))].sort();
  const index = days.indexOf(match.date);
  const games = all
    .filter((m) => m.date === match.date)
    .sort((a, b) => a.time.localeCompare(b.time));
  const options = days
    .map(
      (d) =>
        `<option value="${E(d)}"${d === match.date ? ' selected' : ''}>${E(date(d, 'full'))}</option>`
    )
    .join('');
  const dayTitle = t('Ойын күнін таңдау', 'Выбрать игровой день');
  const step = (direction, label, disabled) =>
    `<button class="ar-step" type="button" data-step="${direction}" aria-label="${E(label)}"${disabled ? ' disabled' : ''}>${icon('chev', 15)}</button>`;
  return `<div class="ar-datebar">
    <div class="ar-datename"><span class="ar-small">${t('Ойын күні', 'Игровой день')}</span>
      <label class="ar-datepick"><strong>${E(date(match.date))}</strong>${icon('chev', 14)}
        <select data-day aria-label="${dayTitle}" title="${dayTitle}">${options}</select>
      </label>
    </div>
    <div class="ar-steps">${step(-1, t('Алдыңғы ойын күні', 'Предыдущий игровой день'), index === 0)}${step(1, t('Келесі ойын күні', 'Следующий игровой день'), index === days.length - 1)}</div>
  </div>
  <div class="ar-datesub">${E(date(match.date, 'weekday'))} · ${t('Атырау уақыты', 'время Атырау')}</div>
  <div class="ar-slots" role="group" aria-label="${t('Күннің матчтары', 'Матчи дня')}">${games
    .map(
      (g) =>
        `<button type="button" data-game="${g.id}" aria-pressed="${g.id === match.id}"><strong>${E(U.scoreLabel(g))}</strong>
          <span>${E(U.league.side(g.home, U.lang))} <span class="ar-vs">—</span> ${E(U.league.side(g.away, U.lang))}</span>
          ${g.status === 'scheduled' ? '' : `<small>${E(U.status(g))}</small>`}</button>`
    )
    .join('')}</div>`;
}

function teamRow(match, side) {
  const key = match[side],
    team = U.league.resolve(key);
  const mark = team ? teamMark(team) : jersey(key[0] === 'd' && !U.league.isVacant(key) ? key.slice(1).padStart(2, '0') : '·');
  const score =
    match.status !== 'scheduled' && Array.isArray(match.score)
      ? match.score[side === 'home' ? 0 : 1]
      : null;
  return `<button class="ar-teamrow" type="button" data-spot="${side}" aria-label="${E(benchLabel(side) + ' · ' + U.league.side(key, U.lang))}">
    ${mark}<span><small>${benchLabel(side)}</small><b>${E(U.league.side(key, U.lang))}</b></span>
    ${score != null ? `<strong class="ar-score">${E(score)}</strong>` : icon('chev', 13)}</button>`;
}

function periodLabel(n) {
  return n > 4 ? t('Овертайм ', 'Овертайм ') + (n - 4) : t(n + '-ширек', n + '-я четверть');
}

function matchDetail(m) {
  const unresolved = [m.home, m.away].filter((side) => !U.league.resolve(side));
  let note = '';
  if (m.status === 'live') {
    note = [m.period ? periodLabel(m.period) : '', m.clock].filter(Boolean).join(' · ');
  } else if (m.status === 'scheduled' && unresolved.some(U.league.isVacant)) {
    note = t('Матчтың құрамы нақтылануда.', 'Состав участников матча уточняется.');
  } else if (m.status === 'scheduled' && unresolved.length) {
    note = unresolved.some((s) => s[0] === 'd')
      ? t('Командалардың атауы жеребеден кейін шығады.', 'До жеребьёвки показаны номера команд.')
      : t(
          'Қатысушылар алдыңғы кезеңнен кейін анықталады.',
          'Участники определятся по итогам предыдущего этапа.'
        );
  }
  const quarters =
    ['final', 'live'].includes(m.status) &&
    (m.quarters || []).filter(
      (p) => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite)
    );
  return `<div class="ar-matchmeta" data-status="${E(m.status)}"><span>${E(stage(m.stage, m.stageNo))}</span><span class="ar-state${m.status === 'live' ? ' ar-live' : ''}">${E(U.status(m))}</span></div>
    <div class="ar-sides">${teamRow(m, 'home')}${teamRow(m, 'away')}</div>
    ${quarters?.length ? `<div class="ar-quarters">${quarters.map((pair, i) => `<span><small>${E(periodLabel(i + 1))}</small><b>${pair.join(' : ')}</b></span>`).join('')}</div>` : ''}
    ${note ? `<p class="ar-note">${E(note)}</p>` : ''}
    <div class="ar-actions">
      ${btnLink('#match/' + m.id, t('Матчты ашу', 'К матчу'), 'ball', true)}
      ${btnLink('#ticket/' + m.date, t('Афиша', 'Афиша дня'), 'ticket')}
    </div>`;
}

function seedInfo(key) {
  if (U.league.isVacant(key)) {
    return `<p class="ar-note">${t('Бұл орынға команда әлі бекітілген жоқ.', 'Участник на это место пока не определён.')}</p>
      ${btnLink('#teams', t('Лига командалары', 'Команды лиги'), 'locker')}`;
  }
  if (key[0] === 'd') {
    return `<p class="ar-note">${E(t('Жеребеден кейін ' + key.slice(1) + '-нөмірмен ойнайтын команда осында шығады.', 'После жеребьёвки здесь появится команда под номером ' + key.slice(1) + '.'))}</p>
      ${btnLink('#teams', t('Лига командалары', 'Команды лиги'), 'locker')}`;
  }
  if (key[0] === 'r') {
    return `<p class="ar-note">${E(t('Бұл орын тұрақты маусым кестесі бойынша анықталады.', 'Место определит итоговая таблица регулярного сезона.'))}</p>
      ${btnLink('#standings', t('Турнир кестесі', 'Турнирная таблица'), 'grid')}`;
  }
  const feeder = U.league.matches.get(Number(key.slice(1)));
  return feeder
    ? `<p class="ar-note">${E(t('Қарсылас алдыңғы матчтың нәтижесі бойынша анықталады.', 'Участник определится в предыдущем матче.'))}</p>
    ${btnLink('#match/' + feeder.id, `${t('Матч', 'Матч')} ${feeder.id} · ${date(feeder.date)} · ${feeder.time}`, 'file')}`
    : '';
}

// A dual entry such as 13/22 sorts under its first number. Keep blank numbers last.
const rosterOrder = p => p.number == null || p.number === '' ? Infinity : parseInt(p.number, 10);
function benchDetail(m, side) {
  const key = m[side],
    team = U.league.resolve(key);
  const players = team
    ? U.season.players
        .filter((p) => p.team === team.id)
        .sort((a, b) => rosterOrder(a) - rosterOrder(b))
    : [];
  const active = new Set(
    m.status !== 'final' ? courtPlayers(m, U.season, U.league, side).map((p) => p.id) : []
  );
  const activeLabel = m.status === 'live' ? t('Алаңда', 'На площадке') : t('Стартта', 'В старте');
  return `<div class="ar-benchhead"><span class="ar-small">${benchLabel(side)}</span>
    <button type="button" class="ar-textbutton" data-overview>${t('Матчқа оралу', 'К матчу')}</button></div>
    <h2 class="ar-benchname">${E(U.league.side(key, U.lang))}</h2>
    ${
      team
        ? `<p class="ar-note">${players.length ? t('Маусымдық өтінім', 'Заявка на сезон') : t('Команданың өтінімі жарияланған кезде осы жерде шығады.', 'Заявка команды появится после публикации.')}</p>
      ${players.length ? `<ul class="ar-rosterlist">${players.map((p) => `<li><a href="#player/${E(encodeURIComponent(p.id))}">${jersey(jerseyNumber(p))}<span>${E(U.l(p.name))}</span>${active.has(p.id) ? `<small>${activeLabel}</small>` : ''}</a></li>`).join('')}</ul>` : ''}
      ${btnLink('#team/' + encodeURIComponent(team.id), t('Команда парақшасы', 'Профиль команды'), 'locker')}`
        : seedInfo(key)
    }`;
}

export function eveningPanel(match, spot) {
  if (!match)
    return `<h2>${t('Маусым күнтізбесі', 'Календарь сезона')}</h2>${btnLink('#calendar', t('Күнтізбе', 'Календарь'), 'calendar')}`;
  return eveningTabs(match) + (spot === 'desk' ? matchDetail(match) : benchDetail(match, spot));
}
