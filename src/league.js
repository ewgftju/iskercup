export const ZONE = 'Asia/Atyrau';
// A cached live response can lag behind the roster included in a new deployment.
export function acceptsSeason(current, incoming) {
  return !current || (current.season === incoming.season &&
    (incoming.revision ?? 0) >= (current.revision ?? 0));
}
// A blank entry on a submitted roster is not a zero or a demo number.
export const jerseyNumber = (player, prefix = '') =>
  player.number == null || player.number === '' ? '#' : prefix ? prefix + player.number : player.number;
export const STAGES = ['r1', 'r2', 'r3', 'r4', 'r5', 'r6', 'r7', 'qf', 'sf', 'bronze', 'final'];
export const translate = (lang, kk, ru) => (lang === 'ru' ? ru : kk);
export const localText = (value, lang) =>
  typeof value === 'string' ? value : value?.[lang] || value?.kk || value?.ru || '';
export const seasonTime = (match) => new Date(match.date + 'T' + match.time + ':00+05:00');
// Preserve previously shared tickets and filters when a game day is rescheduled.
export function currentGameDay(matches, day) {
  if (!day || matches.some(m => m.date === day)) return day;
  return matches.find(m => m.previousDate === day)?.date ?? day;
}
export const finalScore = (m) =>
  m?.status === 'final' &&
  Array.isArray(m.score) &&
  m.score.length === 2 &&
  m.score.every(Number.isFinite);
export const isRegular = (m) => /^r[1-7]$/.test(m.stage);
const RU_MONTHS = [
  'января',
  'февраля',
  'марта',
  'апреля',
  'мая',
  'июня',
  'июля',
  'августа',
  'сентября',
  'октября',
  'ноября',
  'декабря',
];
const KK_MONTHS = [
  'қаңтар',
  'ақпан',
  'наурыз',
  'сәуір',
  'мамыр',
  'маусым',
  'шілде',
  'тамыз',
  'қыркүйек',
  'қазан',
  'қараша',
  'желтоқсан',
];
const RU_SHORT = [
  'янв.',
  'февр.',
  'марта',
  'апр.',
  'мая',
  'июня',
  'июля',
  'авг.',
  'сент.',
  'окт.',
  'нояб.',
  'дек.',
];
const KK_SHORT = [
  'қаң.',
  'ақп.',
  'нау.',
  'сәу.',
  'мам.',
  'мау.',
  'шіл.',
  'там.',
  'қыр.',
  'қаз.',
  'қар.',
  'жел.',
];
const RU_DAYS = ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'];
const KK_DAYS = ['жексенбі', 'дүйсенбі', 'сейсенбі', 'сәрсенбі', 'бейсенбі', 'жұма', 'сенбі'];
export function dateLabel(iso, lang, style = 'long') {
  const [year, month, day] = iso.split('-').map(Number),
    ru = lang === 'ru';
  const m = (ru ? RU_MONTHS : KK_MONTHS)[month - 1],
    d = (ru ? RU_DAYS : KK_DAYS)[new Date(Date.UTC(year, month - 1, day)).getUTCDay()];
  if (style === 'month') return m;
  if (style === 'weekday') return d;
  if (style === 'short') return day + ' ' + (ru ? RU_SHORT : KK_SHORT)[month - 1];
  if (style === 'full')
    return ru
      ? d + ', ' + day + ' ' + m + ' ' + year + ' г.'
      : year + ' жылғы ' + day + ' ' + m + ', ' + d;
  return day + ' ' + m;
}
export function stageLabel(stage, lang, stageNo) {
  if (/^r\d$/.test(stage))
    return translate(lang, stage.slice(1) + '-тур', stage.slice(1) + '-й тур');
  const names = {
    qf: ['Ширек финал', 'Четвертьфинал'],
    sf: ['Жартылай финал', 'Полуфинал'],
    bronze: ['3-орын үшін', 'За 3-е место'],
    final: ['Финал', 'Финал'],
  };
  return translate(lang, ...(names[stage] || ['', ''])) + (stageNo ? ' №' + stageNo : '');
}
export function teamName(team, lang) {
  if (team.id === 'barsy' && lang === 'kk') return 'Атырау Барыстары Фарм 2010';
  return localText(team.name, lang);
}
export function teamType(type, lang) {
  return translate(
    lang,
    ...({
      corporate: ['Компания командасы', 'Корпоративная команда'],
      farm: ['Клубтың жастар құрамы', 'Молодёжная команда клуба'],
      club: ['Әуесқой клуб', 'Любительский клуб'],
    }[type] || ['Команда', 'Команда'])
  );
}
export function makeLeague(data) {
  const teams = new Map(data.teams.map((x) => [x.id, x])),
    matches = new Map(data.matches.map((x) => [x.id, x]));
  // Keep the published fixtures separate from the list of confirmed clubs.
  const slots = [...new Set(data.matches.filter(isRegular).flatMap(m => [m.home, m.away]))];
  const vacancies = new Set(slots.filter(key => key[0] === 'd' && !teams.has(data.draw[key.slice(1)]))
    .sort((a, b) => Number(b.slice(1)) - Number(a.slice(1)))
    .slice(0, Math.max(0, slots.length - teams.size)));
  const isVacant = key => vacancies.has(key) || (key[0] === 'r' && Number(key.slice(1)) > teams.size);
  function resolve(key) {
    const n = Number(key.slice(1));
    if (key[0] === 'd') return teams.get(data.draw[n]);
    if (key[0] === 'r') return teams.get(data.officialOrder[n - 1]);
    const m = matches.get(n);
    if (!finalScore(m) || m.score[0] === m.score[1]) return;
    const wonHome = m.score[0] > m.score[1];
    return resolve((key[0] === 'w') === wonHome ? m.home : m.away);
  }
  function side(key, lang) {
    const team = resolve(key);
    if (team) return teamName(team, lang);
    if (isVacant(key)) return translate(lang, 'Бос орын', 'Свободное место');
    const n = Number(key.slice(1));
    if (key[0] === 'd') return translate(lang, n + '-команда', 'Команда ' + n);
    if (key[0] === 'r') return translate(lang, n + '-орын', n + '-е место');
    const prev = matches.get(n),
      part = (prev.stage === 'qf' ? '¼' : '½') + ' №' + prev.stageNo;
    return key[0] === 'w'
      ? translate(lang, part + ' жеңімпазы', 'Победитель ' + part)
      : translate(lang, part + ' жеңілгені', 'Проигравший ' + part);
  }
  function standings() {
    const rows = new Map(
      data.teams.map((team) => [team.id, { team, gp: 0, w: 0, l: 0, pf: 0, pa: 0, pts: 0 }])
    );
    for (const m of data.matches.filter((m) => isRegular(m) && finalScore(m))) {
      const home = resolve(m.home),
        away = resolve(m.away);
      if (!home || !away) continue;
      for (const [idx, team] of [home, away].entries()) {
        const row = rows.get(team.id),
          sc = m.score[idx],
          other = m.score[1 - idx],
          won = sc > other;
        row.gp++;
        row.w += Number(won);
        row.l += Number(!won);
        row.pf += sc;
        row.pa += other;
        row.pts += won ? 2 : m.forfeit === ['home', 'away'][idx] ? 0 : 1;
      }
    }
    const order = data.officialOrder;
    return [...rows.values()].sort((a, b) => {
      if (order.length === data.teams.length)
        return order.indexOf(a.team.id) - order.indexOf(b.team.id);
      return b.pts - a.pts || b.pf - b.pa - (a.pf - a.pa) || b.pf - a.pf;
    });
  }
  return { teams, matches, resolve, side, standings, isVacant, revision: data.revision ?? 0 };
}
export function upcomingDay(matches, now = new Date()) {
  const days = [...new Set(matches.map((m) => m.date))];
  return (
    days.find((day) =>
      matches.some(
        (m) =>
          m.date === day &&
          (m.status === 'live' ||
            (!finalScore(m) && seasonTime(m).getTime() + 90 * 60000 >= now.getTime()))
      )
    ) || days.at(-1)
  );
}
// A published live game takes priority. The evening selector also works for past dates.
export function arenaMatch(matches, day = '', now = new Date()) {
  const games = matches
    .filter((m) => !day || m.date === day)
    .sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));
  return (
    games.find((m) => m.status === 'live') ||
    games.find(
      (m) => m.status !== 'final' && seasonTime(m).getTime() + 90 * 60000 > now.getTime()
    ) ||
    games.at(-1)
  );
}
// A team registration alone does not identify who is playing in a particular game.
export function courtPlayers(match, data, league, side) {
  const ids = match.onCourt?.[side];
  const team = league.resolve(match[side]);
  if (!team || !Array.isArray(ids) || ids.length > 5 || new Set(ids).size !== ids.length) return [];
  const roster = new Map(data.players.filter((p) => p.team === team.id).map((p) => [p.id, p]));
  return ids.every((id) => roster.has(id)) ? ids.map((id) => roster.get(id)) : [];
}
export function nextMatchesFor(teamId, data, league) {
  return data.matches.filter(
    (m) => league.resolve(m.home)?.id === teamId || league.resolve(m.away)?.id === teamId
  );
}
export function icsFile(games, league, lang) {
  const escape = (s) =>
    String(s)
      .replace(/\\/g, '\\\\')
      .replace(/\r?\n/g, '\\n')
      .replace(/,/g, '\\,')
      .replace(/;/g, '\\;');
  const iso = (d) =>
    d
      .toISOString()
      .replace(/[-:]/g, '')
      .replace(/\.\d{3}/, '');
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//ISKER Cup//Atyrau Basketball//KK',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
  ];
  const stamp = iso(new Date());
  for (const m of games) {
    const start = seasonTime(m);
    lines.push(
      'BEGIN:VEVENT',
      'UID:iskercup-2026-27-' + m.id + '@iskercup.kz',
      'SEQUENCE:' + league.revision,
      'DTSTAMP:' + stamp,
      'DTSTART:' + iso(start),
      'DTEND:' + iso(new Date(start.getTime() + 90 * 60000)),
      'SUMMARY:' +
        escape(league.side(m.home, lang) + ' — ' + league.side(m.away, lang) + ' · ISKER Cup'),
      'LOCATION:' + escape(translate(lang, 'Атырау, Қазақстан', 'Атырау, Казахстан')),
      'DESCRIPTION:' + escape(stageLabel(m.stage, lang, m.stageNo) + ' · ISKER Cup 5×5'),
      'END:VEVENT'
    );
  }
  lines.push('END:VCALENDAR');
  const enc = new TextEncoder();
  function fold(line) {
    const out = [];
    let cur = '',
      n = 0;
    for (const c of line) {
      const size = enc.encode(c).length;
      if (n + size > 73) {
        out.push(cur);
        cur = ' ';
        n = 1;
      }
      cur += c;
      n += size;
    }
    out.push(cur);
    return out.join('\r\n');
  }
  return lines.map(fold).join('\r\n') + '\r\n';
}
