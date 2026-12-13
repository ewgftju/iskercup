import { readFile, writeFile, rename } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { makeLeague, courtPlayers } from '../src/league.js';
const numeric = (n) => Number.isSafeInteger(n) && n >= 0;
function requireValue(ok, message) {
  if (!ok) throw new Error(message);
}
const pair = (x) => Array.isArray(x) && x.length === 2 && x.every(numeric);
const plain = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
const textOrPair = (x) =>
  typeof x === 'string' ||
  (plain(x) && Object.keys(x).every((k) => ['kk', 'ru'].includes(k) && typeof x[k] === 'string'));
export function patchMatch(season, id, patch) {
  const m = season.matches.find((m) => m.id === Number(id));
  requireValue(m, 'Unknown match');
  requireValue(plain(patch), 'Supply a JSON object');
  const allowed = [
    'status',
    'score',
    'period',
    'clock',
    'quarters',
    'event',
    'events',
    'stats',
    'forfeit',
    'protocolUrl',
    'broadcastUrl',
    'onCourt',
  ];
  for (const k of Object.keys(patch))
    requireValue(allowed.includes(k), 'Unknown protocol field: ' + k);
  const { event, ...fields } = patch;
  const next = { ...m, ...fields };
  if (patch.onCourt != null) {
    requireValue(plain(patch.onCourt), 'Use home and away arrays of registered player IDs');
    next.onCourt = { ...m.onCourt, ...patch.onCourt };
    const league = makeLeague(season);
    for (const [side, ids] of Object.entries(patch.onCourt)) {
      requireValue(side === 'home' || side === 'away', 'Unknown lineup side');
      requireValue(
        Array.isArray(ids) &&
          ids.length <= 5 &&
          courtPlayers(next, season, league, side).length === ids.length,
        'List up to five different registered players for the selected team'
      );
    }
  }
  requireValue(['scheduled', 'live', 'final'].includes(next.status), 'Unknown match status');
  requireValue(
    next.status === 'scheduled' ? next.score === null : pair(next.score),
    'Use a home/away score for a live or finished match'
  );
  if (next.status === 'final')
    requireValue(next.score[0] !== next.score[1], 'A final basketball score cannot be tied');
  if (next.period != null)
    requireValue(Number.isSafeInteger(next.period) && next.period > 0, 'Invalid period');
  if (next.clock != null)
    requireValue(/^(?:0?\d|10):[0-5]\d$/.test(next.clock), 'Use mm:ss for the game clock');
  if (next.quarters != null)
    requireValue(
      Array.isArray(next.quarters) && next.quarters.every(pair),
      'Invalid quarter scores'
    );
  if (next.forfeit != null)
    requireValue(['home', 'away'].includes(next.forfeit), 'Invalid forfeiting team');
  if (next.stats != null)
    for (const s of ['home', 'away']) {
      if (next.stats[s] != null)
        requireValue(
          plain(next.stats[s]) && Object.values(next.stats[s]).every(numeric),
          'Invalid team statistics'
        );
    }
  for (const key of ['protocolUrl', 'broadcastUrl'])
    if (next[key] != null) requireValue(/^https:\/\//.test(next[key]), 'Use a public HTTPS link');
  if (event !== undefined) {
    requireValue(!Object.hasOwn(patch, 'events'), 'Use event or events at a time');
    const entries = next.events || [];
    next.events = entries.some((e) => JSON.stringify(e) === JSON.stringify(event))
      ? entries
      : [...entries, event];
  }
  if (next.events !== undefined) {
    requireValue(Array.isArray(next.events), 'Events must be an array');
    for (const e of next.events) {
      requireValue(
        plain(e) &&
          Number.isSafeInteger(e.period) &&
          e.period >= 1 &&
          numeric(e.remaining) &&
          e.remaining <= (e.period <= 4 ? 600 : 300) &&
          numeric(e.home) &&
          numeric(e.away) &&
          (e.label == null || textOrPair(e.label)),
        'Invalid clock or cumulative score in event'
      );
    }
  }
  requireValue(
    next.status !== 'final' ||
      !next.quarters?.length ||
      (next.quarters.reduce((s, q) => s + q[0], 0) === next.score[0] &&
        next.quarters.reduce((s, q) => s + q[1], 0) === next.score[1]),
    'Quarter totals must match the final score'
  );
  if (JSON.stringify(m) !== JSON.stringify(next)) {
    Object.assign(m, next);
    season.revision = (season.revision ?? 0) + 1;
  }
  return season;
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const path = new URL('../data/season.json', import.meta.url);
  const season = JSON.parse(await readFile(path, 'utf8'));
  patchMatch(season, process.env.MATCH_ID, JSON.parse(process.env.MATCH_PROTOCOL || 'null'));
  const tmp = new URL('../data/.season.next', import.meta.url);
  await writeFile(tmp, JSON.stringify(season, null, 2) + '\n');
  await rename(tmp, path);
}
