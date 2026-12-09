export const COURT_SPOTS = {
  home: [-8.15, -8.86, 0.82],
  desk: [0, -8.49, 0.92],
  away: [8.15, -8.86, 0.82],
};
export const BOARD_FACE = [
  [-2.34, -14.05, 4.03],
  [2.34, -14.05, 4.03],
  [2.34, -14.05, 5.45],
  [-2.34, -14.05, 5.45],
];
export const BASE_PITCH = 33;
export const MIN_PITCH = 19,
  MAX_PITCH = 69;
export const wrapAngle = (degrees) => ((degrees % 360) + 360) % 360;
export const shortestTurn = (from, to) => wrapAngle(to - from + 180) - 180;
const radians = Math.PI / 180;
const FRAME = [0, 0, 1000, 555];
// The far lighting gantry and the deck's lower corners set the framing for a full turn.
const silhouette = [
  [-17.4, -15.9, -1.35],
  [19.6, -15.9, -1.35],
  [19.6, 9.9, -1.35],
  [-17.4, 9.9, -1.35],
  [-16.6, -15.0, 7],
  [18.7, -15.0, 7],
  [18.8, 8.4, 4.5],
  [-16, 9.2, 0.75],
];

export function createHallCamera(yaw = 0, pitch = BASE_PITCH) {
  const a = (20 + wrapAngle(yaw)) * radians;
  const b = Math.max(MIN_PITCH, Math.min(MAX_PITCH, pitch)) * radians;
  const cs = Math.cos(a),
    sn = Math.sin(a),
    up = Math.sin(b),
    rise = Math.cos(b);
  const right = [cs, sn, 0],
    down = [-up * sn, up * cs, -rise],
    near = [-rise * sn, rise * cs, up];
  const dot = (axis, x, z, h) => axis[0] * x + axis[1] * z + axis[2] * h;
  const xs = silhouette.map((p) => dot(right, ...p)),
    ys = silhouette.map((p) => dot(down, ...p));
  const l = Math.min(...xs),
    r = Math.max(...xs),
    t = Math.min(...ys),
    bot = Math.max(...ys);
  const scale = Math.min((FRAME[2] - 48) / (r - l), (FRAME[3] - 42) / (bot - t));
  const tx = FRAME[2] / 2 - (scale * (r + l)) / 2;
  const ty = FRAME[3] / 2 - (scale * (bot + t)) / 2;
  const project = (x, z, h = 0) => [
    tx + scale * dot(right, x, z, h),
    ty + scale * dot(down, x, z, h),
  ];
  const depth = (x, z, h = 0) => dot(near, x, z, h);
  function matrix([x, y, w, h]) {
    const m = new Float32Array(16);
    for (let i = 0; i < 3; i++) {
      m[4 * i] = (2 * scale * right[i]) / w;
      m[4 * i + 1] = (-2 * scale * down[i]) / h;
      m[4 * i + 2] = -near[i] / 48;
    }
    m[12] = (2 * (tx - x)) / w - 1;
    m[13] = 1 - (2 * (ty - y)) / h;
    m[15] = 1;
    return m;
  }
  return { project, depth, matrix, near };
}

export function frameCourt(camera, attack, compact) {
  if (!attack) return FRAME;
  const ratio = compact ? 1.31 : FRAME[2] / FRAME[3];
  const points = [camera.project(12.425, 0, 3.45)];
  for (const x of [2, 14]) for (const z of [-7.25, 7.25]) points.push(camera.project(x, z, 0.55));
  const xs = points.map((p) => p[0]),
    ys = points.map((p) => p[1]);
  const xmin = Math.min(...xs),
    xmax = Math.max(...xs),
    ymin = Math.min(...ys),
    ymax = Math.max(...ys);
  const w = Math.max(xmax - xmin + 52, (ymax - ymin + 46) * ratio),
    h = w / ratio;
  return [(xmin + xmax - w) / 2, (ymin + ymax - h) / 2, w, h];
}
