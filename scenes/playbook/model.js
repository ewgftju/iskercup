// Court coordinates are metres. The baseline is z=0 and the floor is y=0.
export const duration = 8;
export const decisionTime = 3.72;
export const passStart = 4.28;
export const catchTime = 5.07;
export const shotStart = 6.12;
export const swishTime = 7.28;
export const hoop = [0, 3.05, 1.575];

export const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
export const mix = (a, b, t) => a + (b - a) * t;
const ease = (n) => n * n * (3 - 2 * n);

// Fixed screen, guard off the right shoulder, then the roller or the weak help's corner.
const attack = [
  [
    [0, -0.28, 9.65],
    [0.85, -0.3, 9.3],
    [2, 0.1, 8.9],
    [2.88, 1.9, 8.3],
    [3.72, 3.12, 6.95],
    [4.72, 3.42, 6.4],
    [6.1, 3.9, 6.65],
    [8, 3.8, 6.6],
  ],
  [
    [0, 6.79, 2.1],
    [2.1, 6.8, 2.12],
    [3.75, 6.86, 1.92],
    [5.04, 6.91, 2.15],
    [6.12, 6.96, 2.2],
    [8, 6.86, 2.28],
  ],
  [
    [0, -6.79, 2.22],
    [2, -6.76, 2.23],
    [4, -6.72, 2.9],
    [6.1, -6.74, 3.32],
    [8, -6.72, 3.21],
  ],
  [
    [0, -4.67, 6.82],
    [2, -4.85, 6.92],
    [4.14, -4.82, 7.64],
    [6, -4.49, 7.78],
    [8, -4.3, 7.59],
  ],
  [
    [0, 1.43, 5.23],
    [0.65, 1.53, 5.61],
    [1.83, 0.95, 8.12],
    [2.68, 0.95, 8.12],
    [3.72, 0.39, 6.27],
    [5.07, 0.45, 4.03],
    [6.12, 0.48, 2.47],
    [7.28, 0.51, 2.06],
    [8, 0.62, 2.09],
  ],
];
const defense = [
  [
    [0, -0.26, 8.35],
    [1.8, -0.12, 8.11],
    [2.68, 0.38, 8.12],
    [3.72, 1.53, 8.31],
    [4.95, 2.52, 7.32],
    [6.12, 3.01, 6.83],
    [8, 2.9, 6.52],
  ],
  [
    [0, 4.95, 2.41],
    [1.9, 4.88, 2.59],
    [3.3, 4.75, 2.81],
  ],
  [
    [0, -4.89, 2.35],
    [2, -4.84, 2.68],
    [3.75, -4.81, 2.78],
    [5.08, -4.2, 2.99],
    [8, -4.29, 2.81],
  ],
  [
    [0, -3.63, 5.93],
    [2, -3.5, 6.31],
    [3.75, -3.1, 6.48],
    [5, -2.91, 5.76],
    [8, -2.76, 5.53],
  ],
  [
    [0, 1.17, 4.16],
    [1.7, 0.92, 6.78],
    [2.65, 1.75, 6.7],
    [3.72, 2.4, 6.2],
    [5.08, 2.19, 5.13],
    [6.12, 1.34, 3.54],
    [8, 1.24, 2.55],
  ],
];
const help = {
  roll: [
    [3.72, 5.23, 2.65],
    [5.1, 5.37, 2.53],
    [6.12, 4.48, 2.48],
    [8, 3.68, 2.34],
  ],
  corner: [
    [3.72, 3.1, 3.0],
    [4.32, 2.22, 3.2],
    [5.07, 2.54, 3.04],
    [6.12, 4.47, 2.62],
    [7.3, 5.27, 2.48],
    [8, 5.22, 2.56],
  ],
};
const helpPaths = { roll: [...defense[1], ...help.roll], corner: [...defense[1], ...help.corner] };
function position(path, time) {
  let i = 1;
  while (i < path.length && time > path[i][0]) i++;
  if (i >= path.length) return path.at(-1).slice(1);
  const [t0, x0, z0] = path[i - 1],
    [t1, x1, z1] = path[i];
  const t = ease(clamp((time - t0) / (t1 - t0), 0, 1));
  return [mix(x0, x1, t), mix(z0, z1, t)];
}
export function offenseAt(number, time) {
  return position(attack[number - 1], time);
}
export function piecesAt(time, branch) {
  const pieces = [];
  for (let i = 0; i < attack.length; i++) {
    pieces.push({ number: i + 1, offense: true, pos: position(attack[i], time) });
    pieces.push({
      number: i + 1,
      offense: false,
      pos: position(i === 1 ? helpPaths[branch] : defense[i], time),
    });
  }
  return pieces;
}
function hand(number, time, height, offset = 0.34) {
  const [x, z] = offenseAt(number, time);
  return [x + offset, height, z - 0.12];
}
function flight(start, end, t, lift) {
  return [
    mix(start[0], end[0], t),
    mix(start[1], end[1], t) + 4 * lift * t * (1 - t),
    mix(start[2], end[2], t),
  ];
}
export function ballAt(time, branch) {
  const receiver = branch === 'roll' ? 5 : 2;
  if (time <= passStart) {
    const bounce = Math.abs(Math.cos(time * 6.7));
    const h = mix(0.16 + 0.72 * bounce, 0.98, clamp((time - 3.88) / 0.4, 0, 1));
    return hand(1, time, h);
  }
  if (time <= catchTime)
    return flight(
      hand(1, passStart, 0.98),
      hand(receiver, catchTime, 0.9, -0.23),
      (time - passStart) / (catchTime - passStart),
      branch === 'roll' ? 0.52 : 0.76
    );
  if (time <= shotStart) {
    const f = ease(clamp((time - catchTime) / (shotStart - catchTime), 0, 1));
    return hand(receiver, time, mix(0.9, 1.75, f), mix(-0.23, -0.12, f));
  }
  if (time <= swishTime)
    return flight(
      hand(receiver, shotStart, 1.75, -0.12),
      hoop,
      (time - shotStart) / (swishTime - shotStart),
      branch === 'roll' ? 1.15 : 1.85
    );
  const f = time - swishTime;
  if (f < 0.54) return [0, mix(3.05, 0.13, (f / 0.54) ** 1.35), 1.575 + f * 0.19];
  return [0, 0.13 + 0.88 * Math.sin((f - 0.54) * 3.25), 1.68 + (f - 0.54) * 0.32];
}
export const phaseStarts = [0, 1.3, 2.64, passStart, shotStart, swishTime];
export function phaseAt(t) {
  let phase = 0;
  while (phase + 1 < phaseStarts.length && t >= phaseStarts[phase + 1]) phase++;
  return phase;
}
