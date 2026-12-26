import { jerseyNumber, makeLeague, translate, localText, dateLabel, stageLabel, teamName } from './league.js';
import { icon } from './graphics.js';
import { displayRoster } from './demo-rosters.js';
export let lang = 'kk',
  season,
  league,
  roster;
export function setLang(l) {
  lang = l === 'ru' ? 'ru' : 'kk';
  document.documentElement.lang = lang;
}
// Both the directory and its illustrations use the same page boundaries.
export const playerPageSize = 12;
export const byName = (a, b, locale = lang) =>
  localText(a.name, locale).localeCompare(localText(b.name, locale), locale) ||
  String(a.id).localeCompare(String(b.id));
// A scoreless appearance still ranks ahead of players waiting for their first game.
const points = player => player.stats?.gp === 0 ? -1 : player.stats?.pts ?? -1;
export const byPoints = (a, b, locale = lang) => points(b) - points(a) || byName(a, b, locale);

// The catalogue follows the last number worn on court, without altering registrations.
const worn = new Map();
export function playerKitNumber(player) {
  return worn.get(player.id) ?? jerseyNumber(player);
}
export function setData(s) {
  worn.clear();
  const games = s.matches.filter(m => m.status === 'final' && m.boxscore)
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  for (const game of games) {
    for (const side of [game.boxscore.home, game.boxscore.away]) {
      for (const p of side?.players || []) {
        if (p.id && p.minutes && p.minutes !== '0:00' && p.minutes !== '00:00' && /^\d{1,2}$/.test(p.number)) {
          worn.set(p.id, p.number);
        }
      }
    }
  }
  season = s;
  league = makeLeague(s);
  roster = displayRoster(s);
}
export const t = (k, r) => translate(lang, k, r);
export const l = (x) => localText(x, lang);
export const date = (x, style) => dateLabel(x, lang, style);
export const stage = (x, stageNo) => stageLabel(x, lang, stageNo);
export const name = (x) => teamName(x, lang);
export const E = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  );
export function publicUrl(url) {
  if (!url) return '';
  try {
    const u = new URL(url, location.href);
    return ['http:', 'https:'].includes(u.protocol) ? u.href : '';
  } catch {
    return '';
  }
}
export function url(path, params = {}) {
  const q = new URLSearchParams(Object.entries(params).filter(([, v]) => v != null && v !== ''));
  return '#' + path + (q.size ? '?' + q : '');
}
export const link = (path, label, cls = 'quiet', ic = '') =>
  '<a class="' + cls + '" href="' + E(path) + '">' + (ic ? icon(ic, 17) : '') + E(label) + '</a>';
export function teamMark(team, s = '') {
  if (!team)
    return (
      '<span class="team-mark neutral ' + s + '" aria-hidden="true">' + icon('ball', 19) + '</span>'
    );
  return team.brand
    ? '<span class="team-mark ' +
        s +
        '"><img loading="lazy" alt="" src="/assets/brands/' +
        E(team.brand + '.' + (team.brandFormat || 'webp')) +
        '"></span>'
    : '<span aria-hidden="true" class="team-mark initials ' +
        s +
        '" style="--team:' +
        E(team.color) +
        '">' +
        E(team.code) +
        '</span>';
}
export function head(kicker, title, desc = '') {
  return (
    '<header class="page-title"><div class="kicker"><i></i>' +
    E(kicker) +
    '</div><h1>' +
    E(title) +
    '</h1>' +
    (desc ? '<p>' + E(desc) + '</p>' : '') +
    '</header>'
  );
}
export const back = (path, label) =>
  '<a href="' + E(path) + '" class="back">' + icon('chev', 14) + E(label) + '</a>';
export function empty(ic, heading, body) {
  return (
    '<div class="empty">' +
    icon(ic, 26) +
    '<div><h3>' +
    E(heading) +
    '</h3><p>' +
    E(body) +
    '</p></div></div>'
  );
}
export const scoreLabel = (m) =>
  Array.isArray(m.score) && ['final', 'live'].includes(m.status) ? m.score.join(' : ') : m.time;
const overtime = m => m.status === 'final' && m.quarters?.length > 4
  ? ' · ' + (m.quarters.length > 5 ? m.quarters.length - 4 : '') + 'ОТ' : '';
export function status(m) {
  if (m.status === 'live') return t('Ойын жүріп жатыр', 'Идёт матч');
  if (m.status === 'final') return t('Аяқталды', 'Завершён') + overtime(m);
  return t('Кесте бойынша', 'В расписании');
}
export function matchRow(m) {
  const home = league.resolve(m.home),
    away = league.resolve(m.away);
  const live = m.status === 'live' ? ' live' : '';
  return (
    '<a class="matchrow' +
    live +
    '" href="#match/' +
    m.id +
    '"><span class="match-round">' +
    E(stage(m.stage, m.stageNo)) +
    '</span><span class="side home">' +
    teamMark(home) +
    '<b>' +
    E(league.side(m.home, lang)) +
    '</b></span><span class="match-score">' +
    E(scoreLabel(m)) +
    (live ? '<small>LIVE</small>' : '<small>№ ' + E(m.id) + overtime(m) + '</small>') +
    '</span><span class="side away">' +
    teamMark(away) +
    '<b>' +
    E(league.side(m.away, lang)) +
    '</b></span><span class="row-action" aria-hidden="true">' +
    icon('chev', 15) +
    '</span></a>'
  );
}
export function groupRows(games) {
  const groups = Map.groupBy
    ? Map.groupBy(games, (x) => x.date)
    : games.reduce((map, m) => {
        if (!map.has(m.date)) map.set(m.date, []);
        map.get(m.date).push(m);
        return map;
      }, new Map());
  return [...groups]
    .map(
      ([day, items]) =>
        '<section class="match-day"><header><h3>' +
        E(date(day)) +
        ' <small>' +
        E(date(day, 'weekday')) +
        '</small></h3>' +
        link('#ticket/' + day, t('Афиша', 'Афиша дня'), 'mini-link', 'ticket') +
        '</header>' +
        items.map(matchRow).join('') +
        '</section>'
    )
    .join('');
}
export function selectField(key, label, options, current = '') {
  return (
    '<label class="field"><span>' +
    E(label) +
    '</span><select data-filter="' +
    E(key) +
    '">' +
    options
      .map(
        ([id, n]) =>
          '<option value="' +
          E(id) +
          '"' +
          (String(id) === String(current) ? ' selected' : '') +
          '>' +
          E(n) +
          '</option>'
      )
      .join('') +
    '</select></label>'
  );
}
export const assetTeam = (team) => ({
  id: team.id,
  name: name(team),
  code: team.code,
  color: team.color,
});
export function notify(txt) {
  const box = document.getElementById('notice');
  box.textContent = '';
  requestAnimationFrame(() => (box.textContent = txt));
}
export function saveFile(contents, type, filename) {
  const blob = contents instanceof Blob ? contents : new Blob([contents], { type });
  const a = document.createElement('a');
  const href = URL.createObjectURL(blob);
  a.href = href;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(href), 2000);
}
export async function sharePage(title, hash = '') {
  const href = hash ? new URL(hash, location.href).href : location.href;
  if (navigator.share) {
    try {
      await navigator.share({ title, url: href });
      return;
    } catch (e) {
      if (e.name === 'AbortError') return;
    }
  }
  try {
    await navigator.clipboard.writeText(href);
    notify(t('Сілтеме көшірілді', 'Ссылка скопирована'));
  } catch {
    const field = document.createElement('input');
    field.value = href;
    field.setAttribute('readonly', '');
    document.getElementById('content').append(field);
    field.focus();
    field.select();
  }
}
