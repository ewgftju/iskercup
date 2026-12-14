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
export const BASE_PITCH = 40;
export const MIN_PITCH = 19,
  MAX_PITCH = 69;
export const wrapAngle = (degrees) => ((degrees % 360) + 360) % 360;
export const shortestTurn = (from, to) => wrapAngle(to - from + 180) - 180;
const radians = Math.PI / 180;
export const HALL_FRAME = [0, 0, 1000, 590];
// Frame the full architectural section as well as both baskets throughout the orbit.
const silhouette = [
  [-17.1,-15.6,-.91], [20.43,-15.6,-.91], [20.43,10.4,-.91], [-17.1,10.4,-.91],
  [-15.4,-15.2,5.4], [15.4,-15.2,5.4], [-15.4,-14.53,5.4], [15.4,-14.53,5.4],
  [-2.6,-14.42,5.61], [2.6,-13.97,5.61], [-12.94,.34,4.58], [12.94,.34,4.58],
  [19.02,-14,2.65], [19.02,7.94,2.65], [-16.35,9.13,.94], [16.75,9.13,.94],
];

export function createHallCamera(yaw = 0, pitch = BASE_PITCH) {
  const a = (32 + wrapAngle(yaw)) * radians;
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
  const side = near[1] >= 0 ? 11.2 : -17.2, end = near[0] >= 0 ? 20.9 : -18.8;
  const measures = [
    [[-14,side,-1.12], [14,side,-1.12]], [[end,-7.5,-1.12], [end,7.5,-1.12]],
  ];
  const ends = measures.flat();
  const left = Math.min(l, ...ends.map(p => dot(right, ...p)));
  const rightEdge = Math.max(r, ...ends.map(p => dot(right, ...p)));
  const top = Math.min(t, ...ends.map(p => dot(down, ...p)));
  const bottom = Math.max(bot, ...ends.map(p => dot(down, ...p)));
  const scale = Math.min((HALL_FRAME[2] - 40) / (rightEdge - left), (HALL_FRAME[3] - 36) / (bottom - top));
  const tx = HALL_FRAME[2] / 2 - (scale * (rightEdge + left)) / 2;
  const ty = HALL_FRAME[3] / 2 - (scale * (bottom + top)) / 2;
  // On a handset the sheet is taller, so use its full width without clipping a stand at the turn.
  const compactAspect = 1.38;
  const compactWidth = Math.max(scale * (r - l) + 38, (scale * (bot - t) + 34) * compactAspect);
  const compactHeight = compactWidth / compactAspect;
  const compactFrame = [tx + (scale * (r + l) - compactWidth) / 2, ty + (scale * (bot + t) - compactHeight) / 2,
    compactWidth, compactHeight];
  const project = (x, z, h = 0) => [
    tx + scale * dot(right, x, z, h),
    ty + scale * dot(down, x, z, h),
  ];
  function closeFrame(focus, compact) {
    const [cx, cy] = project(...focus);
    const width = compact ? 342 : 372;
    const height = width * (compact ? .68 : HALL_FRAME[3] / HALL_FRAME[2]);
    return [cx - width / 2, cy - height / 2, width, height];
  }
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
  return { project, depth, matrix, near, compactFrame, closeFrame, measures };
}
