import {
  ballAt,
  catchTime,
  clamp,
  decisionTime,
  hoop,
  mix,
  offenseAt,
  passStart,
  piecesAt,
  shotStart,
  swishTime,
} from './model.js';

const TAU = Math.PI * 2;
const SOFT_LINE = 'rgba(251,230,192,.84)';
const delta = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (a) => {
  const l = Math.hypot(...a) || 1;
  return a.map((v) => v / l);
};
const interpolate = (a, b, f) => a.map((v, i) => mix(v, b[i], f));
const rect = (x0, z0, x1, z1, y = 0) => [
  [x0, y, z0],
  [x1, y, z0],
  [x1, y, z1],
  [x0, y, z1],
];
function ring(x, y, z, r, from = 0, to = TAU, count = 40, rz = r) {
  return Array.from({ length: count + 1 }, (_, i) => {
    const a = mix(from, to, i / count);
    return [x + r * Math.cos(a), y, z + rz * Math.sin(a)];
  });
}
function rgb(values, factor = 1) {
  return `rgb(${values.map((v) => Math.round(clamp(v * factor, 0, 255))).join(',')})`;
}
function camera(mode, yaw, pitch, time, branch, w, h) {
  let eye, target, focal;
  if (mode === 'eyes') {
    const [x, z] = offenseAt(1, time);
    const read = clamp((time - decisionTime) / 1.35, 0, 1),
      release = clamp((time - shotStart) / 1.05, 0, 1);
    const lookX =
      branch === 'corner'
        ? mix(1.55, 4.4, read) * (1 - release)
        : mix(1.55, 0.72, read) * (1 - release);
    eye = [x, 1.72, z + 0.15];
    target = [lookX, mix(1.53, 2.58, release), 1.77];
    const horizontalFov = (82 * Math.PI) / 180,
      verticalFov = (63 * Math.PI) / 180;
    focal = Math.min(w / (2 * Math.tan(horizontalFov / 2)), h / (2 * Math.tan(verticalFov / 2)));
  } else {
    const top = mode === 'top',
      el = top ? 1.558 : pitch,
      az = top ? 0 : yaw;
    const out = [Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az)];
    target = [0, 0.13, 6.5];
    focal = h / (2 * Math.tan(((top ? 25 : 36) * Math.PI) / 360));
    const fw = out.map((n) => -n),
      right = unit(cross(fw, [0, 1, 0])),
      up = cross(right, fw);
    const frame = [...rect(-7.9, -0.6, 7.9, 14.35), [0, 4.02, 1.01], [0, 0.08, -1.0]];
    let distance = 1;
    for (const pt of frame) {
      const p = delta(pt, target),
        horizontal = (Math.abs(dot(p, right)) * focal) / (w * 0.465),
        vertical = (Math.abs(dot(p, up)) * focal) / (h * 0.45);
      distance = Math.max(distance, dot(p, out) + Math.max(horizontal, vertical));
    }
    eye = target.map((n, i) => n + out[i] * distance);
  }
  const forward = unit(delta(target, eye)),
    right = unit(cross(forward, [0, 1, 0])),
    up = cross(right, forward);
  const convert = (p) => {
    const v = delta(p, eye);
    return [dot(v, right), dot(v, up), dot(v, forward)];
  };
  const project = (v) => [w * 0.5 + (v[0] * focal) / v[2], h * 0.505 - (v[1] * focal) / v[2], v[2]];
  return { eye, focal, convert, project, right, up, forward };
}
function planks() {
  let seed = 70948;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const result = [];
  for (let i = 0; i < 36; i++) {
    const x0 = -7.5 + (i * 15) / 36,
      x1 = x0 + 15 / 36;
    let z0 = 0,
      z1 = 1 + random() * 2.45;
    while (z0 < 14) {
      z1 = Math.min(14, z1);
      const light = 1 + 0.14 * Math.sin((x0 + 6) * 0.23) - 0.12 * (z0 / 14) + (random() - 0.5) * 0.12;
      result.push({
        shape: rect(x0, z0, x1, z1),
        color: rgb([142, 102, 70], light),
        grain: [
          [x0 + 0.15, 0, z0 + 0.15],
          [x0 + 0.12, 0, (z0 + z1) / 2],
          [x0 + 0.16, 0, z1 - 0.1],
        ],
      });
      z0 = z1;
      z1 = z0 + 1.6 + random() * 2.8;
    }
  }
  return result;
}
const boards = planks();

export function drawCourt(ctx, width, height, dpr, state) {
  if (!width || !height) return [];
  const { time, mode, yaw, pitch, branch } = state;
  const w = width,
    h = height,
    near = 0.11;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  const cam = camera(mode, yaw, pitch, time, branch, w, h);
  const { convert, project, focal } = cam;
  const depth = (p) => convert(p)[2];
  const screen = (p) => {
    const v = convert(p);
    return v[2] > near ? project(v) : null;
  };
  function projectedPolygon(points) {
    const v = points.map(convert),
      res = [];
    for (let i = 0; i < v.length; i++) {
      const a = v[(i + v.length - 1) % v.length],
        b = v[i],
        inA = a[2] >= near,
        inB = b[2] >= near;
      if (inA !== inB) res.push(interpolate(a, b, (near - a[2]) / (b[2] - a[2])));
      if (inB) res.push(b);
    }
    return res.map(project);
  }
  function poly(points, color) {
    const p = projectedPolygon(points);
    if (p.length < 3) return;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(p[0][0], p[0][1]);
    for (let i = 1; i < p.length; i++) ctx.lineTo(p[i][0], p[i][1]);
    ctx.closePath();
    ctx.fill();
  }
  function line(points, color, meters = 0.04, min = 0.48) {
    if (points.length < 2) return;
    const v = points.map(convert);
    let total = 0,
      count = 0,
      path = false;
    ctx.beginPath();
    for (let i = 1; i < v.length; i++) {
      let a = v[i - 1],
        b = v[i];
      if (a[2] < near && b[2] < near) {
        path = false;
        continue;
      }
      if (a[2] < near) {
        a = interpolate(a, b, (near - a[2]) / (b[2] - a[2]));
        path = false;
      }
      if (b[2] < near) b = interpolate(a, b, (near - a[2]) / (b[2] - a[2]));
      const s = project(a),
        e = project(b);
      if (!path) ctx.moveTo(s[0], s[1]);
      ctx.lineTo(e[0], e[1]);
      path = v[i][2] >= near;
      total += Math.max(0.5, (a[2] + b[2]) / 2);
      count++;
    }
    if (!count) return;
    ctx.strokeStyle = color;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.lineWidth = clamp((focal * meters) / (total / count), min, meters * 90 + min);
    ctx.stroke();
  }
  function cuboid(x0, z0, x1, z1, y0, y1, colors) {
    const lo = rect(x0, z0, x1, z1, y0),
      hi = rect(x0, z0, x1, z1, y1);
    const faces = lo.map((p, i) => ({
      p: [p, lo[(i + 1) % 4], hi[(i + 1) % 4], hi[i]],
      color: colors[i % colors.length],
    }));
    faces.sort((a, b) => depth(a.p[0]) + depth(a.p[1]) - depth(b.p[0]) - depth(b.p[1])).reverse();
    for (const face of faces) poly(face.p, face.color);
    poly(hi, colors.at(-1));
  }
  function dotted(a, b, color, size = 0.045, step = 0.25) {
    const d = Math.hypot(...delta(b, a)),
      count = Math.ceil(d / step);
    for (let i = 0; i < count; i++)
      line([interpolate(a, b, i / count), interpolate(a, b, (i + 0.46) / count)], color, size);
  }
  function groundShadow(x, z, r, opacity = 1) {
    for (let i = 3; i >= 0; i--)
      poly(
        ring(
          x + r * 0.22,
          0.018,
          z + r * 0.18,
          r * (1.06 + i * 0.16),
          0,
          TAU,
          22,
          r * (0.72 + i * 0.09)
        ),
        `rgba(10,18,29,${(0.095 + (3 - i) * 0.013) * opacity})`
      );
  }
  // A broad blue studio light on a platform with a thin copper edge.
  const bg = ctx.createLinearGradient(0, 0, w * 0.25, h);
  bg.addColorStop(0, '#1d2c36');
  bg.addColorStop(0.54, '#13212d');
  bg.addColorStop(1, '#131b24');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  const glow = ctx.createRadialGradient(w * 0.73, h * 0.07, 0, w * 0.73, h * 0.07, w * 0.7);
  glow.addColorStop(0, 'rgba(113,142,157,.25)');
  glow.addColorStop(1, 'rgba(113,142,157,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);
  if (mode !== 'eyes') {
    for (let x = -25; x <= 25; x += 3)
      line(
        [
          [x, -0.64, -12],
          [x, -0.64, 30],
        ],
        'rgba(172,194,200,.055)',
        0.014,
        0.36
      );
    for (let z = -12; z <= 30; z += 3)
      line(
        [
          [-25, -0.64, z],
          [25, -0.64, z],
        ],
        'rgba(172,194,200,.055)',
        0.014,
        0.36
      );
    for (let i = 5; i >= 1; i--)
      poly(
        rect(-7.82 - i * 0.11, -0.34 - i * 0.06, 7.94 + i * 0.12, 14.35 + i * 0.1, -0.54),
        `rgba(3,10,17,${0.028 + (5 - i) * 0.019})`
      );
  }
  cuboid(-7.85, -0.35, 7.85, 14.35, -0.47, -0.13, [
    '#101a22',
    '#131e28',
    '#233441',
    '#25343c',
    '#273c48',
  ]);
  cuboid(-7.83, -0.33, 7.83, 14.33, -0.23, -0.19, [
    '#8c664e',
    '#ad724c',
    '#d38a52',
    '#987259',
    '#344856',
  ]);
  cuboid(-7.81, -0.31, 7.81, 14.31, -0.13, -0.006, [
    '#1b2834',
    '#25333f',
    '#30424c',
    '#35434b',
    '#324953',
  ]);
  for (const board of boards) {
    poly(board.shape, board.color);
    line(board.grain, 'rgba(61,39,28,.13)', 0.013, 0.3);
  }
  for (let i = 1; i < 36; i++) {
    const x = -7.5 + (i * 15) / 36;
    line(
      [
        [x, 0.001, 0],
        [x, 0.001, 14],
      ],
      'rgba(55,38,29,.23)',
      0.013,
      0.4
    );
  }
  poly(rect(-2.45, 0, 2.45, 5.8, 0.005), 'rgba(32,54,65,.82)');
  const border = rect(-7.45, 0.05, 7.45, 13.98, 0.01);
  line([...border, border[0]], SOFT_LINE, 0.085);
  line(
    [
      [-2.45, 0.01, 0.05],
      [-2.45, 0.01, 5.8],
      [2.45, 0.01, 5.8],
      [2.45, 0.01, 0.05],
    ],
    SOFT_LINE,
    0.065
  );
  line(ring(0, 0.01, 5.8, 1.8, 0, Math.PI), SOFT_LINE, 0.06);
  for (let i = 0; i < 10; i++)
    line(
      ring(0, 0.01, 5.8, 1.8, Math.PI + (i * Math.PI) / 10, Math.PI + ((i + 0.53) * Math.PI) / 10, 4),
      'rgba(250,233,202,.65)',
      0.052
    );
  const av = Math.acos(6.6 / 6.75),
    start = 1.575 + 6.75 * Math.sin(av);
  line(
    [
      [6.6, 0.012, 0.05],
      [6.6, 0.012, start],
      ...ring(0, 0.012, 1.575, 6.75, av, Math.PI - av, 65),
      [-6.6, 0.012, 0.05],
    ],
    SOFT_LINE,
    0.07
  );
  line(ring(0, 0.012, 1.575, 1.25, 0, Math.PI), SOFT_LINE, 0.058);
  line(ring(0, 0.012, 14, 1.8, Math.PI, 2 * Math.PI), SOFT_LINE, 0.065);
  for (const side of [-1, 1]) {
    for (const z of [1.74, 2.57, 3.42, 4.27])
      line(
        [
          [side * 2.45, 0.013, z],
          [side * 2.64, 0.013, z],
        ],
        SOFT_LINE,
        0.055
      );
    line(
      [
        [side * 1.25, 0.013, 0.86],
        [side * 1.25, 0.013, 1.575],
      ],
      SOFT_LINE,
      0.055
    );
  }
  function arrow(from, to, color) {
    const a = [from[0], 0.021, from[1]],
      b = [to[0], 0.021, to[1]],
      d = unit(delta(b, a));
    dotted(a, b, color, 0.06, 0.32);
    const left = [b[0] - 0.43 * d[0] - 0.2 * d[2], 0.023, b[2] - 0.43 * d[2] + 0.2 * d[0]],
      right = [b[0] - 0.43 * d[0] + 0.2 * d[2], 0.023, b[2] - 0.43 * d[2] - 0.2 * d[0]];
    line([left, b, right], color, 0.08);
  }
  if (time < 1.95) arrow(offenseAt(5, time), [0.95, 8.12], 'rgba(255,225,169,.83)');
  else if (time < 3.42) arrow(offenseAt(1, time), [3.12, 6.95], 'rgba(255,228,181,.91)');
  else if (time < passStart + 0.15)
    arrow(
      offenseAt(1, time),
      offenseAt(branch === 'roll' ? 5 : 2, catchTime),
      'rgba(245,249,222,.89)'
    );
  const pieces = piecesAt(time, branch);
  const items = [],
    hits = [];
  for (const piece of pieces) groundShadow(...piece.pos, 0.49, 0.95);
  const [bx, by, bz] = ballAt(time, branch);
  groundShadow(bx, bz, 0.15 + 0.025 * by, 0.62);
  groundShadow(0, 0.05, 0.96, 0.85);
  // Marker faces are sorted in camera space. Opposing pieces use ivory and orange tops.
  function pawn(piece) {
    const [x, z] = piece.pos,
      attacking = piece.offense,
      active = attacking && piece.number === (time < passStart ? 1 : branch === 'roll' ? 5 : 2);
    const selectable = attacking && (piece.number === 5 || piece.number === 2);
    if (mode === 'eyes' && attacking && piece.number === 1) return;
    if (active) {
      line(ring(x, 0.029, z, 0.54, 0, TAU, 32), 'rgba(255,209,130,.93)', 0.055);
    }
    if (selectable && time >= 2.64 && time < passStart) {
      const selected = (piece.number === 5) === (branch === 'roll');
      line(
        ring(x, 0.029, z, selected ? 0.64 : 0.51, 0, TAU, 34),
        selected ? '#fff1c4' : 'rgba(255,239,217,.66)',
        selected ? 0.065 : 0.042
      );
    }
    const shape = [
      [0.34, 0.035],
      [0.39, 0.102],
      [0.37, 0.22],
      [0.29, 0.29],
      [0.29, 0.46],
      [0.35, 0.53],
      [0.35, 0.61],
      [0.305, 0.68],
    ];
    const base = attacking ? [226, 103, 61] : [167, 181, 183],
      faces = [];
    const N = 14;
    for (let i = 0; i < N; i++) {
      const a = (TAU * i) / N,
        b = (TAU * (i + 1)) / N,
        mid = (a + b) / 2;
      const normal = [Math.cos(mid), 0, Math.sin(mid)],
        visible = normal[0] * (cam.eye[0] - x) + normal[2] * (cam.eye[2] - z);
      if (visible < -0.25) continue;
      const value =
        0.67 + 0.31 * Math.max(0, Math.cos(mid - 3.9)) + 0.07 * Math.max(0, Math.sin(mid));
      for (let j = 1; j < shape.length; j++) {
        const [r0, y0] = shape[j - 1],
          [r1, y1] = shape[j],
          offset = j === 2 ? 0.77 : j === 3 ? 0.7 : j === 6 ? 1.1 : 1;
        faces.push({
          p: [
            [x + r0 * Math.cos(a), y0, z + r0 * Math.sin(a)],
            [x + r0 * Math.cos(b), y0, z + r0 * Math.sin(b)],
            [x + r1 * Math.cos(b), y1, z + r1 * Math.sin(b)],
            [x + r1 * Math.cos(a), y1, z + r1 * Math.sin(a)],
          ],
          color: rgb(base, value * offset),
        });
      }
    }
    for (const face of faces) poly(face.p, face.color);
    const ringTop = ring(x, 0.68, z, 0.305, 0, TAU, 26);
    poly(ringTop, attacking ? '#f69863' : '#e0e5db');
    line(
      ring(x, 0.681, z, 0.276, 0, TAU, 26),
      attacking ? 'rgba(255,209,159,.79)' : 'rgba(249,249,228,.80)',
      0.021,
      0.45
    );
    const cap = screen([x, 0.68, z]);
    if (!cap) return;
    const px = clamp((0.54 * focal) / cap[2], 7.5, 26);
    // A high-mounted enamel number stays readable even from a low defensive angle.
    const height = mode === 'eyes' ? 0.39 : 0.67,
      label = screen([x, height, z]);
    if (!label) return;
    if (mode === 'eyes') {
      const front = [
        x + Math.sin(Math.atan2(cam.eye[0] - x, cam.eye[2] - z)) * 0.34,
        0.47,
        z + Math.cos(Math.atan2(cam.eye[0] - x, cam.eye[2] - z)) * 0.34,
      ];
      const s = screen(front);
      if (s) {
        label[0] = s[0];
        label[1] = s[1];
      }
    }
    ctx.fillStyle = attacking ? '#402a27' : '#253540';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `800 ${px}px system-ui, sans-serif`;
    ctx.fillText(String(piece.number), label[0], label[1] + 0.5);
    if (selectable && cap[0] > 0 && cap[1] > 0 && cap[0] < w && cap[1] < h)
      hits.push({
        number: piece.number,
        x: cap[0],
        y: cap[1],
        r: Math.max(16, (0.56 * focal) / cap[2]),
      });
  }
  for (const p of pieces)
    items.push({ depth: depth([p.pos[0], 0.35, p.pos[1]]), draw: () => pawn(p) });
  function basket() {
    cuboid(-0.46, -0.7, 0.46, -0.01, 0.01, 0.29, [
      '#202c32',
      '#2b3942',
      '#38434a',
      '#3d4750',
      '#54606a',
    ]);
    cuboid(-0.19, -0.58, 0.19, -0.22, 0.29, 2.44, [
      '#273744',
      '#35454e',
      '#44515a',
      '#56626a',
      '#68737b',
    ]);
    for (const x of [-0.12, 0.12]) {
      line(
        [
          [x, 2.12, -0.39],
          [x, 3.34, 0.96],
        ],
        '#84939b',
        0.12,
        0.65
      );
      line(
        [
          [x, 3.0, -0.39],
          [x, 3.35, 0.96],
        ],
        '#afb9ba',
        0.07,
        0.55
      );
      line(
        [
          [x, 2.01, -0.39],
          [x, 3.0, -0.39],
        ],
        '#657780',
        0.1,
        0.6
      );
    }
    const frame = [
      [-0.93, 2.88, 1.05],
      [0.93, 2.88, 1.05],
      [0.93, 3.96, 1.05],
      [-0.93, 3.96, 1.05],
    ];
    poly(frame, 'rgba(161,209,218,.21)');
    line([...frame, frame[0]], '#bdcdca', 0.056);
    line(
      [
        [-0.31, 3.04, 1.06],
        [-0.31, 3.51, 1.06],
        [0.31, 3.51, 1.06],
        [0.31, 3.04, 1.06],
        [-0.31, 3.04, 1.06],
      ],
      '#ede7d5',
      0.045
    );
    line(
      [
        [0, 3.04, 1.07],
        [0, 3.04, 1.37],
      ],
      '#e77237',
      0.078
    );
    const stretch =
      time >= swishTime && time < swishTime + 0.42
        ? 0.09 * Math.sin(((time - swishTime) / 0.42) * Math.PI)
        : 0;
    for (let i = 0; i < 12; i++) {
      const point = (theta, level) => {
        const r = [0.234, 0.204, 0.153, 0.137][level],
          y = [3.04, 2.92, 2.78, 2.66 - stretch][level];
        return [Math.cos(theta) * r, y, 1.575 + Math.sin(theta) * r + (stretch * level) / 7];
      };
      const a = (TAU * i) / 12;
      for (const s of [-1, 1])
        line(
          [
            point(a, 0),
            point(a + (s * Math.PI) / 12, 1),
            point(a + (s * Math.PI) / 6, 2),
            point(a + (s * Math.PI) / 4, 3),
          ],
          'rgba(231,234,217,.82)',
          0.015,
          0.43
        );
    }
    line(ring(0, 3.05, 1.575, 0.234, 0, TAU, 32), '#ff9953', 0.056, 0.88);
  }
  items.push({ depth: depth([0, 2.0, 0.95]), draw: basket });
  if (time > passStart && time < swishTime) {
    const start = time < catchTime ? passStart : time > shotStart ? shotStart : time;
    if (time > start) {
      const from = Math.max(start, time - 0.34);
      for (let i = 0; i < 9; i++) {
        const a = mix(from, time, i / 9),
          b = mix(from, time, (i + 1) / 9),
          p = ballAt(a, branch),
          q = ballAt(b, branch);
        items.push({
          depth: depth(p) + 0.025,
          draw: () => line([p, q], `rgba(255,217,133,${0.13 + (0.56 * i) / 9})`, 0.037, 0.65),
        });
      }
    }
  }
  function basketball() {
    const pt = screen([bx, by, bz]);
    if (!pt) return;
    const [x, y, depth] = pt,
      r = clamp((0.144 * focal) / depth, 2.45, 39);
    ctx.save();
    ctx.translate(x, y);
    const glow = ctx.createRadialGradient(
      -r * 0.36,
      -r * 0.42,
      r * 0.06,
      r * 0.25,
      r * 0.24,
      r * 1.25
    );
    glow.addColorStop(0, '#ffd888');
    glow.addColorStop(0.34, '#ffa449');
    glow.addColorStop(0.78, '#d46526');
    glow.addColorStop(1, '#743921');
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.fillStyle = glow;
    ctx.fill();
    ctx.clip();
    ctx.rotate(-0.54 + time * 2.9);
    ctx.strokeStyle = '#633d2d';
    ctx.lineWidth = Math.max(0.55, r * 0.085);
    ctx.beginPath();
    ctx.moveTo(-r, 0);
    ctx.quadraticCurveTo(0, -0.22 * r, r, 0);
    ctx.moveTo(0, -r);
    ctx.quadraticCurveTo(r * 0.23, 0, 0, r);
    ctx.moveTo(-0.77 * r, -r);
    ctx.bezierCurveTo(0.25 * r, -0.38 * r, 0.24 * r, 0.3 * r, -0.74 * r, r);
    ctx.stroke();
    ctx.restore();
  }
  items.push({ depth: depth([bx, by, bz]), draw: basketball });
  items.sort((a, b) => b.depth - a.depth);
  for (const item of items) item.draw();
  return hits;
}
