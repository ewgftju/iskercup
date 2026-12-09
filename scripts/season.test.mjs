import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile } from 'node:fs/promises';
import {
  makeLeague,
  icsFile,
  isRegular,
  upcomingDay,
  dateLabel,
  arenaMatch,
  courtPlayers,
} from '../src/league.js';
import {
  createHallCamera,
  HALL_FRAME,
  COURT_SPOTS,
  shortestTurn,
} from '../scenes/arena/hall-camera.js';
import { createHallModel } from '../scenes/arena/court-model.js';
import { kitColors, kitDirectory } from '../src/kits.js';
import { assetTeam, setData } from '../src/ui.js';
import { teamPage } from '../src/views.js';
import { patchMatch } from './protocol.mjs';
const season = JSON.parse(await readFile(new URL('../data/season.json', import.meta.url), 'utf8'));
test('publishing a substitution updates one bench atomically and accepts a withdrawn lineup', () => {
  const s = structuredClone(season);
  const [a, b] = s.teams;
  const game = s.matches[0];
  s.draw = { 1: a.id, 8: b.id };
  s.players = [
    { id: 'p-a', team: a.id },
    { id: 'p-b', team: b.id },
    { id: 'p-a2', team: a.id },
  ];
  patchMatch(s, game.id, { onCourt: { home: ['p-a'], away: ['p-b'] } });
  patchMatch(s, game.id, { onCourt: { home: ['p-a2'] } });
  assert.deepEqual(courtPlayers(game, s, makeLeague(s), 'away'), [s.players[1]]);
  for (const ids of [['p-b'], ['p-a', 'p-a'], ['unknown'], Array(6).fill('p-a')]) {
    assert.throws(() => patchMatch(s, game.id, { onCourt: { home: ids } }));
    assert.deepEqual(game.onCourt.home, ['p-a2']);
  }
  patchMatch(s, game.id, { onCourt: { home: [] } });
  assert.deepEqual(game.onCourt.away, ['p-b']);
  patchMatch(s, game.id, { onCourt: null });
  assert.deepEqual(courtPlayers(game, s, makeLeague(s), 'away'), []);
});
test('the hall follows the game on court and lets a visitor revisit another evening', () => {
  const [first, second, third] = season.matches.map((m) => ({ ...m, status: 'scheduled' }));
  const games = [third, second, first],
    before = new Date('2026-12-09T00:00:00Z');
  assert.equal(arenaMatch(games, '', before).id, first.id);
  second.status = 'live';
  assert.equal(arenaMatch(games, '', before).id, second.id);
  assert.equal(arenaMatch(games, third.date, before).id, third.id);
  second.status = 'scheduled';
  first.status = 'final';
  assert.equal(arenaMatch(games, first.date, before).id, second.id);
  second.status = 'final';
  assert.equal(arenaMatch(games, first.date, before).id, second.id);
  assert.equal(arenaMatch(games, '2027-01-01', before), undefined);
});
test('the court projection anchors both benches and the scorer table', () => {
  const front = createHallCamera(0),
    side = createHallCamera(105);
  for (const point of Object.values(COURT_SPOTS)) {
    assert.notDeepEqual(front.project(...point), side.project(...point));
    assert.ok(side.project(...point).every(Number.isFinite));
  }
});
test('a full orbit closes the circle and the GPU and clickable map agree from every side', () => {
  const anchors = [...Object.values(COURT_SPOTS), [12.425, 0, 3.05]];
  for (const pitch of [19, 33, 61, 69]) {
    for (const angle of [-721, -1, 0, 36, 89, 180, 270, 359, 360, 719]) {
      const c = createHallCamera(angle, pitch),
        turn = createHallCamera(angle + 360, pitch);
      const [x, y, w, h] = HALL_FRAME,
        matrix = c.matrix([x, y, w, h]);
      for (const p of anchors) {
        const [sx, sy] = c.project(...p),
          [sx2, sy2] = turn.project(...p);
        assert.ok(Math.hypot(sx2 - sx, sy2 - sy) < 0.00001);
        const [a, b, z] = p;
        const px = matrix[0] * a + matrix[4] * b + matrix[8] * z + matrix[12];
        const py = matrix[1] * a + matrix[5] * b + matrix[9] * z + matrix[13];
        assert.ok(Math.abs(sx - (x + ((px + 1) * w) / 2)) < 0.0001);
        assert.ok(Math.abs(sy - (y + ((1 - py) * h) / 2)) < 0.0001);
      }
    }
  }
  assert.equal(shortestTurn(359, 1), 2);
  const m = createHallModel();
  for (const f of m.faces) {
    assert.ok(
      f.points.length >= 3 && f.points.every((p) => p.length === 3 && p.every(Number.isFinite))
    );
    if (f.uv) assert.equal(f.uv.length, f.points.length);
  }
  assert.ok(
    m.faces.some((f) => f.material === 'floor') &&
      m.faces.filter((f) => f.material === 'board').length >= 2
  );
});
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
test('every uniform card goes directly to its team profile and remains a native link', () => {
  setData(season);
  for (const lang of ['ru', 'kk']) {
    const directory = kitDirectory(season.teams.map(assetTeam), lang, 'supros');
    assert.equal((directory.match(/<a class="kit-choice"/g) || []).length, season.teams.length);
    assert.doesNotMatch(directory, /data-profile|class="kit-profile"/);
    assert.match(directory, /data-team="supros" data-preview="true"/);
    for (const team of season.teams) {
      assert.ok(directory.includes('href="#team/' + team.id + '"'));
      const profile = teamPage(team.id);
      assert.ok(profile.includes('data-mode="uniform" data-selected="' + team.id + '"'));
      assert.ok(profile.includes('href="#teams?team=' + team.id + '"'));
      assert.match(profile, /class="metrics"/);
      assert.match(profile, /club-roster/);
    }
  }
});
test('every concept kit has distinct locker, front and back renders, and both interactive models ship', async () => {
  const ids = [...kitColors.keys()];
  assert.equal(new Set([...kitColors.values()].map(([primary]) => primary)).size, ids.length);
  const kitFile = (path) => readFile(new URL('../assets/kits/' + path, import.meta.url));
  for (const view of ['locker', 'front', 'back']) {
    const bodies = await Promise.all(ids.map((id) => kitFile(view + '/' + id + '.webp')));
    assert.equal(new Set(bodies.map((b) => b.toString('base64'))).size, ids.length);
    for (const image of bodies) assert.equal(image.toString('ascii', 8, 12), 'WEBP');
  }
  for (const id of ids.filter((id) => id !== 'isker')) {
    const image = await kitFile('map/' + id + '.webp');
    assert.equal(image.toString('ascii', 8, 12), 'WEBP');
  }
  for (const model of ['uniform', 'studio']) {
    const bytes = await kitFile(model + '.glb');
    assert.equal(bytes.toString('ascii', 0, 4), 'glTF');
    assert.equal(bytes.readUInt32LE(8), bytes.length);
    const gltf = JSON.parse(bytes.toString('utf8', 20, 20 + bytes.readUInt32LE(12)));
    assert.ok(gltf.meshes.length > 0);
    assert.ok(gltf.images.every((image) => image.bufferView !== undefined));
    if (model === 'uniform') {
      assert.ok(![...gltf.meshes, ...gltf.nodes].some((part) => /shorts/i.test(part.name)));
      assert.ok(gltf.meshes.some((m) => /v-neck/i.test(m.name)));
      const fabric = gltf.materials.find((m) => m.name === 'KitFabric');
      assert.ok(fabric.normalTexture && fabric.pbrMetallicRoughness.baseColorTexture);
    }
  }
});
