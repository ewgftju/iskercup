import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile } from 'node:fs/promises';
import { makeLeague, icsFile, isRegular, upcomingDay, dateLabel } from '../src/league.js';
import { patchMatch } from './protocol.mjs';
const season = JSON.parse(await readFile(new URL('../data/season.json', import.meta.url), 'utf8'));
test('published schedule contains one complete round robin and the supplied medal order', () => {
  assert.equal(season.teams.length, 8);
  assert.equal(season.matches.length, 36);
  assert.equal(new Set(season.matches.map((x) => x.date)).size, 18);
  const reg = season.matches.filter(isRegular);
  assert.equal(reg.length, 28);
  assert.equal(new Set(reg.map((x) => [x.home, x.away].sort().join('-'))).size, 28);
  for (let tour = 1; tour <= 7; tour++)
    assert.equal(
      new Set(reg.filter((x) => x.stage === 'r' + tour).flatMap((x) => [x.home, x.away])).size,
      8
    );
  const m33 = season.matches.find((x) => x.id === 33);
  assert.deepEqual([m33.home, m33.away], ['w29', 'w32']);
  assert.deepEqual(
    season.matches.slice(-2).map((m) => [m.stage, m.time]),
    [
      ['bronze', '17:30'],
      ['final', '19:30'],
    ]
  );
});
test('draw, standings, forfeit points, confirmed seeds and progression are independent', () => {
  const s = structuredClone(season);
  s.draw = {};
  s.officialOrder = [];
  s.matches = s.matches.map((x) => ({
    ...x,
    status: 'scheduled',
    score: null,
    quarters: [],
    events: [],
  }));
  const L = makeLeague(s);
  assert.equal(L.side('d2', 'ru'), 'Команда 2');
  assert.equal(L.side('r1', 'kk'), '1-орын');
  const ids = s.teams.map((t) => t.id);
  s.draw = Object.fromEntries(ids.map((id, i) => [i + 1, id]));
  assert.equal(L.resolve('d1').id, ids[0]);
  patchMatch(s, 1, { status: 'final', score: [80, 74] });
  assert.deepEqual([L.standings()[0].pts, L.standings()[1].pts], [2, 1]);
  patchMatch(s, 2, { status: 'final', score: [20, 0], forfeit: 'away' });
  assert.equal(L.standings().find((r) => r.team.id === ids[6]).pts, 0);
  assert.equal(L.resolve('r1'), undefined);
  s.officialOrder = ids;
  for (const n of [29, 30, 31, 32, 33, 34]) patchMatch(s, n, { status: 'final', score: [70, 65] });
  assert.equal(L.resolve('w33').id, ids[0]);
  assert.equal(L.resolve('l33').id, ids[3]);
});
test('ticket is local to Atyrau and contains both events for the evening', () => {
  const s = structuredClone(season);
  s.draw = {};
  for (const m of s.matches) {
    m.status = 'scheduled';
    m.score = null;
  }
  const games = s.matches.filter((m) => m.date === '2026-12-18');
  const ics = icsFile(games, makeLeague(s), 'kk');
  assert.equal((ics.match(/BEGIN:VEVENT/g) || []).length, 2);
  assert.match(ics, /DTSTART:20261218T150000Z/);
  assert.match(ics, /DTSTART:20261218T163000Z/);
  assert.equal(upcomingDay(s.matches, new Date('2027-01-05T00:00:00Z')), '2027-01-15');
  assert.equal(dateLabel('2026-12-18', 'kk', 'weekday'), 'жұма');
  assert.equal(dateLabel('2027-03-07', 'ru', 'long'), '7 марта');
});
test('editing a protocol keeps previous events, rejects contradictory finals and permits corrections', () => {
  const s = structuredClone(season);
  s.matches[0] = { ...s.matches[0], status: 'scheduled', score: null, events: [], quarters: [] };
  const event = {
    period: 4,
    remaining: 90,
    home: 68,
    away: 65,
    label: { kk: 'Екі ұпай', ru: 'Два очка' },
  };
  patchMatch(s, 1, { status: 'live', score: [68, 65], period: 4, clock: '01:30', event });
  patchMatch(s, 1, { event });
  assert.equal(s.matches[0].events.length, 1);
  assert.throws(() => patchMatch(s, 1, { status: 'final', score: [70, 70] }));
  patchMatch(s, 1, {
    status: 'final',
    score: [70, 65],
    quarters: [
      [15, 15],
      [15, 20],
      [20, 10],
      [20, 20],
    ],
  });
  assert.equal(s.matches[0].score[0], 70);
});
