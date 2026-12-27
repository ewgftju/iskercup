import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile } from 'node:fs/promises';
import {
  makeLeague,
  nextMatchesFor,
  acceptsSeason,
  icsFile,
  isRegular,
  upcomingDay,
  currentGameDay,
  dateLabel,
  arenaMatch,
  courtPlayers,
  jerseyNumber,
} from '../src/league.js';
import { eveningPanel } from '../src/arena-panel.js';
import {
  createHallCamera,
  HALL_FRAME,
  COURT_SPOTS,
  shortestTurn,
} from '../scenes/arena/hall-camera.js';
import { createHallModel } from '../scenes/arena/court-model.js';
import { samplePlay, PLAY_DURATION, focusBounds } from '../scenes/arena/demo-play.js';
import { createContactShadows } from '../scenes/arena/contact-shadows.js';
import { createAthleteMesh } from '../scenes/arena/athlete-mesh.js';
import { courtUniforms, kitColors, kitDirectory, lockerPhoto, lockerProfile } from '../src/kits.js';
import { assetTeam, setData } from '../src/ui.js';
import { displayRoster } from '../src/demo-rosters.js';
import { playersPage, coachingStaff, teamRole } from '../src/players.js';
import { about, calendar, home, matchPage, media, playoffs, playerPage, standings, teamPage, teams as teamsPage } from '../src/views.js';
import { patchMatch } from './protocol.mjs';
const season = JSON.parse(await readFile(new URL('../data/season.json', import.meta.url), 'utf8'));
test('a delayed poll cannot revert a submitted roster or newer match data', () => {
  const old = structuredClone(season);
  delete old.revision;
  old.players = old.players.filter(p => p.team !== 'egmg');
  assert.equal(acceptsSeason(season, old), false);
  assert.equal(acceptsSeason(null, season), true);
  const fresh = structuredClone(season);
  const update = {status:'live', score:[2, 0]};
  patchMatch(fresh, 1, update);
  assert.equal(fresh.revision, season.revision + 1);
  assert.equal(acceptsSeason(season, fresh), true);
  assert.equal(acceptsSeason(fresh, season), false);
  patchMatch(fresh, 1, update);
  assert.equal(fresh.revision, season.revision + 1);
});
test('publishing a substitution updates one bench atomically and accepts a withdrawn lineup', () => {
  const s = structuredClone(season);
  const [a, b] = s.teams;
  const game = s.matches[0];
  s.draw = { [game.home.slice(1)]: a.id, [game.away.slice(1)]: b.id };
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
test('the demo carries ten stable players and one continuous ball through both possessions', () => {
  const opening = samplePlay(0);
  const phases = new Set();
  const shotEnds = new Set();
  let previous = opening;
  const steps = Math.ceil(PLAY_DURATION * 30);
  for (let i = 1; i <= steps; i++) {
    const frame = samplePlay(i * PLAY_DURATION / steps);
    const ball = frame.ball;
    assert.equal(frame.players.length, 10);
    for (const [index, p] of frame.players.entries()) {
      assert.equal(p.index, index);
      assert.ok(Math.abs(p.x) <= 14 && Math.abs(p.z) <= 7.5 && p.jump >= 0);
      assert.ok(Math.hypot(p.x - previous.players[index].x, p.z - previous.players[index].z) < .26);
    }
    assert.ok(ball.h >= .13 && ball.h < 6);
    assert.ok(Math.hypot(ball.x - previous.ball.x, ball.z - previous.ball.z, ball.h - previous.ball.h) < .48);
    phases.add(frame.phase);
    if (ball.h > 3.05 && frame.phase === 'shot') shotEnds.add(Math.sign(ball.x));
    previous = frame;
  }
  for (const phase of ['dribble', 'pass', 'shot', 'net', 'carom']) assert.ok(phases.has(phase));
  assert.deepEqual(shotEnds, new Set([-1, 1]));
  assert.ok(Math.hypot(previous.ball.x - opening.ball.x, previous.ball.z - opening.ball.z) < .0001);
});
test('planted shoes stay put through cuts, screens, jumps and the loop seam', () => {
  let previous = samplePlay(0);
  const contacts = new Array(20).fill(0);
  const events = new Set();
  const steps = Math.round(PLAY_DURATION * 60);
  for (let i = 1; i <= steps; i++) {
    const frame = samplePlay(i * PLAY_DURATION / steps);
    for (const p of frame.players) {
      const old = previous.players[p.index];
      const turn = p.heading - old.heading;
      assert.ok(Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) < .11);
      for (const q of frame.players) {
        if (q.index > p.index) assert.ok(Math.hypot(p.x - q.x, p.z - q.z) > .78);
      }
      for (const [side, foot] of p.feet.entries()) {
        const last = old.feet[side];
        assert.ok(foot.lift >= 0);
        if (foot.lift + last.lift + p.jump + old.jump < 1e-9) {
          assert.ok(Math.hypot(foot.x - last.x, foot.z - last.z) < 1e-7);
          contacts[p.index * 2 + side]++;
        }
      }
      if (p.cross > .85 && frame.ball.h < .5) events.add('crossover');
      if (p.screen > .9 && p.speed < .3) events.add('screen');
      if (p.jump > .13 && p.contest > .8) events.add('contest');
      if (p.jump > .13 && p.rebound > .8) events.add('rebound');
      if (p.jump > .13 && p.follow > .8) events.add(p.finish ? 'layup' : 'jumper');
    }
    previous = frame;
  }
  assert.ok(contacts.every(count => count > steps * .2));
  assert.deepEqual(events, new Set(['crossover', 'screen', 'contest', 'rebound', 'layup', 'jumper']));
});
test('close-up tracks both possessions continuously inside the cached court at every pitch', () => {
  const cameras = [19, 40, 69].flatMap(pitch =>
    [0, 58, 95, 148, 180, 238, 328].map(yaw => createHallCamera(yaw, pitch)));
  const limits = [0, 1, 2].map(axis => {
    const values = focusBounds.map(p => p[axis]);
    return [Math.min(...values), Math.max(...values)];
  });
  let prior = samplePlay(0).focus;
  const steps = Math.round(PLAY_DURATION * 30);
  for (let i = 1; i <= steps; i++) {
    const { ball, focus } = samplePlay(i * PLAY_DURATION / steps);
    assert.ok(Math.hypot(...focus.map((v, k) => v - prior[k])) < .16);
    assert.ok(focus.every((v, k) => v >= limits[k][0] && v <= limits[k][1]));
    for (const camera of cameras) {
      const [x, y] = camera.project(ball.x, ball.z, ball.h);
      for (const compact of [true, false]) {
        const [left, top, w, h] = camera.closeFrame(focus, compact);
        assert.ok(x > left + 5 && x < left + w - 5 && y > top + 5 && y < top + h - 5);
      }
    }
    prior = focus;
  }
});
test('the arena follows actual kits when slots resolve and reserves demo colours for unknown sides', () => {
  const s = structuredClone(season);
  s.draw = { 1: 'isker', 6: 'supros', 3: 'kursai', 2: 'dostyq' };
  const league = makeLeague(s);
  const kitsFor = (match) => courtUniforms([league.resolve(match.home), league.resolve(match.away)]);
  assert.deepEqual(kitsFor(s.matches[0]).map((kit) => kit.body), [kitColors.get('isker'), '#f1f3f2']);
  assert.deepEqual(kitsFor(s.matches[1]).map((kit) => kit.body), ['kursai', 'dostyq'].map((id) => kitColors.get(id)));
  const demo = courtUniforms([null, null]);
  assert.notEqual(demo[0].body, demo[1].body);
  const same = { id: 'guest', kitColor: demo[0].body };
  const mixed = courtUniforms([null, same], [[], [{ number: 99 }]]);
  assert.notEqual(mixed[0].body, mixed[1].body);
  assert.equal(mixed[1].body, same.kitColor);
  assert.equal(mixed[1].numbers[0], 99);
  assert.deepEqual(s.matches.map(m => m.score), season.matches.map(m => m.score));
});
test('SUPROS uses its two pinstriped kits on either side of a fixture and keeps individual numbers', () => {
  const team = season.teams.find(t => t.id === 'supros'), green = {id:'guest', kitColor:'#287c81'}, white = {id:'guest', kitColor:'#ede6d0'};
  for (const index of [0, 1]) {
    const picked = opponent => {
      const teams = [opponent, opponent], lineups = [[], []];
      teams[index] = team;
      lineups[index] = [{number: 0}, {number: 24}];
      return courtUniforms(teams, lineups)[index];
    };
    const light = picked(green), teal = picked(white);
    assert.equal(light.trim, teal.body);
    assert.equal(teal.trim, light.body);
    assert.notEqual(light.stripe, teal.stripe);
    assert.equal(teal.body, kitColors.get('supros'));
    assert.deepEqual(light.numbers.slice(0, 2), [0, 24]);
    assert.deepEqual(picked(null), teal);
    const uniforms = [null, null];
    uniforms[index] = index === 0 ? light : teal;
    for (const low of [false, true]) {
      const actor = createAthleteMesh(low), frame = samplePlay(1);
      const blank = actor.update(frame, uniforms.map(kit => kit && {...kit, stripe: null})).count;
      const print = actor.update(frame, uniforms);
      assert.ok(print.count > blank && print.vertices.every(Number.isFinite));
    }
  }
});
test('ISKER and Pride keep their submitted prints and roster numbers across both renderers', () => {
  const clubs = ['isker', 'pride'].map(id => season.teams.find(team => team.id === id));
  const kits = courtUniforms(clubs, [[{number: 0}], [{number: 77}]]);
  assert.equal(kits[0].body, '#49317f');
  assert.equal(kits[0].stripe, '#332345');
  assert.equal(kits[0].numbers[0], 0);
  assert.equal(kits[1].trim, '#f6bd0d');
  assert.equal(kits[1].numbers[0], 77);
  for (const [side, club] of clubs.entries()) {
    const kit = kits[side];
    const clash = {id:'guest', kitColor:kit.body};
    for (const pair of [[club, clash], [clash, club]]) {
      const uniforms = courtUniforms(pair);
      const own = uniforms[pair.indexOf(club)], opponent = uniforms[pair.indexOf(clash)];
      assert.equal(own.body, kit.body);
      assert.notEqual(opponent.body, kit.body);
      assert.equal(opponent.scrollwork, undefined);
      assert.equal(opponent.stripe, undefined);
    }
    for (const low of [false, true]) {
      const actor = createAthleteMesh(low);
      const frame = {players:[samplePlay(1).players[0]]};
      const plain = actor.update(frame, [{...kit, stripe:undefined, scrollwork:false}]).count;
      const printed = actor.update(frame, [kit]);
      assert.ok(printed.count > plain && printed.vertices.every(Number.isFinite));
      assert.equal(actor.update(frame, [{...kit, stripe:undefined, scrollwork:false}]).count, plain);
    }
  }
});
test('Dostyq and Pride retain contrasting prints on their black kits in both fixture orders', () => {
  const clubs = ['dostyq','pride'].map(id => season.teams.find(team => team.id === id));
  for (const teams of [clubs, clubs.toReversed()]) {
    const index = teams.indexOf(clubs[0]);
    const kits = courtUniforms(teams, [[{number:0}], [{number:0}]]);
    const kit = kits[index];
    assert.equal(kit.splash, true);
    assert.equal(kit.numbers[0], 0);
    assert.equal(kits[1 - index].scrollwork, true);
    for (const low of [true, false]) {
      const model = createAthleteMesh(low);
      const frame = {players:[samplePlay(1).players[index * 5]]};
      const rendered = model.update(frame, kits);
      assert.ok(rendered.vertices.every(Number.isFinite));
      const cyanVertices = vertices => {
        let count = 0;
        for (let i = 3; i < vertices.length; i += 6)
          if (vertices[i] < .1 && vertices[i+1] > .6 && vertices[i+2] > .6) count++;
        return count;
      };
      const printed = cyanVertices(rendered.vertices);
      const plain = model.update(frame, kits.map(kit => ({...kit, splash:false})));
      assert.ok(printed > cyanVertices(plain.vertices));
    }
  }
});
test('both renderers receive finite coloured triangles for a full, articulated squad', () => {
  const kits = courtUniforms([null, null]);
  for (const simplified of [true, false]) {
    const model = createAthleteMesh(simplified);
    const first = model.update(samplePlay(0), kits);
    const initial = first.vertices.slice(0, 6 * 90);
    const next = model.update(samplePlay(2), kits);
    assert.equal(next.count % 3, 0);
    assert.equal(next.vertices.length, next.count * 6);
    assert.ok(next.count > 3000 && next.vertices.every(Number.isFinite));
    assert.notDeepEqual(next.vertices.slice(0, initial.length), initial);
    const shadows = createContactShadows();
    for (const seconds of [3.65, 7.25, 7.7, 19.55, 22.65, 24.2, 24.7]) {
      const frame = samplePlay(seconds);
      const posed = model.update(frame, kits);
      assert.ok(posed.vertices.every(Number.isFinite));
      shadows.update(frame);
      assert.ok(shadows.vertices.every(Number.isFinite));
      assert.equal(shadows.vertices.length, shadows.count * 7);
    }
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
test('the compact sheet frames the whole hall, and desktop keeps both dimensions inside the drawing', () => {
  const model = createHallModel();
  const vertices = [...new Map([...model.faces, ...model.lines]
    .flatMap(item => item.points).map(point => [point.join(','), point])).values()];
  for (const pitch of [19, 40, 69]) {
    for (let yaw = 0; yaw < 360; yaw += 30) {
      const camera = createHallCamera(yaw, pitch);
      const [left, top, width, height] = camera.compactFrame;
      const horizontal = vertices.map(point => {
        const [x, y] = camera.project(...point);
        assert.ok(x > left && x < left + width && y > top && y < top + height);
        return x;
      });
      if (pitch === 40 && yaw === 0) assert.ok(Math.max(...horizontal) - Math.min(...horizontal) > width * .87);
      for (const point of camera.measures.flat()) {
        const [x, y] = camera.project(...point);
        assert.ok(x >= 10 && x <= HALL_FRAME[2] - 10 && y >= 10 && y <= HALL_FRAME[3] - 10);
      }
    }
  }
});
test('the seven clubs play each other once across seven rounds with one bye per club', () => {
  setData(season);
  const L = makeLeague(season);
  const reg = season.matches.filter(isRegular);
  assert.equal(season.teams.length, 7);
  assert.deepEqual(season.matches.map(m => m.id), Array.from({length:28}, (_,i) => i+1));
  assert.equal(new Set(season.matches.map(m => m.date)).size, 18);
  assert.equal(reg.length, 21);
  assert.equal(new Set(reg.map(m => [m.home, m.away].sort().join('-'))).size, 21);
  for (let tour = 1; tour <= 7; tour++) {
    const games = reg.filter(m => m.stage === 'r' + tour);
    assert.equal(games.length, 3);
    assert.equal(new Set(games.flatMap(m => [L.resolve(m.home).id, L.resolve(m.away).id])).size, 6);
  }
  for (const team of season.teams) {
    const games = nextMatchesFor(team.id, season, L).filter(isRegular);
    assert.equal(games.length, 6);
    assert.equal(new Set(games.map(m => m.stage)).size, 6);
  }
  assert.deepEqual(nextMatchesFor('isker', season, L).map(m => m.id), [1,4,8,12,15,20]);
  assert.deepEqual(reg.slice(0,3).map(m => [L.resolve(m.home).id, L.resolve(m.away).id]),
    [['isker','dostyq'],['barsy','supros'],['egmg','kursai']]);
  assert.match(calendar(new URLSearchParams()), /01\.01–08\.01\.2027/);
  assert.doesNotMatch(calendar(new URLSearchParams()), /Жеребе|Бос орын/i);
});

test('playoff pair numbers follow the sheet, even when semifinal 2 starts first', () => {
  setData(season);
  const L = makeLeague(season);
  const knockout = season.matches.filter(m => !isRegular(m));
  assert.deepEqual(knockout.map(m => [m.id,m.stage,m.stageNo,m.home,m.away,m.date,m.time]), [
    [22,'qf',1,'r2','r7','2027-02-13','20:00'],
    [23,'qf',2,'r3','r6','2027-02-13','21:30'],
    [24,'qf',3,'r4','r5','2027-02-14','20:00'],
    [25,'sf',2,'w22','w23','2027-02-20','20:00'],
    [26,'sf',1,'r1','w24','2027-02-20','21:30'],
    [27,'bronze',undefined,'l26','l25','2027-02-21','20:00'],
    [28,'final',undefined,'w26','w25','2027-02-21','21:30'],
  ]);
  assert.equal(L.side('w26','ru'), 'Победитель ½ №1');
  assert.equal(L.side('l25','ru'), 'Проигравший ½ №2');
  assert.equal(L.side('w24','kk'), '¼ №3 жеңімпазы');
  const bracket = playoffs();
  assert.equal((bracket.match(/data-game-id=/g) || []).length, 7);
  for (const m of knockout) assert.ok(bracket.includes('href="#match/' + m.id + '"'));
});
test('vacant draw positions stay in the calendar but never enter the standings or team lists', () => {
  const fixture = structuredClone(season);
  // Simulate the previous eight-slot draw with only seven clubs registered.
  fixture.matches[0].away = 'd8';
  fixture.draw = {};
  const league = makeLeague(fixture);
  assert.equal(league.standings().length, 7);
  assert.equal(league.resolve('d8'), undefined);
  assert.equal(league.side('d8', 'ru'), 'Свободное место');
  assert.equal(league.side('d8', 'kk'), 'Бос орын');
  assert.equal(league.side('r8', 'ru'), 'Свободное место');
  assert.equal(league.side('d7', 'ru'), 'Команда 7');
  assert.match(icsFile([fixture.matches[0]], league, 'ru'), /Свободное место/);
  setData(fixture);
  assert.match(eveningPanel(fixture.matches[0], 'away'), /Бос орын/);
  fixture.teams.push({ id: 'replacement', name: 'New club' });
  assert.equal(makeLeague(fixture).side('d8', 'ru'), 'Команда 8');
  assert.equal(makeLeague(fixture).side('r8', 'ru'), '8-е место');
  fixture.draw[8] = 'replacement';
  assert.equal(makeLeague(fixture).side('d8', 'ru'), 'New club');
  setData(season);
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
  assert.equal(L.standings().find((r) => r.team.id === ids[1]).pts, 0);
  assert.equal(L.resolve('r1'), undefined);
  s.officialOrder = ids;
  for (const n of [22, 23, 24, 25, 26]) patchMatch(s, n, { status: 'final', score: [70, 65] });
  assert.deepEqual([L.resolve('w26').id, L.resolve('w25').id], [ids[0], ids[1]]);
  assert.deepEqual([L.resolve('l26').id, L.resolve('l25').id], [ids[3], ids[2]]);
  patchMatch(s, 26, { status: 'final', score: [65,70] });
  assert.equal(L.resolve('w26').id, ids[3]);
  assert.equal(L.resolve('l26').id, ids[0]);
});
test('the standings use a real club mark for each registered team', async () => {
  setData(season);
  const table = standings(new URLSearchParams());
  for (const team of season.teams) {
    const row = table.split('href="#team/' + team.id + '">')[1]?.split('</a>')[0];
    const src = row?.match(/src="(\/assets\/brands\/[a-z0-9-]+\.(?:webp|jpg|svg))"/)?.[1];
    assert.ok(src, team.id + ' has no logo in the standings');
    const asset = await readFile(new URL('..' + src, import.meta.url));
    assert.ok(asset.length, src);
  }
});
test('the court and favicon carry the same emblem and the ticket can draw its paths directly', async () => {
  const asset = name => readFile(new URL('../assets/' + name + '.svg', import.meta.url), 'utf8');
  const [logo, icon, floor, stacked] = await Promise.all(
    ['isker-cup', 'mark', 'arena/draft-floor', 'wordmark'].map(asset)
  );
  const emblem = logo.match(/<path id="emblem" d="([^"]+)"/)?.[1];
  assert.ok(emblem && icon.includes(emblem) && floor.includes(emblem));
  for (const id of ['name', 'city']) assert.ok(logo.includes('id="' + id + '"'));
  // Path2D in the ticket export reads only the outlines, without SVG transforms or fonts.
  assert.match(stacked, /<g id="wordmark"/);
  assert.match(stacked, /<path d="M/);
  assert.doesNotMatch(stacked, /transform=|<text|<image|<use/);
});
test('fixtures fall on weekends and previous tickets still resolve to the rescheduled days', () => {
  setData(season);
  const {matches} = season;
  for (const match of matches) {
    assert.ok(['суббота', 'воскресенье'].includes(dateLabel(match.date, 'ru', 'weekday')));
    assert.equal(currentGameDay(matches, match.date), match.date);
    if (match.previousDate) assert.equal(currentGameDay(matches, match.previousDate), match.date);
  }
  assert.equal(currentGameDay(matches,'2026-12-18'), '2026-12-19');
  assert.equal(currentGameDay(matches,'2027-02-28'), '2027-02-20');
  assert.equal(currentGameDay(matches,'2027-03-07'), '2027-02-21');
  assert.match(about(), /19\.12\.2026 — 21\.02\.2027/);
  assert.match(calendar(new URLSearchParams()), /#ticket\/2027-02-20/);
  assert.doesNotMatch(calendar(new URLSearchParams()), /#ticket\/2027-02-19/);
});
test('ticket is local to Atyrau and contains both events for the evening', () => {
  const s = structuredClone(season);
  for (const m of s.matches) {
    m.status = 'scheduled';
    m.score = null;
  }
  const games = s.matches.filter((m) => m.date === '2026-12-19');
  const ics = icsFile(games, makeLeague(s), 'kk');
  assert.equal((ics.match(/BEGIN:VEVENT/g) || []).length, 2);
  assert.match(ics, /DTSTART:20261219T150000Z/);
  assert.match(ics, /DTSTART:20261219T163000Z/);
  assert.equal(ics.split('SEQUENCE:' + season.revision).length - 1, 2);
  assert.ok(ics.includes('ISKER — Dostyq'));
  assert.ok(ics.includes('Атырау Барыстары Фарм 2010 — SUPROS'));
  assert.equal(upcomingDay(s.matches, new Date('2027-01-05T00:00:00Z')), '2027-01-09');
  assert.equal(dateLabel('2026-12-19', 'kk', 'weekday'), 'сенбі');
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
test('locker links select a team within the room and restore its open door', () => {
  setData(season);
  const teams = season.teams.map(assetTeam);
  for (const lang of ['ru', 'kk']) {
    const directory = kitDirectory(teams, lang, 'supros');
    assert.equal((directory.match(/class="locker-bay locker-choice"/g) || []).length, teams.length);
    assert.equal((directory.match(/data-open="true"/g) || []).length, 1);
    assert.match(directory, /data-team="supros" data-open="true"/);
    assert.ok(kitDirectory(teams, lang, 'unknown').includes('data-team="isker" data-open="true"'));
    for (const team of teams) {
      assert.ok(directory.includes('href="#teams?team=' + team.id + '"'));
      assert.ok(directory.includes('<span class="locker-nameplate"><span>' + team.name + '</span>'));
      assert.ok(directory.includes(lockerPhoto(team.id)));
      const cabinet = lockerProfile(team, lang);
      assert.ok(cabinet.includes(lockerPhoto(team.id)));
      assert.match(cabinet, /class="locker-bay" data-open="true"/);
      assert.match(cabinet, /aria-controls="team-locker-interior"/);
      assert.doesNotMatch(cabinet, /<canvas|data-orbit|360°/);
      const profile = teamPage(team.id);
      assert.ok(profile.includes('id="locker-profile" data-team="' + team.id + '"'));
      assert.ok(profile.includes('href="#teams?team=' + team.id + '"'));
      assert.match(profile, /class="metrics"/);
      assert.match(profile, /club-roster/);
    }
  }
  const unpictured = kitDirectory([{ id: 'new', name: 'Test & Club' }], 'ru');
  assert.match(unpictured, /Test &amp; Club/);
  assert.match(unpictured, /Форма ожидается/);
  assert.doesNotMatch(unpictured, /new\.webp/);
});
test('the selected profile is below the locker bank and its roster returns to the same team', () => {
  setData({ ...season, players: [] });
  for (const id of [undefined, 'missing']) {
    assert.match(teamsPage(id), /id="locker-team-info"[^>]* hidden>/);
    assert.doesNotMatch(teamsPage(id), /class="club-overview"/);
  }
  for (const club of season.teams) {
    const html = teamsPage(club.id);
    assert.match(html, /<h1>[^<]+<\/h1>/);
    assert.ok(html.indexOf('id="locker-directory"') < html.indexOf('id="locker-team-info"'));
    assert.match(html, /<h2 id="locker-team-name">/);
    assert.equal((html.match(/aria-current="true"/g) || []).length, 1);
    assert.equal((html.match(/class="club-overview"/g) || []).length, 1);
    assert.ok(html.includes('id="locker-profile" data-team="' + club.id + '"'));
    const id = displayRoster({ ...season, players: [] }).find((p) => p.team === club.id).id;
    assert.ok(html.includes('href="#player/' + id + '?from=locker"'));
    assert.ok(playerPage(id, new URLSearchParams('from=locker')).includes('href="#teams?team=' + club.id + '"'));
    assert.ok(playerPage(id).includes('href="#team/' + club.id + '"'));
  }
  setData(season);
});
test('each locker has two distinct studio views and shares the door used for its opening', async () => {
  const images = new Set();
  const paths = [...kitColors.keys()].flatMap(id => [lockerPhoto(id), lockerPhoto(id, true)]);
  paths.push(lockerPhoto('supros', false, 'teal'), lockerPhoto('supros', true, 'teal'));
  paths.push(lockerPhoto('barsy', false, 'dark'), lockerPhoto('barsy', true, 'dark'));
  paths.push('/assets/locker-room/door.webp', '/assets/locker-room/room.webp');
  for (const path of paths) {
    const bytes = await readFile(new URL('..' + path, import.meta.url));
    assert.equal(bytes.toString('ascii', 0, 4), 'RIFF');
    assert.equal(bytes.toString('ascii', 8, 12), 'WEBP');
    images.add(bytes.toString('base64'));
  }
  assert.equal(images.size, paths.length);
});

test('Pride occupies the seventh place and SUPROS and Barsy have kit colour selectors', () => {
  assert.equal(season.teams[6].id, 'pride');
  assert.equal(season.teams[6].name, 'Pride');
  assert.ok(!season.teams.some(team => team.id === 'silleno'));
  for (const lang of ['ru', 'kk']) {
    const jersey = lockerProfile({id:'supros', name:'SUPROS'}, lang);
    assert.match(jersey, /data-kit-colour="white" aria-pressed="true"/);
    assert.match(jersey, /data-kit-colour="teal" aria-pressed="false"/);
    const barsy = lockerProfile({id:'barsy', name:'Barsy'}, lang);
    assert.match(barsy, /data-kit-colour="white" aria-pressed="true"/);
    assert.match(barsy, /data-kit-colour="dark" aria-pressed="false"/);
    assert.ok(barsy.includes(lang === 'ru' ? 'Тёмная' : 'Қара'));
    assert.doesNotMatch(barsy, /data-kit-colour="teal"/);
    for (const club of season.teams.filter(team => ['isker','pride','dostyq','egmg','kursai'].includes(team.id))) {
      const profile = lockerProfile(club, lang);
      assert.doesNotMatch(profile, /data-kit-colour/);
      assert.ok(profile.includes(lang === 'kk' ? 'Команда ұсынған үлгі' : 'Образец команды'));
    }
  }
});

test('a submitted roster shows names without invented positions and identifies the team representative', () => {
  const team = season.teams.find(club => club.id === 'pride');
  const players = season.players.filter(player => player.team === team.id);
  const representative = players.find(player => player.id === team.representativePlayerId);
  assert.ok(representative);
  assert.equal(new Set(players.map(p => p.number)).size, players.length);
  setData(season);
  const profile = teamPage(team.id);
  assert.ok(profile.includes('Команда өкілі'));
  assert.doesNotMatch(profile, /demo-pride|<small><\/small>/);
  for (const player of players) {
    assert.ok(profile.includes('href="#player/' + player.id + '"'));
    assert.ok(playerPage(player.id).includes(player.name));
  }
  const listing = playersPage(new URLSearchParams({team:team.id, q:representative.name}));
  assert.ok(listing.includes('data-roster-player="' + representative.id + '"'));
  assert.doesNotMatch(listing, /class="directory-position"><\/span>/);
});

test('Dostyq and Barsy profiles show staff, captain and player-coach without duplicate registrations', () => {
  setData(season);
  for (const id of ['barsy', 'dostyq']) {
    const registered = season.players.filter(p => p.team === id);
    assert.deepEqual(displayRoster(season).filter(p => p.team === id), registered);
    const html = teamPage(id);
    assert.equal((html.match(/class="club-player-number"/g) || []).length, registered.length);
    assert.ok(coachingStaff(season.teams.find(t => t.id === id), 3).includes('<h3>Жаттықтырушылар</h3>'));
    assert.equal(new Set(registered.map(p => p.number)).size, registered.length);
    assert.ok(registered.every(p => html.includes('href="#player/' + p.id + '"')));
  }
  const barsy = coachingStaff(season.teams.find(t => t.id === 'barsy'));
  assert.match(barsy, /Бас жаттықтырушы<\/dt><dd>Калгимбаев Тимур/);
  assert.match(barsy, /Жаттықтырушы<\/dt><dd>Куанышев Равиль/);
  const team = season.teams.find(t => t.id === 'dostyq');
  assert.equal(teamRole(season.players.find(p => p.id === team.captainPlayerId), team), 'Капитан');
  const coachId = team.coaches[0].playerId;
  assert.equal(season.players.find(p => p.id === coachId).number, 0);
  const coach = season.players.find(p => p.id === coachId);
  assert.equal(teamRole(coach, team), 'Жаттықтырушы');
  assert.ok(coachingStaff(team).includes(coach.name));
  assert.match(playersPage(new URLSearchParams({team:'dostyq', q:'Исмаилов'})), /<\/span>0<\/span>/);
});

test('SUPROS uses the confirmed game number and supports a missing number', () => {
  setData(season);
  const club = season.teams.find(t => t.id === 'supros');
  const players = displayRoster(season).filter(p => p.team === club.id);
  assert.equal(players.length, 13);
  assert.ok(players.every(p => !p.demo));
  assert.equal(new Set(players.map(p => p.id)).size, players.length);
  const html = teamPage(club.id);
  for (const p of players) assert.ok(html.includes('href="#player/' + p.id + '"'));
  assert.ok(html.includes('Ғайнеденов Ернар Ерсінұлы'));
  const confirmed = players.find(p => p.name === 'Нагимов Ильяс');
  assert.equal(jerseyNumber(confirmed), 99);
  const pending = { ...confirmed, number: null };
  assert.equal(jerseyNumber(pending), '#');
  assert.equal(jerseyNumber({number:0}, '№ '), '№ 0');
  assert.match(html, /club-player-number">№ 99<\/b>\s*<span><strong>Нагимов Ильяс/);
  assert.match(playersPage(new URLSearchParams({team:'supros', q:'Нагимов'})), /<\/span>99<\/span>/);
  const kits = courtUniforms([club, null], [[pending], []]);
  assert.equal(kits[0].numbers[0], '#');
  for (const low of [true, false])
    assert.ok(createAthleteMesh(low).update(samplePlay(3), kits).vertices.every(Number.isFinite));
});
test('ISKER registration, dual number and coaching staff are shared by all views', () => {
  setData(season);
  const team = season.teams.find(t => t.id === 'isker');
  const list = displayRoster(season).filter(p => p.team === team.id);
  assert.equal(list.length, 14);
  assert.ok(list.every(p => !p.demo));
  assert.deepEqual(list.map(p => jerseyNumber(p)), [23,34,10,88,7,1,5,11,'13/22','#',20,15,'#',9]);
  assert.deepEqual(team.coaches.map(c => list.find(p => p.id === c.playerId).name),
    ['Балгимбаев Толеген','Тулеуов Рустем']);
  const profile = teamPage('isker');
  const bench = eveningPanel(season.matches[0], 'home');
  for (const p of list) {
    assert.ok(profile.includes(p.name) && bench.includes(p.name));
    assert.ok(playersPage(new URLSearchParams({team:'isker',q:p.name})).includes(p.id));
  }
  assert.match(profile, /№ 13\/22/);
  assert.match(bench, /13\/22/);
  assert.doesNotMatch(profile, /demo-isker/);
});
test('Pride and SUPROS profile links and search results use the corrected names', () => {
  setData(season);
  for (const [team, number, name] of [
    ['pride',77,'Абсенов Нурболат'], ['pride',99,'Шаменов Азамат'],
    ['pride',7,'Геннадиев Адилхан'], ['supros',1,'Мухамбеткалиев Булат'],
  ]) {
    const p = season.players.find(p => p.team === team && p.number === number);
    assert.equal(p.name,name);
    assert.ok(teamPage(team).includes(name));
    assert.ok(playerPage(p.id).includes(name));
    assert.ok(playersPage(new URLSearchParams({team,q:name})).includes(p.id));
  }
});
test('test rosters cover current clubs and an official registration replaces only its own examples', () => {
  const s = { ...season, players: [] };
  const examples = displayRoster(s);
  assert.equal(new Set(examples.map((p) => p.id)).size, s.teams.length * 8);
  for (const team of s.teams) {
    const lineup = examples.filter((p) => p.team === team.id);
    assert.equal(new Set(lineup.map((p) => p.number)).size, 8);
    assert.equal(new Set(lineup.map((p) => p.position)).size, 5);
    assert.ok(lineup.every((p) => p.demo && p.name.kk && p.name.ru && p.bio.kk && p.bio.ru && !p.stats));
  }
  assert.equal(s.players.length, 0);
  s.players = [{id: 'confirmed/0', team: 'isker', name: 'Example', number: 0, position: 'PG'}];
  setData(s);
  assert.equal(displayRoster(s).length, (s.teams.length - 1) * 8 + 1);
  assert.deepEqual(displayRoster(s).filter((p) => p.team === 'isker'), s.players);
  assert.doesNotMatch(teamPage('isker'), /demo-isker/);
  assert.match(teamPage('isker'), /confirmed%2F0/);
  assert.match(playerPage('demo-isker-7'), /#players/);
  assert.doesNotMatch(playerPage('demo-isker-7'), /id="player"/);
  assert.match(playerPage('confirmed/0'), /id="player"/);
  assert.doesNotMatch(playersPage(new URLSearchParams('team=isker')), /data-roster-player="demo-/);
  const league = makeLeague({...s, draw: {1: 'supros'}});
  assert.deepEqual(courtPlayers({...s.matches[0], onCourt: {home: ['demo-supros-4']}}, s, league, 'home'), []);
  setData(season);
});

test('the directory filters bilingual names, cities and positions, paginates and preserves the profile return URL', () => {
  setData({ ...season, players: [] });
  const page = (params) => playersPage(new URLSearchParams(params));
  assert.equal((page('').match(/data-roster-player=/g) || []).length, 12);
  const total = season.teams.length * 8;
  assert.equal((page('page=' + Math.ceil(total / 12)).match(/data-roster-player=/g) || []).length, total % 12 || 12);
  assert.equal((page('team=egmg&position=PG').match(/data-roster-player=/g) || []).length, 2);
  for (const q of ['жуматаев арман', 'Жұматаев', 'АРМАН АТЫРАУ', 'ISKER арман']) {
    assert.match(page('q=' + encodeURIComponent(q)), /data-roster-player="demo-isker-7"/);
  }
  assert.doesNotMatch(page('q=xxxxxx'), /data-roster-player=/);
  const filters = new URLSearchParams('from=players&team=egmg&position=PG');
  assert.match(playerPage('demo-egmg-0', filters), /href="#players\?team=egmg&amp;position=PG"/);
  assert.match(playerPage('demo-egmg-0', filters), /href="#team\/egmg"/);
  setData(season);
});

test('the directory ranks all pages by season points and keeps the leaders in the same order', () => {
  setData(season);
  const originalOrder = season.players.map(p => p.id);
  const ids = query => [...playersPage(new URLSearchParams(query)).matchAll(/data-roster-player="([^"]+)"/g)]
    .map(m => m[1]);
  const directory = Array.from({length: Math.ceil(originalOrder.length / 12)}, (_, i) =>
    ids({page: i + 1})).flat();
  assert.equal(new Set(directory).size, originalOrder.length);
  const byId = new Map(season.players.map(p => [p.id, p]));
  const totals = directory.map(id => byId.get(id).stats?.pts ?? -1);
  assert.deepEqual(totals, [...totals].sort((a, b) => b - a));
  const table = standings(new URLSearchParams());
  const leaders = [...table.matchAll(/href="#player\/([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(leaders, directory.filter(id => byId.get(id).stats?.gp));
  assert.deepEqual(ids({team:'egmg'}), directory.filter(id => byId.get(id).team === 'egmg').slice(0,12));
  assert.deepEqual(ids({q:'KURSAY'}), directory.filter(id => byId.get(id).team === 'kursai').slice(0,12));
  assert.deepEqual(season.players.map(p => p.id), originalOrder);
});

test('tied scorers sort by name, zero beats no game, and alphabetical mode survives navigation', () => {
  const players = structuredClone(season.players);
  for (const p of players) delete p.stats;
  const names = ['Громов', 'Белов', 'Арман', 'Волков'];
  for (const [i, name] of names.entries()) {
    players[i].name = name + ' TestGroup';
    if (i !== 2) players[i].stats = {gp: i === 0 ? 1 : 2, pts: i === 3 ? 0 : 9, reb: 0, ast: 0};
  }
  try {
    setData({...season, players});
    const listing = params => playersPage(new URLSearchParams(params));
    const first = [...listing('').matchAll(/data-roster-player="([^"]+)"/g)].slice(0,3).map(m => m[1]);
    assert.deepEqual(first, [players[1].id, players[0].id, players[3].id]);
    const alphabet = listing('sort=name');
    assert.deepEqual([...listing('q=TestGroup&sort=name').matchAll(/data-roster-player="([^"]+)"/g)].map(m => m[1]),
      [2,1,3,0].map(i => players[i].id));
    assert.match(alphabet, /href="#players\?sort=name&amp;page=2"/);
    assert.match(listing('sort=name&page=2'), /from=players&amp;sort=name&amp;page=2/);
    const back = new URLSearchParams('from=players&sort=name&page=2');
    assert.match(playerPage(players[1].id, back), /href="#players\?sort=name&amp;page=2"/);
  } finally {
    setData(season);
  }
});

test('the slate drawing preserves the 3D court, shader surfaces and team colours', () => {
  const paper = createHallModel();
  const slate = createHallModel(true);
  assert.equal(slate.faces.length, paper.faces.length);
  assert.equal(slate.lines.length, paper.lines.length);
  for (const [index, face] of slate.faces.entries()) {
    const original = paper.faces[index];
    assert.deepEqual(face.points, original.points);
    assert.equal(face.material, original.material);
    assert.match(face.color, /^#[a-f0-9]{6}$/i);
    if (['home', 'away'].includes(face.material)) assert.equal(face.color, original.color);
  }
  assert.ok(slate.lines.some((line, i) => line.color !== paper.lines[i].color));
  assert.ok(slate.faces.some((face, i) => face.color !== paper.faces[i].color));
  assert.deepEqual(createHallModel().lines[0], paper.lines[0]);
});

test('KURSAY uses blue, yellow side bars and the roster number on the back in both renderers', () => {
  setData(season);
  const club = season.teams.find(t => t.id === 'kursai');
  assert.equal(club.name, 'KURSAY');
  const supros = season.teams.find(t => t.id === 'supros');
  const kits = courtUniforms([club, supros], [[{number: 12}], []]);
  assert.equal(kits[0].body, '#078bc5');
  assert.equal(kits[0].trim, '#ffe329');
  assert.equal(kits[0].numbers[0], 12);
  assert.equal(kits[1].body, '#f1f3f2');
  assert.equal(kits[0].chevrons, true);
  for (const q of ['Kursai', 'KURSAY']) {
    assert.match(playersPage(new URLSearchParams({q})), /data-roster-player="kursai-/);
  }
  for (const low of [false, true]) {
    const model = createAthleteMesh(low);
    const frame = {players: [samplePlay(1).players[0]]};
    const countYellow = mesh => {
      let count = 0;
      for (let i = 3; i < mesh.vertices.length; i += 6)
        if (mesh.vertices[i] > .6 && mesh.vertices[i+1] > .5 && mesh.vertices[i+2] < .22) count++;
      return count;
    };
    const plain = countYellow(model.update(frame, [{...kits[0], chevrons: false}]));
    const jersey = model.update(frame, kits);
    assert.ok(jersey.vertices.every(Number.isFinite));
    assert.ok(countYellow(jersey) > plain);
  }
});
test('EGMG uses the submitted green uniform and numbers from both match reports', () => {
  setData(season);
  const team = season.teams.find(club => club.id === 'egmg');
  const players = displayRoster(season).filter(p => p.team === team.id);
  assert.equal(players.length, 14);
  assert.equal(new Set(players.map(p => p.id)).size, players.length);
  assert.ok(players.every(p => !p.demo && !p.position));
  const profile = teamPage(team.id);
  assert.equal((profile.match(/class="club-player-number">#</g) || []).length, 0);
  assert.equal(players.find(p => p.id === 'egmg-kitenbaev-erbol').number, 6);
  assert.equal(players.find(p => p.id === 'egmg-mynturganov-islam').number, 9);
  assert.ok(players.every(p => profile.includes(p.name) && profile.includes('#player/' + p.id)));
  assert.match(profile, /Қибатоллаев Амандық/);
  assert.match(profile, /Өтегенов Нұрасыл/);
  assert.doesNotMatch(playersPage(new URLSearchParams('team=egmg')), /demo-egmg-/);
  for (const id of ['dostyq', 'pride', 'supros', 'isker']) {
    const rival = season.teams.find(club => club.id === id);
    const kit = courtUniforms([rival, team], [[], players.slice(0, 5)])[1];
    assert.equal(kit.body, '#143f34');
    assert.equal(kit.stripe, '#299b79');
    assert.equal(kit.trim, '#ffffff');
    assert.equal(kit.wideStripes, true);
    assert.deepEqual(kit.numbers, players.slice(0, 5).map(p => p.number ?? '#'));
  }
  const kit = courtUniforms([team, null], [players])[0];
  const frame = {players:[samplePlay(3).players[0]]};
  for (const low of [false, true]) {
    const actor = createAthleteMesh(low);
    const blank = actor.update(frame, [{...kit, stripe:null}]).count;
    const mesh = actor.update(frame, [kit]);
    assert.ok(mesh.count > blank && mesh.vertices.every(Number.isFinite));
  }
});

test('KURSAY completes the seven submitted rosters and keeps unassigned shirts blank', () => {
  setData(season);
  const team = season.teams.find(t => t.id === 'kursai');
  const roster = displayRoster(season);
  assert.deepEqual(roster, season.players);
  assert.equal(new Set(roster.map(p => p.team)).size, 7);
  assert.equal(new Set(roster.map(p => p.id)).size, roster.length);
  const players = roster.filter(p => p.team === team.id);
  assert.equal(players.length, 15);
  assert.ok(players.every(p => !p.position && !p.demo));
  assert.deepEqual(team.coaches, [{name:'Жумашев Куат Алпысбаевич',role:'head'}]);
  assert.ok(coachingStaff(team).includes(team.coaches[0].name));
  const profile = teamPage(team.id);
  const bench = eveningPanel(season.matches[2], 'away');
  const pages = [1,2].map(page => playersPage(new URLSearchParams({team:team.id, page}))).join('');
  assert.doesNotMatch(pages, /demo-kursai-|directory-note/);
  assert.equal((profile.match(/class="club-player-number">#/g) || []).length, players.filter(p => p.number == null).length);
  assert.match(profile, /Жанұзақ Әділет Қонысбекұлы/);
  for (const p of players) {
    assert.ok(profile.includes(p.name) && bench.includes(p.name));
    assert.ok(pages.includes('data-roster-player="' + p.id + '"'));
    assert.ok(playerPage(p.id).includes(p.name));
  }
  assert.deepEqual(courtUniforms([team, null], [players])[0].numbers, players.slice(0, 5).map(p => p.number ?? '#'));
});

test('Barsy wears the pinstripe alternate against dark opponents and retains lineup numbers', () => {
  const teams = new Map(season.teams.map(t => [t.id, t]));
  const barsy = teams.get('barsy');
  const lineup = season.players.filter(p => p.team === barsy.id).slice(0, 5);
  for (const [id, other] of teams) {
    if (id === barsy.id) continue;
    for (const home of [true, false]) {
      const pair = home ? [barsy, other] : [other, barsy];
      const kits = courtUniforms(pair, home ? [lineup, []] : [[], lineup]);
      const strip = kits[home ? 0 : 1];
      const white = ['egmg', 'pride', 'dostyq', 'isker'].includes(id);
      assert.equal(strip.body, white ? '#f7f8f6' : '#0b1b1c');
      assert.equal(strip.stripe, white ? '#268a56' : '#075035');
      assert.deepEqual(strip.numbers, lineup.map(p => p.number));
    }
  }
});

test('home links to the unfiltered directory once, alongside the playoff tile', () => {
  setData(season);
  const page = home();
  const gallery = page.slice(page.indexOf('class="league-gallery"')).split('</section>')[0];
  assert.equal(page.match(/href="#players"/g)?.length, 1);
  assert.match(gallery, /class="league-tile tile-players" href="#players"/);
  assert.ok(gallery.includes(`${season.teams.length} команда · ${displayRoster(season).length} ойыншы`));
  assert.match(gallery, /<h3>Ойыншылар<\/h3>/);
  assert.match(gallery, /class="street-figure"/);
  assert.match(gallery, /class="league-tile tile-cup" href="#playoffs"/);
  assert.doesNotMatch(gallery, /#teams|locker-print/);
});

test('each lineup portrait opens its own locker regardless of roster order', async () => {
  const clubs = [...season.teams].reverse();
  setData({ ...season, teams: clubs });
  const page = home();
  assert.ok(page.indexOf('id="arena"') < page.indexOf('id="league-lineup"'));
  assert.ok(page.indexOf('id="league-lineup"') < page.indexOf('league-routes'));
  const cards = [...page.matchAll(/<a class="club-art lineup-club"[\s\S]*?<\/a>/g)];
  assert.equal(cards.length, clubs.length);
  for (const [i, team] of clubs.entries()) {
    const src = '/assets/lineup/' + team.id + '.webp';
    const markup = cards[i][0];
    assert.ok(markup.includes('href="#teams?team=' + team.id + '"'));
    assert.ok(markup.includes('src="' + src + '"'));
    assert.ok(markup.includes(assetTeam(team).name));
    const image = await readFile(new URL('..' + src, import.meta.url));
    assert.equal(image.toString('ascii', 8, 12), 'WEBP');
  }
  setData(season);
});

test('match art follows resolved clubs and leaves undecided pairings unillustrated', () => {
  for (const data of [season, { ...season, officialOrder: season.teams.map(t => t.id) }]) {
    setData(data);
    const league = makeLeague(data);
    for (const m of data.matches) {
      const page = matchPage(m.id);
      const sides = [league.resolve(m.home), league.resolve(m.away)];
      const arts = [...page.matchAll(/class="club-art duel-side" data-club="([^"]+)"/g)];
      assert.deepEqual(arts.map(a => a[1]), sides.every(Boolean) ? sides.map(t => t.id) : []);
      const title = page.match(/<h1>(.*?)<\/h1>/)[1].replace(/<[^>]+>/g, '');
      assert.equal(title, league.side(m.home, 'kk') + ' — ' + league.side(m.away, 'kk'));
      assert.ok(page.includes('id="desk"') && page.includes(m.time));
    }
  }
  setData(season);
});

test('streetball illustrations stay with a player across filters, pages and profiles', async () => {
  const { streetballArt } = await import('../src/streetball.js');
  setData(season);
  const page = params => playersPage(new URLSearchParams(params));
  const poses = html => new Map([...html.matchAll(/data-roster-player="([^"]+)"[\s\S]*?data-pose="(\d+)"/g)]
    .map(([, id, pose]) => [id, pose]));
  const pages = Array.from({length: Math.ceil(season.players.length / 12)}, (_, i) => page({page: i + 1}));
  const cards = poses(pages.join(''));
  for (const [i, html] of pages.entries()) {
    for (const grid of [html, page({page:i + 1, sort:'name'})]) {
      const entries = poses(grid);
      assert.equal(new Set(entries.values()).size, entries.size);
      for (const [id, pose] of entries) assert.equal(pose, cards.get(id));
    }
  }
  assert.equal(cards.size, season.players.length);
  assert.equal(new Set(cards.values()).size, 48);
  assert.equal(page({}).includes('name="position"'), season.players.some(p => p.position));
  for (const club of season.teams) {
    const players = season.players.filter(p => p.team === club.id);
    const filtered = poses([1, 2].map(n => page({team: club.id, page: n})).join(''));
    assert.equal(new Set(filtered.values()).size, players.length);
    for (const player of players) {
      assert.equal(filtered.get(player.id), cards.get(player.id));
      assert.ok(streetballArt({...player}).includes('data-pose="' + cards.get(player.id) + '"'));
    }
    const first = players[0];
    assert.equal(poses(page({q: first.name})).get(first.id), cards.get(first.id));
  }
  assert.equal(streetballArt({id:'unknown'}), '');
  assert.doesNotThrow(() => page({position: 'constructor'}));
});

test('the game picker identifies both opponents for each game without switching tabs', () => {
  setData(season);
  const league = makeLeague(season);
  const first = season.matches[0];
  const panel = eveningPanel(first, 'desk');
  for (const m of season.matches.filter(game => game.date === first.date)) {
    const text = panel.split('data-game="' + m.id + '"')[1].split('</button>')[0];
    for (const key of [m.home, m.away]) assert.ok(text.includes(league.side(key, 'kk')));
  }
  assert.ok(panel.includes('href="#match/' + first.id + '"'));
  assert.ok(panel.includes('href="#ticket/' + first.date + '"'));
});

test('each regular pairing has its own WebP with the same orientation in the reverse fixture', async () => {
  const { matchPoster } = await import('../src/lineup.js');
  setData(season);
  const league = makeLeague(season);
  const art = new Set();
  const image = page => page.match(/<img class="duel-scene" src="([^"]+)"/)?.[1];
  for (const game of season.matches.filter(isRegular)) {
    const home = league.resolve(game.home);
    const away = league.resolve(game.away);
    const path = image(matchPage(game.id));
    assert.equal(path, '/assets/duels/' + [home.id, away.id].sort().join('-') + '.webp');
    assert.equal(image(matchPoster(away, home, '', '')), path);
    const file = await readFile(new URL('..' + path, import.meta.url));
    assert.equal(file.toString('ascii', 8, 12), 'WEBP');
    assert.equal(file.readUInt32LE(4) + 8, file.length);
    art.add(path);
  }
  assert.equal(art.size, season.matches.filter(isRegular).length);
});

test('playoff routes join the correct winning slots even before seeds are assigned', () => {
  setData(season);
  const route = path => [...playoffs(new URLSearchParams({ path }))
    .matchAll(/data-game-id="(\d+)" href="[^"]+" data-on-path/g)].map(m => +m[1]);
  assert.deepEqual(route('r1'), [26, 28]);
  assert.deepEqual(route('r2'), [22, 25, 28]);
  assert.deepEqual(route('r6'), [23, 25, 28]);
  assert.deepEqual(route('r4'), [24, 26, 28]);
  assert.deepEqual(route('r99'), []);
  assert.match(playoffs(new URLSearchParams({path:'r2'})), /winning-slot"><span>2-орын/);
});

test('media links to a specific game day and lists registered players by id', () => {
  setData(season);
  const day = season.matches[0].date;
  const posters = media(new URLSearchParams({day}));
  assert.ok(posters.includes('value="' + day + '" selected'));
  assert.ok(posters.includes('id="ticket"'));
  const player = season.players.at(-1).id;
  const cards = media(new URLSearchParams({tab:'cards',player}));
  assert.equal((cards.match(/<option /g) || []).length, season.players.length);
  assert.ok(cards.includes('value="' + player + '" selected'));
  assert.ok(cards.includes('id="player"'));
});

test('19 December box scores reconcile with the reported team and player totals', () => {
  const league = makeLeague(season);
  const reports = season.matches.filter(m => m.date === '2026-12-19');
  assert.deepEqual(reports.map(m => m.score), [[93,64],[88,73]]);
  const people = new Set();
  setData(season);
  for (const m of reports) {
    assert.equal(m.status, 'final');
    assert.equal(m.stats.home.possession + m.stats.away.possession, 100);
    const page = matchPage(m.id);
    for (const [index, side] of ['home', 'away'].entries()) {
      const { players, extra, pm } = m.boxscore[side];
      const team = m.stats[side];
      assert.equal(m.quarters.reduce((n, q) => n + q[index], 0), m.score[index]);
      assert.equal(team.pts, m.score[index]);
      assert.equal(team.def + team.off, team.reb);
      assert.equal(players.filter(r => r.starter).length, 5);
      assert.equal(players.reduce((n, r) => n + (r.pm || 0), 0), pm);
      assert.equal(pm, (m.score[index] - m.score[1-index]) * 5);
      let seconds = 0;
      for (const r of players) {
        const p = season.players.find(p => p.id === r.id);
        assert.equal(p.team, league.resolve(m[side]).id);
        assert.ok(page.includes('#player/' + p.id));
        if (!r.minutes) continue;
        people.add(p.id);
        const [min, sec] = r.minutes.split(':').map(Number);
        seconds += min * 60 + sec;
        assert.equal(2*r.two + 3*r.three + r.ft, r.pts);
        assert.equal(r.eff, r.pts + r.ast + r.def + r.off + r.stl + r.blk + r.fd
          - r.pf - r.to - (r.twoAtt-r.two) - (r.threeAtt-r.three) - (r.ftAtt-r.ft));
        assert.ok(playerPage(p.id).includes('#match/' + m.id));
        if (p.stats.gp === 1) {
          assert.equal(p.stats.reb, r.def + r.off);
          for (const k of ['pts','ast','stl','blk','eff']) assert.equal(p.stats[k], r[k]);
        }
      }
      assert.equal(seconds, 200*60);
      for (const k of 'pts two twoAtt three threeAtt ft ftAtt def off ast stl blk to fd pf'.split(' '))
        assert.equal(players.reduce((v, r) => v + (r[k] || 0), extra[k] || 0), team[k], k);
      const teamEff = extra.def + extra.off - extra.to;
      assert.equal(players.reduce((n, r) => n + (r.minutes ? r.eff : -(r.pf || 0)), teamEff), team.eff);
    }
  }
  assert.equal(people.size, 39);
  const opening = makeLeague({...season, matches: reports});
  assert.deepEqual(opening.standings().slice(0,4).map(r => [r.team.id,r.pts,r.pf-r.pa]),
    [['isker',2,29], ['barsy',2,15], ['supros',1,-15], ['dostyq',1,-29]]);
});

test('player art, profile jersey and catalogue use the same kit and last game number', async () => {
  const { playerKitNumber } = await import('../src/ui.js');
  const { streetballArt } = await import('../src/streetball.js');
  const { playerJersey } = await import('../src/jersey-art.js');
  setData(season);
  const total = season.players.length;
  const listing = Array.from({length:Math.ceil(total / 12)}, (_, i) =>
    playersPage(new URLSearchParams({page:i + 1}))).join('');
  const cards = new Map([...listing.matchAll(/data-roster-player="([^"]+)"([\s\S]*?)<\/a>/g)]
    .map(([,id,body]) => [id,body]));
  assert.equal(cards.size, total);
  const sheets = new Set();
  for (const p of season.players) {
    const number = String(playerKitNumber(p));
    const card = cards.get(p.id);
    const art = streetballArt(p);
    const shirt = playerJersey(p.team, number, 'test');
    assert.ok(card.includes(art) && art.includes('data-kit="' + p.team + '"'), p.id);
    assert.ok(card.includes('</span>' + number + '</span>'), p.id);
    for (const html of [art, shirt]) {
      assert.deepEqual([...html.matchAll(/data-shirt-number="([^"]+)"/g)].map(m => m[1]), [number], p.id);
      assert.doesNotMatch(html, /NaN|undefined/);
      for (const [,url] of html.matchAll(/href="(\/assets\/[^"]+)"/g)) sheets.add(url);
    }
  }
  for (const file of sheets) assert.ok((await readFile(new URL('..' + file, import.meta.url))).length);
  for (const [id, expected] of [['isker-utegen-rustam',13], ['kursai-kipy-islam',72], ['kursai-bisenov-zhalgas',85], ['supros-mukhambetkaliev-bolat',67], ['dostyq-ismailov-islam',0]]) {
    const p = season.players.find(p => p.id === id);
    assert.equal(playerKitNumber(p), expected);
    const results = playersPage(new URLSearchParams({q:String(expected),team:p.team}));
    assert.ok(results.includes('data-roster-player="' + id + '"'));
  }
  for (const p of season.players.filter(p => p.number == null)) assert.equal(playerKitNumber(p), '#');
});

test('a later appearance takes precedence, while DNP and unplayed games do not renumber a jersey', async () => {
  const { playerKitNumber } = await import('../src/ui.js');
  const s = structuredClone(season);
  const player = s.players.find(p => p.id === 'isker-utegen-rustam');
  const game = s.matches.find(m => m.boxscore?.home.players.some(p => p.id === player.id));
  for (const [date, number, minutes, status] of [['2027-03-01',8,'12:30','final'],['2027-03-02',9,null,'final'],['2027-03-03',1,'33:12','scheduled']]) {
    const copy = structuredClone(game);
    Object.assign(copy, {date, status, id:'test-' + number});
    Object.assign(copy.boxscore.home.players.find(p => p.id === player.id), {number,minutes});
    s.matches.unshift(copy);
  }
  try {
    setData(s);
    assert.equal(playerKitNumber(player), 8);
    assert.equal(player.number, '13/22');
  } finally {
    setData(season);
  }
});

test('player shirts use the supplied fronts, including both ISKER and SUPROS colours', async () => {
  const { playerJersey } = await import('../src/jersey-art.js');
  const { playerKitNumber } = await import('../src/ui.js');
  setData(season);
  const variants = new Map([
    ['pride', ['pride']], ['dostyq', ['dostyq']], ['isker', ['isker', 'isker-gold']],
    ['supros', ['supros', 'supros']], ['kursai', ['kursay']],
  ]);
  for (const p of season.players) {
    const n = String(playerKitNumber(p));
    const seen = new Set();
    for (const [index, asset] of (variants.get(p.team) || []).entries()) {
      const html = playerJersey(p.team, n, 'card', index);
      assert.ok(html.includes(`href="/assets/players/kits/${asset}.webp"`), p.id);
      assert.equal(seen.has(html), false, 'duplicate colour for ' + p.id);
      seen.add(html);
      assert.deepEqual([...html.matchAll(/data-shirt-number="([^"]+)"/g)].map(m => m[1]), [n]);
      assert.doesNotMatch(html, /NaN|undefined/);
      if (n === (p.team === 'supros' ? '10' : p.team === 'kursai' ? '#' : '23')) {
        assert.doesNotMatch(html, /fill-rule="evenodd"/, 'preserve original art for ' + p.id);
      } else {
        assert.match(html, /fill-rule="evenodd"/, 'missing personal print for ' + p.id);
        if (p.team === 'isker' || p.team === 'supros') assert.match(html, /url\(#card-blank\)/);
      }
      for (const [, anchor] of html.matchAll(/(?:href="|url\()#(card-[\w-]+)/g))
        assert.ok(html.includes(`id="${anchor}"`), anchor);
    }
  }
});

test('20 December overtime totals, player minutes and standings match the report', () => {
  setData(season);
  const league = makeLeague({...season, matches: season.matches.filter(m => m.stage === 'r1')});
  const game = league.matches.get(3);
  assert.equal(game.status, 'final');
  assert.deepEqual(game.score, [69,73]);
  assert.equal(game.period, 5);
  assert.deepEqual(game.quarters, [[8,14],[23,9],[16,24],[19,19],[3,7]]);
  const page = matchPage(3);
  assert.match(page, /66:66.*3:7/);
  assert.doesNotMatch(page, /#player\/undefined|>undefined</);
  assert.deepEqual(league.standings().slice(0,4).map(r => [r.team.id,r.pts,r.pf-r.pa]),
    [['isker',2,29], ['barsy',2,15], ['kursai',2,4], ['egmg',1,-4]]);
  const samus = season.players.find(p => p.id === 'egmg-samus-danil');
  assert.equal(samus.number, 2);
  assert.equal(samus.name, 'Самусь Данил');
  const samusLine = game.boxscore.home.players.find(r => r.id === samus.id);
  assert.deepEqual([samusLine.pts, samusLine.def + samusLine.off, samusLine.ast, samusLine.stl,
    samusLine.blk, samusLine.eff], [18,7,1,7,1,27]);
  const seven = game.boxscore.away.players.find(r => r.number === 7);
  assert.equal(seven.id, 'kursai-dzhumabekov-erlan');
  assert.deepEqual([seven.minutes,seven.pts,seven.def+seven.off], ['45:00',12,12]);
  assert.ok(!game.boxscore.away.players.some(r => r.id === 'kursai-dzhumabekov-erzhan'));
  const seconds = time => time.split(':').reduce((s, x) => s * 60 + Number(x), 0);
  for (const [index, side] of ['home','away'].entries()) {
    const { players, extra, minutes, pm } = game.boxscore[side];
    const team = game.stats[side];
    assert.equal(players.filter(p => p.starter).length, 5);
    assert.equal(players.filter(p => p.minutes).length, [11,8][index]);
    assert.equal(minutes, ['225:00','224:48'][index]);
    assert.equal(players.reduce((n,r) => n + (r.minutes ? seconds(r.minutes) : 0), 0), seconds(minutes));
    assert.equal(players.reduce((v,r) => v + (r.pm || 0), 0), pm);
    assert.equal(pm, (game.score[index] - game.score[1-index]) * 5);
    assert.equal(team.pts, game.score[index]);
    assert.equal(team.reb, team.off + team.def);
    for (const k of 'pts two twoAtt three threeAtt ft ftAtt def off ast stl blk to fd pf'.split(' '))
      assert.equal(players.reduce((v,r) => v + (r[k] || 0), extra[k] || 0), team[k], k);
    assert.equal(players.reduce((v,r) => v + (r.eff || 0), extra.off + extra.def - extra.to), team.eff);
    for (const r of players) {
      if (r.minutes) {
        assert.equal(2*r.two + 3*r.three + r.ft, r.pts);
        assert.equal(r.eff, r.pts + r.ast + r.def + r.off + r.stl + r.blk + r.fd
          - r.pf - r.to - (r.twoAtt-r.two) - (r.threeAtt-r.three) - (r.ftAtt-r.ft));
      }
      assert.ok(r.id);
      const p = season.players.find(p => p.id === r.id);
      assert.equal(p.team, league.resolve(game[side]).id);
      const firstRoundNumbers = { 'kursai-kipy-islam': 85, 'kursai-bisenov-zhalgas': 2, 'egmg-otegen-ruslan': 9 };
      assert.equal(r.number, firstRoundNumbers[p.id] ?? p.number);
      assert.ok(page.includes('#player/' + p.id));
      assert.ok(playerPage(p.id).includes('#match/3'));
      if (r.minutes && p.stats.gp === 1) {
        assert.equal(p.stats.reb, r.def + r.off);
        for (const k of ['pts','ast','stl','blk','eff']) assert.equal(p.stats[k], r[k]);
      }
    }
  }
});

test('round one photos have a thumbnail and full image, filtered by match', async () => {
  setData(season);
  const page = media(new URLSearchParams());
  const frames = [...page.matchAll(/class="photo-frame[^"]*" href="([^"]+)"/g)].map(row => row[1]);
  assert.equal(frames.length, 105);
  assert.equal(new Set(frames).size, 105);
  assert.doesNotMatch(page, /drive\.google\.com/);
  for (const [game,count] of [[1,52],[2,53]]) {
    const album = media(new URLSearchParams({tab:'photo', game}));
    assert.equal((album.match(/class="photo-frame/g) || []).length, count);
    assert.ok(album.includes('href="#match/' + game + '"'));
    assert.ok(matchPage(game).includes('#media?tab=photo&amp;game=' + game));
  }
  assert.doesNotMatch(matchPage(3), /#media\?tab=photo/);
  for (const src of frames) {
    const thumb = src.replace(/\/([^/]+)$/, '/thumb/$1');
    assert.ok(page.includes('src="' + thumb + '"'));
    for (const path of [thumb,src]) {
      const image = await readFile(new URL('..' + path, import.meta.url));
      assert.equal(image.toString('ascii',8,12), 'WEBP');
    }
  }
});

test('26 December box score credits ISKER and KURSAY in official report order', () => {
  setData(season);
  const league = makeLeague({...season, matches: season.matches.filter(m => m.date <= '2026-12-26')});
  const game = league.matches.get(4);
  assert.equal(game.status, 'final');
  assert.deepEqual([game.date, game.time, game.period], ['2026-12-26', '20:00', 4]);
  assert.deepEqual([game.home, game.away].map(slot => league.resolve(slot).id), ['isker','kursai']);
  assert.deepEqual(game.score, [102,70]);
  assert.deepEqual(game.quarters, [[21,19],[25,17],[34,19],[22,15]]);
  assert.deepEqual([game.boxscore.leadChanges, game.boxscore.ties], [10,6]);
  checkRegulationBox(league, game, [
    [102,28,34,13,29,7,10,28,16,2,26,3,11,11,20,132],
    [70,18,35,7,23,13,23,15,10,1,19,11,16,20,11,76],
  ], [[40,36,12,1],[60,5,7,2]], [10,10], [9,9]);
  assert.deepEqual(league.standings().slice(0,2).map(r => [r.team.id,r.w,r.l,r.pf,r.pa,r.pts]),
    [['isker',2,0,195,134,4], ['kursai',1,1,143,171,3]]);
});

test('27 December Pride vs EGMG credits each player by identity even for reused numbers', () => {
  setData(season);
  const league = makeLeague({...season, matches: season.matches.filter(m => m.id <= 5)});
  const game = league.matches.get(5);
  assert.equal(game.status, 'final');
  assert.deepEqual([game.date, game.time, game.period], ['2026-12-27', '20:00', 4]);
  assert.deepEqual([game.home, game.away].map(slot => league.resolve(slot).id), ['pride','egmg']);
  assert.deepEqual(game.score, [86,69]);
  assert.deepEqual(game.quarters, [[25,13],[26,14],[18,19],[17,23]]);
  assert.deepEqual([game.boxscore.leadChanges, game.boxscore.ties], [2,3]);
  checkRegulationBox(league, game, [
    [86,15,26,15,28,11,17,17,13,3,26,6,11,16,13,113],
    [69,19,37,8,21,7,11,9,7,0,21,8,14,13,16,62],
  ], [[49,29,12,1],[51,5,6,0]], [12,10], [12,10]);
  const line = (id, side, n) => league.matches.get(id).boxscore[side].players.find(r => r.number === n);
  assert.equal(line(3,'home',6).id, 'egmg-qibatollaev-amandyq');
  assert.equal(line(5,'away',6).id, 'egmg-kitenbaev-erbol');
  assert.equal(line(5,'away',17).id, 'egmg-kitenbaev-rasul');
  assert.equal(line(5,'away',9).id, 'egmg-mynturganov-islam');
  assert.equal(line(5,'home',0).id, 'pride-konysov-nurlybek');
  assert.equal(line(5,'home',10).id, 'pride-absenov-nurba');
  assert.equal(line(5,'home',14).id, 'pride-alilkhan-gennadiev');
  assert.equal(line(5,'home',77).id, 'pride-berikov-mukhammed');
  assert.deepEqual(league.standings().slice(2,5).map(r => [r.team.id,r.w,r.l,r.pf,r.pa,r.pts]),
    [['pride',1,0,86,69,2], ['barsy',1,0,88,73,2], ['egmg',0,2,138,159,2]]);
});

function checkRegulationBox(league, game, reported, facts, listed, played) {
  const html = matchPage(game.id);
  assert.doesNotMatch(html, /NaN|undefined|ot-summary/);
  const fields = 'pts two twoAtt three threeAtt ft ftAtt ast stl blk def off to fd pf eff'.split(' ');
  for (const [index, side] of ['home','away'].entries()) {
    const {players, extra, minutes, pm} = game.boxscore[side];
    const team = game.stats[side];
    assert.equal(game.quarters.reduce((sum, pair) => sum + pair[index], 0), team.pts);
    assert.deepEqual(fields.map(k => team[k]), reported[index]);
    assert.deepEqual([team.possession,team.maxLead,team.run,team.timeouts], facts[index]);
    assert.equal(team.reb, team.def + team.off);
    assert.equal(team.pts, game.score[index]);
    assert.equal(players.length, listed[index]);
    assert.equal(new Set(players.map(r => r.id)).size, players.length);
    assert.equal(new Set(players.map(r => r.number)).size, players.length);
    assert.equal(players.filter(r => r.starter).length, 5);
    assert.equal(players.filter(r => r.minutes).length, played[index]);
    assert.equal(minutes, '200:00');
    assert.equal(pm, 5 * (game.score[index] - game.score[1-index]));
    assert.equal(players.reduce((sum, r) => sum + (r.pm || 0), 0), pm);
    let seconds = 0;
    for (const r of players) {
      const p = season.players.find(p => p.id === r.id);
      assert.equal(p.team, league.resolve(game[side]).id);
      assert.ok(html.includes('#player/' + r.id));
      assert.ok(playerPage(r.id).includes('#match/' + game.id));
      if (!r.minutes) continue;
      const [min,sec] = r.minutes.split(':').map(Number);
      seconds += min * 60 + sec;
      assert.equal(r.pts, 2*r.two + 3*r.three + r.ft);
      assert.equal(r.eff, r.pts + r.ast + r.def + r.off + r.stl + r.blk + r.fd
        - r.pf - r.to - (r.twoAtt-r.two) - (r.threeAtt-r.three) - (r.ftAtt-r.ft));
    }
    assert.equal(seconds, 200*60);
    for (const k of fields) {
      const teamOnly = k === 'eff' ? extra.def + extra.off - extra.to : (extra[k] || 0);
      assert.equal(players.reduce((sum,r) => sum + (r[k] || 0), teamOnly), team[k], k);
    }
  }
}

test('season totals follow player IDs through shirt changes and exclude DNP entries', () => {
  const played = season.matches.filter(m => m.status === 'final' && m.boxscore)
    .flatMap(m => [...m.boxscore.home.players, ...m.boxscore.away.players])
    .filter(r => r.minutes && !/^0?0:00$/.test(r.minutes));
  for (const [id, numbers] of [['isker-utegen-rustam',[22,13]], ['kursai-bisenov-zhalgas',[2,85]],
    ['kursai-kipy-islam',[85,72]], ['egmg-otegen-ruslan',[9,33]]]) {
    assert.deepEqual(played.filter(r => r.id === id).slice(0,2).map(r => r.number), numbers);
  }
  for (const player of season.players) {
    const rows = played.filter(r => r.id === player.id);
    assert.equal(player.stats?.gp ?? 0, rows.length, player.id);
    if (!rows.length) continue;
    assert.equal(player.stats.reb, rows.reduce((sum,r) => sum + r.def + r.off, 0), player.id);
    for (const k of ['pts','ast','stl','blk','eff'])
      assert.equal(player.stats[k], rows.reduce((sum,r) => sum + r[k], 0), player.id + ' ' + k);
  }
});
