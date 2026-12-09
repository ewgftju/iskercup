// A coaching-board possession is illustrative. World units are metres on a 28 × 15 court.
const copy = (ru, kk) => ({ ru, kk });

export const possessions = [
  {
    title: copy('Пас из прохода', 'Өтуден кейінгі пас'),
    prompt: copy(
      'Защитник оставил дальний угол и вышел к мячу. Кому отдать пас?',
      'Қорғаушы алыс бұрышты тастап, допқа қарай шықты. Пасты кімге бересің?'
    ),
    choices: [
      {
        label: copy('№ 2 · В угол', '№ 2 · Бұрышқа'),
        outcome: copy('Открытая трёшка', 'Үш ұпайлыққа мүмкіндік'),
        body: copy(
          'Второй номер остался за дугой один. Мяч долетел быстрее, чем защитник вернулся из-под кольца.',
          'Екінші нөмір доғаның сыртында бос қалды. Доп қорғаушыдан бұрын жетті.'
        ),
        good: true,
      },
      {
        label: copy('№ 5 · Под кольцо', '№ 5 · Себет астына'),
        outcome: copy('Перехват в краске', 'Допты айып алаңында қиып кетті'),
        body: copy(
          'Центровой ждал мяч за спиной защитника. Защитник стоял на линии паса и первым коснулся мяча.',
          'Орталық ойыншы қорғаушының артында қалды. Қорғаушы пас жолын жауып, допқа бірінші жетті.'
        ),
        good: false,
      },
    ],
  },
  {
    title: copy('Ловушка после заслона', 'Тосқауылдан кейінгі қысым'),
    prompt: copy(
      'После заслона два защитника зажали игрока с мячом. Кто поможет выйти из ловушки?',
      'Тосқауылдан кейін доп ұстаған ойыншыны екі қорғаушы қысты. Допты кімге беруге болады?'
    ),
    choices: [
      {
        label: copy('№ 3 · В ближний угол', '№ 3 · Жақын бұрышқа'),
        outcome: copy('Передачу прочитали', 'Қорғаушы пасты қиып кетті'),
        body: copy(
          'Защитник третьего номера уже сместился к боковой линии. Длинный пас дал ему время перехватить мяч.',
          'Үшінші нөмірдің қорғаушысы бүйір сызыққа қарай ығысқан еді. Ұзын пасты қиып үлгерді.'
        ),
        good: false,
      },
      {
        label: copy('№ 5 · В центр', '№ 5 · Ортаға'),
        outcome: copy('Четверо против троих', 'Төртеуі үшеуіне қарсы'),
        body: copy(
          'Пятый номер открылся за спинами двух защитников. Когда к нему вышли из угла, он перевёл мяч свободному партнёру.',
          'Бесінші нөмір екі қорғаушының артына шықты. Бұрыштағы қорғаушы жақындағанда, допты бос әріптесіне жеткізді.'
        ),
        good: true,
      },
    ],
  },
  {
    title: copy('Игра без мяча', 'Допсыз ойын'),
    prompt: copy(
      'Защитник вышел перед третьим номером. Кому можно отдать передачу на ход?',
      'Қорғаушы үшінші нөмірдің алдына шықты. Қай ойыншыға қозғалыс үстінде пас бересің?'
    ),
    choices: [
      {
        label: copy('№ 3 · На рывок', '№ 3 · Жүгірісіне'),
        outcome: copy('Выход к кольцу', 'Себетке жол ашылды'),
        body: copy(
          'Третий номер ушёл за спину своего защитника. Пас с отскоком пришёл ему в шаг, и он вышел на бросок из-под кольца.',
          'Үшінші нөмір қорғаушының артынан жүгіріп өтті. Жерден серпілген пас дәл алдына түсіп, себет астынан лақтыруға жол ашылды.'
        ),
        good: true,
      },
      {
        label: copy('№ 2 · На дальний край', '№ 2 · Алыс қапталға'),
        outcome: copy('Потеря на переводе', 'Ұзын пас қарсыласқа кетті'),
        body: copy(
          'Защитник дальнего края видел и мяч, и своего игрока. Он сделал шаг вперёд и перехватил диагональ.',
          'Алыс қапталдағы қорғаушы допты да, өз ойыншысын да көріп тұрды. Алға бір адым басып, қиғаш пасты қиып кетті.'
        ),
        good: false,
      },
    ],
  },
];

// Actor keys o1…o5 and d1…d5 identify the same pieces throughout a possession.
// Each movement waypoint contains [fraction of elapsed time, x, z].
// For a ball segment the destination sets the flight type: hold, pass, bounce, shot or dribble.
const plays = [
  {
    start: {
      o1: [7.6, 2.25],
      o2: [12.65, -6.8],
      o3: [3.5, -4.35],
      o4: [7.0, 6.25],
      o5: [11.55, 1.05],
      d1: [8.35, 3.0],
      d2: [10.6, -2.45],
      d3: [4.85, -3.65],
      d4: [7.9, 4.95],
      d5: [9.95, 1.55],
    },
    read: [{ from: [12, -5.65], via: [11.2, -4.5], to: 'd2' }],
    branches: [
      {
        target: 'o2',
        moves: {
          o1: [[0.28, 7.95, 1.95]],
          o2: [[0.43, 12.48, -6.85]],
          d1: [[0.4, 8.6, 2.42]],
          d2: [
            [0.26, 10.75, -2.6],
            [0.8, 11.8, -5.05],
          ],
          o5: [[0.77, 11.55, 0.68]],
          d5: [[0.77, 10.83, 0.65]],
          o3: [[0.8, 4.08, -4.78]],
          d3: [[0.8, 5.3, -3.7]],
        },
        ball: [
          [0, 'o1'],
          [0.12, 'o1', 'hold'],
          [0.43, 'o2', 'pass'],
          [0.58, 'o2', 'hold'],
          [0.9, [12.425, 0, 3.12], 'shot'],
          [1, [12.425, 0, 2.16], 'drop'],
        ],
      },
      {
        target: 'o5',
        moves: {
          o1: [[0.27, 7.98, 1.96]],
          o5: [
            [0.42, 11.23, 0.78],
            [0.85, 10.9, 0.36],
          ],
          d1: [[0.38, 8.72, 2.62]],
          d5: [
            [0.39, 9.58, 1.37],
            [0.59, 9.13, 0.86],
            [1, 7.24, -0.22],
          ],
          d2: [[0.8, 9.63, -2.5]],
          o3: [[1, 2.19, -3.94]],
          o4: [[1, 5.79, 5.65]],
        },
        ball: [
          [0, 'o1'],
          [0.13, 'o1', 'hold'],
          [0.39, 'd5', 'bounce'],
          [0.59, 'd5', 'hold'],
          [1, 'd5', 'dribble'],
        ],
      },
    ],
  },
  {
    start: {
      o1: [4.82, -2.6],
      o2: [12.24, 6.68],
      o3: [12.05, -6.68],
      o4: [4.26, 4.8],
      o5: [8.0, 0.62],
      d1: [5.72, -1.98],
      d2: [10.68, 4.28],
      d3: [9.25, -5.1],
      d4: [5.1, 3.75],
      d5: [6.08, -3.73],
    },
    read: [{ from: [7.45, -2.7], via: [6.9, -3.7], to: 'd5' }],
    branches: [
      {
        target: 'o3',
        moves: {
          o1: [[0.24, 4.6, -2.88]],
          o3: [[0.47, 11.72, -6.78]],
          o5: [[0.73, 9.12, 0.35]],
          d1: [[0.32, 5.45, -2.24]],
          d3: [
            [0.41, 8.91, -4.98],
            [0.65, 8.42, -4.58],
            [1, 6.38, -4.01],
          ],
          d5: [[0.32, 5.83, -3.73]],
          o4: [[1, 2.48, 4.05]],
        },
        ball: [
          [0, 'o1'],
          [0.14, 'o1', 'hold'],
          [0.41, 'd3', 'pass'],
          [0.63, 'd3', 'hold'],
          [1, 'd3', 'dribble'],
        ],
      },
      {
        target: 'o5',
        moves: {
          o1: [[0.24, 4.62, -2.6]],
          o5: [
            [0.34, 8.8, 0.46],
            [0.62, 9.73, 0.85],
          ],
          d1: [
            [0.32, 5.52, -2.12],
            [0.85, 6.8, -1.25],
          ],
          d5: [
            [0.38, 5.9, -3.6],
            [0.94, 7.57, -1.65],
          ],
          d2: [
            [0.28, 10.53, 3.98],
            [0.66, 10.45, 2.03],
          ],
          o2: [[0.79, 12.56, 6.82]],
          d4: [[0.8, 6.25, 4.0]],
          o4: [[0.92, 4.7, 5.35]],
        },
        ball: [
          [0, 'o1'],
          [0.1, 'o1', 'hold'],
          [0.34, 'o5', 'pass'],
          [0.62, 'o5', 'dribble'],
          [0.86, 'o2', 'pass'],
          [1, 'o2', 'hold'],
        ],
      },
    ],
  },
  {
    start: {
      o1: [4.0, -1.8],
      o2: [11.25, 6.1],
      o3: [8.17, -5.22],
      o4: [3.23, 5.15],
      o5: [7.93, 0.58],
      d1: [5.48, -1.33],
      d2: [10.05, 4.89],
      d3: [7.32, -4.22],
      d4: [4.7, 4.33],
      d5: [8.92, 1.19],
    },
    read: [{ from: [8.45, -4.5], via: [7.75, -4.0], to: 'd3' }],
    branches: [
      {
        target: 'o3',
        moves: {
          o3: [
            [0.17, 8.66, -5.4],
            [0.49, 10.82, -2.75],
            [0.73, 11.65, -1.12],
          ],
          o1: [[0.31, 4.37, -2.27]],
          d1: [[0.39, 5.62, -1.82]],
          d3: [
            [0.27, 7.61, -4.48],
            [0.69, 9.84, -3.49],
            [0.92, 10.62, -2.43],
          ],
          d5: [
            [0.49, 8.97, 0.76],
            [0.89, 10.5, -0.28],
          ],
          o5: [[0.82, 7.8, 1.46]],
        },
        ball: [
          [0, 'o1'],
          [0.17, 'o1', 'hold'],
          [0.49, 'o3', 'bounce'],
          [0.73, 'o3', 'hold'],
          [0.93, [12.425, 0, 3.13], 'layup'],
          [1, [12.425, 0, 2.27], 'drop'],
        ],
      },
      {
        target: 'o2',
        moves: {
          o1: [[0.26, 4.4, -1.6]],
          o2: [[0.61, 11.35, 5.86]],
          o3: [[0.62, 9.45, -3.86]],
          d2: [
            [0.42, 9.0, 3.77],
            [0.68, 8.36, 3.3],
            [1, 6.71, 2.63],
          ],
          d1: [[0.39, 5.75, -1.23]],
          d3: [[0.78, 8.68, -3.12]],
          o4: [[0.97, 2.78, 4.68]],
          d4: [[0.97, 4.03, 4.14]],
        },
        ball: [
          [0, 'o1'],
          [0.11, 'o1', 'hold'],
          [0.42, 'd2', 'pass'],
          [0.64, 'd2', 'hold'],
          [1, 'd2', 'dribble'],
        ],
      },
    ],
  },
];

export function passTargets(index) {
  const play = plays[index] || plays[0];
  return play.branches.map(({ target }) => ({
    point: [...play.start[target], 0],
    number: Number(target.slice(1)),
  }));
}

function interpolate(a, b, t) {
  return a.map((value, axis) => value + (b[axis] - value) * t);
}

function playerAt(play, branch, key, t) {
  let [lastX, lastZ] = play.start[key];
  let lastTime = 0;
  for (const [time, x, z] of branch?.moves[key] || []) {
    if (t <= time) {
      const weight = (t - lastTime) / (time - lastTime);
      // Accelerate and plant before changing direction.
      const eased = weight * weight * (3 - 2 * weight);
      return interpolate([lastX, lastZ], [x, z], eased);
    }
    lastTime = time;
    lastX = x;
    lastZ = z;
  }
  return [lastX, lastZ];
}

function ballAnchor(play, branch, destination, time) {
  if (Array.isArray(destination)) return destination;
  const [x, z] = playerAt(play, branch, destination, time);
  // Offset the ball from the body so the number remains visible from the sideline.
  return [x + 0.47, z + 0.29, 0.87];
}

function ballAt(play, branch, time) {
  if (!branch) return ballAnchor(play, null, 'o1', 0);
  for (let i = 1; i < branch.ball.length; i++) {
    const [end, destination, flight] = branch.ball[i];
    if (time > end) continue;
    const [start, origin] = branch.ball[i - 1];
    const t = (time - start) / (end - start);
    if (flight === 'hold' || flight === 'dribble') {
      const point = ballAnchor(play, branch, destination, time);
      if (flight === 'dribble') point[2] -= 0.65 * Math.abs(Math.sin(2 * Math.PI * t));
      return point;
    }
    const from = ballAnchor(play, branch, origin, start);
    const to = ballAnchor(play, branch, destination, end);
    const point = interpolate(from, to, t);
    const arc = 4 * t * (1 - t);
    if (flight === 'bounce') point[2] = 0.11 + (point[2] - 0.11) * Math.abs(2 * t - 1);
    if (flight === 'pass') point[2] += 0.55 * arc;
    if (flight === 'shot') point[2] += 2.75 * arc;
    if (flight === 'layup') point[2] += 0.75 * arc;
    return point;
  }
  const [end, destination] = branch.ball[branch.ball.length - 1];
  return ballAnchor(play, branch, destination, end);
}

const decimals = (n) => Number(n.toFixed(2));
const svgPoint = ([x, y]) => decimals(x) + ' ' + decimals(y);
const gradients = `
  <defs>
    <linearGradient id="pos-ivory" x2=".35" y2="1" gradientUnits="objectBoundingBox">
      <stop stop-color="#fffdf3"/><stop offset=".68" stop-color="#e8f2e5"/><stop offset="1" stop-color="#a8c8b7"/>
    </linearGradient>
    <linearGradient id="pos-graphite" x2=".55" y2="1" gradientUnits="objectBoundingBox">
      <stop stop-color="#41616a"/><stop offset="1" stop-color="#172e38"/>
    </linearGradient>
    <radialGradient id="pos-leather" cx=".33" cy=".21" r=".84">
      <stop stop-color="#ffd7a0"/><stop offset=".44" stop-color="#ff9545"/><stop offset="1" stop-color="#be4d20"/>
    </radialGradient>
  </defs>`;

function metrics(project) {
  const origin = project(0, 0),
    x = project(1, 0),
    z = project(0, 1);
  return [
    Math.hypot(x[0] - origin[0], z[0] - origin[0]),
    Math.hypot(x[1] - origin[1], z[1] - origin[1]),
  ];
}

function piece(project, scale, key, point, chosen) {
  const offense = key[0] === 'o';
  const radius = offense ? 0.6 : 0.52;
  const rx = decimals(scale[0] * radius),
    ry = decimals(scale[1] * radius);
  const ground = project(...point, 0);
  const top = project(...point, offense ? 0.52 : 0.39);
  const thick = decimals(ground[1] - top[1]);
  const stroke = chosen ? '#e96939' : '#173c41';
  const shadow = `<ellipse cx="${decimals(ground[0] + 2)}" cy="${decimals(ground[1] + 2)}" rx="${rx * 1.16}" ry="${ry * 1.1}" fill="#102a30" opacity=".33"/>`;
  let shape;
  if (offense) {
    shape = `<path d="M-${rx} 0 A${rx} ${ry} 0 0 0 ${rx} 0 v${thick} a${rx} ${ry} 0 0 1 -${2 * rx} 0Z" fill="#285451" stroke="#183739" stroke-width="1"/>
      <ellipse rx="${rx}" ry="${ry}" fill="url(#pos-ivory)" stroke="${stroke}" stroke-width="${chosen ? 2.1 : 1.3}"/>
      <text y="${decimals(ry * 0.54)}" text-anchor="middle" font-family="system-ui,sans-serif" font-size="${decimals(ry * 1.85)}" font-weight="850" fill="#173a3c">${key.slice(1)}</text>`;
  } else {
    // A beveled six-sided counter and an engraved X distinguish defense without relying on colour.
    const hex = [
      [-rx, 0],
      [-rx * 0.55, -ry],
      [rx * 0.55, -ry],
      [rx, 0],
      [rx * 0.55, ry],
      [-rx * 0.55, ry],
    ];
    const bevel = [
      hex[0],
      hex[5],
      hex[4],
      hex[3],
      ...[hex[3], hex[4], hex[5], hex[0]].map(([x, y]) => [x, y + thick]),
    ];
    shape = `<polygon points="${bevel.map(svgPoint).join(' ')}" fill="#132932" stroke="#0f2931"/>
      <polygon points="${hex.map(svgPoint).join(' ')}" fill="url(#pos-graphite)" stroke="#dfab81" stroke-width="1.2"/>
      <path d="M${svgPoint([-rx * 0.33, -ry * 0.44])}L${svgPoint([rx * 0.33, ry * 0.44])} M${svgPoint([-rx * 0.33, ry * 0.44])}L${svgPoint([rx * 0.33, -ry * 0.44])}" stroke="#f4d3ae" stroke-width="1.4" stroke-linecap="round"/>`;
  }
  return {
    shadow,
    face: `<g transform="translate(${svgPoint(top)})">${shape}</g>`,
    depth: ground[1],
  };
}

function defensiveRead(project, from, via, to) {
  const a = project(...from),
    b = project(...via),
    end = project(...to);
  const dx = end[0] - b[0],
    dy = end[1] - b[1];
  const length = Math.hypot(dx, dy);
  if (length < 1) return '';
  const normal = [-dy / length, dx / length];
  const tip = [end[0] - (6 * dx) / length, end[1] - (6 * dy) / length];
  const base = [tip[0] - (7 * dx) / length, tip[1] - (7 * dy) / length];
  const left = [base[0] + normal[0] * 3.7, base[1] + normal[1] * 3.7];
  const right = [base[0] - normal[0] * 3.7, base[1] - normal[1] * 3.7];
  return `<path d="M${svgPoint(a)} Q${svgPoint(b)} ${svgPoint(tip)}" fill="none" stroke="#263f43" stroke-width="2.8" stroke-dasharray="5 5" opacity=".77"/>
    <path d="M${svgPoint(left)}L${svgPoint(tip)}L${svgPoint(right)}" fill="none" stroke="#263f43" stroke-width="2.5" stroke-linecap="round"/>`;
}

function leatherBall(project, scale, point) {
  const [x, y] = project(...point),
    shadow = project(point[0], point[1], 0);
  const radius = decimals(scale[0] * 0.29);
  return `<ellipse cx="${decimals(shadow[0] + 2)}" cy="${decimals(shadow[1] + 1)}" rx="${radius * 1.12}" ry="${radius * 0.42}" fill="#33291f" opacity=".29"/>
    <g transform="translate(${svgPoint([x, y])}) scale(${radius})">
      <circle r="1" fill="url(#pos-leather)" stroke="#54311e" stroke-width=".17"/>
      <path d="M-.72-.65Q-.22-.28.09.06Q.49.49.63.71M-.89.4Q-.1.16.9-.39M.18-.92Q.64-.35.29.02 M-.26.89Q-.67.26-.3.04" fill="none" stroke="#663b23" stroke-width=".12" stroke-linecap="round"/>
    </g>`;
}

export function drawPossession(project, index, choice = null, progress = 0) {
  const play = plays[index] || plays[0];
  const branch = Number.isInteger(choice) ? play.branches[choice] : null;
  const time = branch ? Math.max(0, Math.min(1, progress)) : 0;
  const scale = metrics(project);
  let marks = '';
  if (!branch) {
    marks = play.read
      .map(({ from, via, to }) => defensiveRead(project, from, via, play.start[to]))
      .join('');
  } else if (time > 0.02 && time < 0.99) {
    const sampled = [];
    for (let i = 0; i < 8; i++) {
      const t = Math.max(0, time - 0.17 * (1 - i / 7));
      sampled.push(svgPoint(project(...ballAt(play, branch, t))));
    }
    marks = `<polyline points="${sampled.join(' ')}" fill="none" stroke="#fff0c7" stroke-width="4" stroke-linecap="round" opacity=".87"/>`;
  }
  const pucks = Object.keys(play.start)
    .map((key) =>
      piece(project, scale, key, playerAt(play, branch, key, time), branch?.target === key)
    )
    .sort((a, b) => a.depth - b.depth);
  return `<g aria-hidden="true" pointer-events="none">${gradients}${marks}
    ${pucks.map((p) => p.shadow).join('')}${pucks.map((p) => p.face).join('')}
    ${leatherBall(project, scale, ballAt(play, branch, time))}</g>`;
}
