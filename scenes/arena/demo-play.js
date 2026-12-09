// Authored in court metres. Each row is PG, SG, SF, PF, C, followed by their five defenders.
// The opposing possession reflects x, keeping players in their running lanes after a change of ends.
const POSSESSION = 20.4;
export const PLAY_DURATION = POSSESSION * 2;
const TAU = Math.PI * 2;
const RIM = 12.425;
const BALL_FLOOR = 0.162;

const openingAttack = [[-9,-1.7],[-6.1,-5.25],[-3.7,5.45],[-4.2,1.65],[-13.65,0.2]];
const openingGuard = [[-5.4,-1.1],[-2.5,-4.5],[-0.2,4.7],[-3.65,3.15],[-6.6,1.05]];
const breakOut = [
  [2.2,[[-7.25,-1.9],[-1.95,-5.45],[0.35,5.6],[-1.45,2.32],[-8.8,0.32]],
       [[-3.35,-1.27],[0.74,-4.3],[3.57,4.12],[-0.2,3.29],[-3.75,0.79]]],
  [5.05,[[0.15,-1.32],[4,-5.68],[7.2,5.57],[5.18,2.84],[-1.24,0.39]],
        [[2.45,-1.15],[5.58,-4.70],[8.4,4.29],[6.67,2.35],[2.9,0.61]]],
];

// A return pass sets up a high ball screen. The weak-side forward lifts to clear the roll.
const roll = [
  [0,[...openingAttack.slice(0,4),[-11.1,0.92]],openingGuard],
  ...breakOut,
  [7.23,[[3.30,-0.50],[7.22,-5.55],[10.87,5.77],[8.62,3.04],[2.22,-2.03]],
        [[4.80,-0.62],[8.48,-4.55],[11.38,4.31],[9.59,2.35],[6.93,1.12]]],
  [9.58,[[4.33,1.52],[6.93,-4.82],[11.63,5.92],[9.65,3.65],[6.00,-0.34]],
        [[5.5,1.28],[8.35,-4.02],[11.98,4.42],[10.23,2.41],[7.31,-0.17]]],
  [11.30,[[6.55,2.63],[5.08,-5.57],[11.81,5.87],[8.80,4.48],[6.53,0.05]],
         [[6.19,1.23],[6.82,-4.35],[12.08,4.4],[9.32,3.41],[7.95,1.13]]],
  [13.30,[[8.57,2.53],[4.86,-5.62],[11.67,5.61],[7.4,4.96],[8.75,-0.82]],
         [[7.6,1.94],[6.95,-4.22],[11.97,4.04],[8.44,3.70],[9.98,1.45]]],
  [14.75,[[9.52,2.77],[5.88,-5.72],[11.03,5.35],[6.63,4.8],[10.40,-1.04]],
         [[8.38,2.39],[7.79,-4.5],[11.80,4.04],[7.62,3.59],[11.45,0.78]]],
  [15.89,[[10.01,2.77],[6.58,-5.64],[10.49,5.47],[5.92,4.45],[11.16,-0.78]],
         [[9.08,2.03],[8.15,-4.52],[11.39,4.35],[7.18,3.30],[12.01,0.61]]],
  [17.50,[[9.20,2.06],[6.2,-5.00],[8.02,5.60],[5.65,3.97],[11.95,-0.98]],
         [[9.39,0.79],[8.31,-4.05],[9.31,4.78],[7.47,2.43],[12.92,0.35]]],
  [18.82,[[7.85,0.07],[4.98,-4.62],[5.2,5.12],[5.35,3.28],[10.75,-0.26]],
         [[9.33,-0.62],[7.53,-4.72],[7.06,4.94],[6.35,1.81],[13.58,0.22]]],
];

// The other five run a different set. An elbow touch draws the low defender in and the
// skip pass finds the shooting guard outside the corner three. The rim sends it long.
const corner = [
  [0,openingAttack,openingGuard],
  ...breakOut,
  [7.23,[[3.27,0.38],[8.45,-5.7],[8.29,5.52],[6.05,2.62],[1.95,-2.68]],
        [[5.08,0.23],[9.12,-4.40],[9.48,4.44],[7.38,2.29],[6.62,-1.15]]],
  [9.58,[[4.98,-0.35],[10.69,-6.12],[8.34,4.48],[7.78,2.27],[6.71,-2.01]],
        [[6.22,-0.32],[10.68,-4.57],[9.49,3.72],[8.96,1.71],[8.16,-1.88]]],
  [11.30,[[5.10,-1.04],[10.94,-6.48],[8.56,5.10],[8.67,1.76],[8.21,-2.52]],
         [[6.48,-0.56],[10.50,-4.62],[9.47,4.05],[9.97,1.40],[9.41,-2.03]]],
  [13.30,[[4.73,-0.53],[10.47,-6.70],[10.28,5.63],[10.05,1.55],[9.74,-2.60]],
         [[6.21,-0.11],[10.93,-3.63],[10.74,4.29],[11.00,1.13],[10.74,-1.94]]],
  [14.75,[[4.57,-0.8],[10.12,-6.68],[10.87,5.42],[10.74,1.84],[10.62,-2.81]],
         [[6.31,-0.54],[10.66,-4.74],[11.23,4.00],[11.85,1.39],[11.42,-1.57]]],
  [15.89,[[4.57,-1.31],[10.04,-6.76],[10.67,5.08],[10.61,2.20],[11.41,-2.70]],
         [[6.37,-0.63],[10.43,-5.46],[11.09,3.84],[11.72,1.98],[11.91,-1.45]]],
  [17.50,[[5.28,-1.71],[9.84,-6.56],[8.70,4.94],[9.85,2.73],[11.69,-2.02]],
         [[7.10,-0.62],[10.87,-4.89],[9.76,3.92],[11.04,2.48],[11.98,0.27]]],
  [18.82,[[5.95,-1.67],[7.72,-5.93],[5.49,4.86],[7.38,3.58],[9.86,-1.03]],
         [[8.37,-1.14],[8.99,-4.97],[7.06,4.99],[8.39,2.61],[11.61,1.04]]],
];

const globalIndex = (role, half) => half ? (role + 5) % 10 : role;
const wrap = (t) => (t % PLAY_DURATION + PLAY_DURATION) % PLAY_DURATION;
const clamp = (n, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, n));
const mix = (a, b, u) => a + (b - a) * u;
const ease = (u) => u * u * (3 - 2 * u);
const angleDelta = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

const marks = [];
for (const [half, play] of [roll, corner].entries()) {
  for (const [time, offense, defense] of play) {
    const positions = [];
    [...offense,...defense].forEach(([x,z], role) => {
      positions[globalIndex(role, half)] = [half ? -x : x, z];
    });
    marks.push({ t: half * POSSESSION + time, positions });
  }
}
// Shape-preserving Hermite tangents. Athletes decelerate into cuts instead of rounding
// behind their assigned spot. The final span is joined to the first in both derivatives.
function tangent(previous, current, next, before, after) {
  const a = (current - previous) / before;
  const b = (next - current) / after;
  if (a * b <= 0) return 0;
  const w1 = 2 * after + before, w2 = after + 2 * before;
  return (w1 + w2) / (w1 / a + w2 / b);
}
for (const [i, mark] of marks.entries()) {
  const prev = marks[(i + marks.length - 1) % marks.length];
  const next = marks[(i + 1) % marks.length];
  const before = wrap(mark.t - prev.t), after = wrap(next.t - mark.t);
  mark.tangents = mark.positions.map((point, id) => point.map((v, axis) =>
    tangent(prev.positions[id][axis], v, next.positions[id][axis], before, after)));
}
function trackAt(time) {
  let k = 0;
  while (k + 1 < marks.length && marks[k + 1].t <= time) k++;
  const a = marks[k], b = marks[(k + 1) % marks.length];
  const dt = wrap(b.t - a.t);
  const u = (time - a.t) / dt, u2 = u * u, u3 = u2 * u;
  const h = [2*u3 - 3*u2 + 1, (u3 - 2*u2 + u)*dt, -2*u3 + 3*u2, (u3 - u2)*dt];
  const v = [(6*u2 - 6*u)/dt, 3*u2 - 4*u + 1, (-6*u2 + 6*u)/dt, 3*u2 - 2*u];
  return Array.from({length: 10}, (_, id) => {
    const p = a.positions[id], q = b.positions[id], r = a.tangents[id], s = b.tangents[id];
    const f = (m, axis) => m[0]*p[axis] + m[1]*r[axis] + m[2]*q[axis] + m[3]*s[axis];
    const vx = f(v,0), vz = f(v,1);
    return { x: f(h,0), z: f(h,1), vx, vz, speed: Math.hypot(vx,vz) };
  });
}

const grip = {
  chest: [0.37,0.035,1.36], side: [0.28,0.36,1.18],
  high: [0.32,0.03,1.97], release: [0.43,0.105,2.14],
};
const plays = [];
function script(half) {
  let start = half * POSSESSION;
  const push = (until, type, from, to, options = {}) => {
    const end = half * POSSESSION + until;
    plays.push({ start, end, type, from: globalIndex(from,half), to: globalIndex(to,half), half, ...options });
    start = end;
  };
  const touch = (end, role, beginGrip, endGrip) =>
    push(end, 'touch', role, role, { beginGrip, endGrip });
  const dribble = (end, role, beats) => push(end, 'dribble', role, role, { beats });
  const pass = (end, from, to, style = 'chest') => push(end, 'pass', from, to, { style });
  const wing = half ? 2 : 1, creator = half ? 3 : 0, scorer = half ? 1 : 4;
  touch(0.50, 4, 'chest', 'chest');
  pass(1.20, 4, 0);
  touch(1.51, 0, 'chest', 'side');
  dribble(6.89, 0, 8);
  touch(7.13, 0, 'side', 'chest');
  pass(7.84, 0, wing);
  touch(8.10, wing, 'chest', 'side');
  dribble(9.57, wing, 2);
  touch(9.86, wing, 'side', 'chest');
  pass(10.48, wing, creator);
  touch(10.83, creator, 'chest', 'side');
  dribble(13.02, creator, 3);
  touch(13.32, creator, 'side', 'chest');
  pass(14.11, creator, scorer, half ? 'skip' : 'bounce');
  touch(14.39, scorer, 'chest', 'side');
  dribble(15.24, scorer, 1);
  touch(15.84, scorer, 'side', 'release');
  if (half) {
    push(17.12, 'shot', scorer, 9, { made: false });
    push(17.84, 'carom', scorer, 9);
    touch(18.43, 9, 'high', 'chest');
  } else {
    push(16.69, 'shot', scorer, 9, { made: true });
    push(17.22, 'net', scorer, 9);
    push(17.78, 'pickup', scorer, 9);
    touch(18.43, 9, 'chest', 'chest');
  }
  touch(POSSESSION, 9, 'chest', 'chest');
}
script(0);
script(1);

function cueAt(t) {
  return plays.find((cue) => t < cue.end) || plays[plays.length - 1];
}
function rimTarget(cue) {
  return { x: (cue.half ? -1 : 1) * (RIM - (cue.made ? 0 : 0.16)),
    z: cue.made ? 0 : -0.16, h: cue.made ? 3.05 : 3.14 };
}
function aiming(t, players) {
  const cue = cueAt(t), half = cue.half, sign = half ? -1 : 1;
  const local = t - half * POSSESSION;
  const from = players[cue.from], to = players[cue.to];
  const choice = (p, q, u) => ({ x: mix(p.x,q.x,u), z: mix(p.z,q.z,u) });
  const progress = clamp((t - cue.start) / (cue.end - cue.start));
  const ring = {x: sign * RIM, z: 0};
  let focus = from;
  if (cue.type === 'pass') focus = choice(from, to, progress);
  if (cue.type === 'shot') focus = choice(from, ring, progress);
  if (['net','pickup','carom'].includes(cue.type)) focus = choice(ring, to, progress);
  return players.map((p, i) => {
    const attacking = (i < 5) === !half;
    const mark = players[(i + 5) % 10];
    let target = attacking ? focus : choice(mark, focus, 0.27);
    if (i === cue.from && cue.type === 'pass') target = to;
    else if (i === cue.to && cue.type === 'pass') target = from;
    else if (i === cue.from) target = local > 17.75
      ? players[globalIndex(5,half)] : ring;
    let aim = Math.atan2(target.z-p.z, target.x-p.x);
    const travel = Math.atan2(p.vz,p.vx);
    const inTransition = local < 5.5 || local > 17.15;
    let running = inTransition || attacking ? clamp((p.speed - 0.48) / 1.55)
                                          : clamp((p.speed - 1.85) / 2.05);
    if (i === cue.from || i === cue.to) {
      if (cue.type === 'pass' || cue.type === 'shot' || cue.type === 'carom') running *= 0.12;
      if (cue.endGrip === 'release') running *= 1-progress;
      if (local > 17.75) running *= 0.28;
    }
    aim += angleDelta(aim,travel)*running;
    return aim;
  });
}

// Integrate gait by distance, with one continuous phase through both turnarounds. A short
// heading filter lets a receiver rotate their chest towards a pass before the ball arrives.
const BAKE_SAMPLES = 612;
const sampleInterval = PLAY_DURATION / BAKE_SAMPLES;
const headings = [], strides = [], rawHeadings = [];
for (let k = 0; k < BAKE_SAMPLES; k++) {
  const t = k * sampleInterval, people = trackAt(t);
  rawHeadings.push(aiming(t, people));
  const prior = k ? strides[k-1] : Array(10).fill(0);
  strides.push(people.map((p,i) =>
    prior[i] + sampleInterval * p.speed * TAU / (1.48 + Math.min(0.87, p.speed * .20))));
}
const lastStride = strides[BAKE_SAMPLES-1];
const gaitCycles = lastStride.map((n) => Math.round(n/TAU)*TAU);
for (let k = 0; k < BAKE_SAMPLES; k++) {
  headings.push(rawHeadings[k].map((_, i) => {
    let delta = 0, previous = rawHeadings[(k-5+BAKE_SAMPLES)%BAKE_SAMPLES][i], sum = 0;
    const base = previous;
    for (let j = -4; j <= 4; j++) {
      const angle = rawHeadings[(k+j+BAKE_SAMPLES)%BAKE_SAMPLES][i];
      delta += angleDelta(previous,angle);
      sum += (5-Math.abs(j))*delta;
      previous = angle;
    }
    return base + sum / 25;
  }));
}
function cyclePose(t) {
  const wrapped = wrap(t), kFloat = wrapped/sampleInterval;
  const k = Math.min(BAKE_SAMPLES-1, Math.floor(kFloat)), next = (k+1)%BAKE_SAMPLES;
  const u = kFloat-k, people = trackAt(wrapped);
  return people.map((p,i) => {
    const s0 = k ? strides[k-1][i] : 0, s1 = strides[k][i];
    return { ...p, heading: headings[k][i] + angleDelta(headings[k][i],headings[next][i])*u,
      stride: (mix(s0,s1,u)/lastStride[i]*gaitCycles[i] + i*1.83) % TAU, index: i };
  });
}
function jumpAt(t, i) {
  const half = t < POSSESSION ? 0 : 1;
  const local = t-half*POSSESSION;
  const hop = (start,duration,height) => {
    const u = clamp((local-start)/duration);
    return height*4*u*(1-u);
  };
  if (i === globalIndex(half ? 1 : 4,half)) return hop(15.46,0.86,half ? 0.45 : 0.39);
  if (i === globalIndex(half ? 6 : 9,half)) {
    return hop(15.65, 0.72, half ? 0.30 : 0.24);
  }
  if (half && i === globalIndex(9,half)) return hop(17.53,0.68,0.34);
  return 0;
}
function hand(people,i,type,t) {
  const p = people[i], [front,right,h] = grip[type];
  const c = Math.cos(p.heading), s = Math.sin(p.heading);
  return {x:p.x + front*c + right*s, z:p.z + front*s - right*c, h:h + jumpAt(wrap(t),i)};
}
const endpoint = (i,type,t) => hand(cyclePose(t), i, type, t);
const floorHit = { x: RIM + 0.48, z: 0.23, h: BALL_FLOOR };
const spinRates = { shot: 2.25, pass: 0.85, carom: 1.35, net: 1.65, pickup: 0.9 };
let spinTurns = 0;
for (const cue of plays) {
  if (cue.type === 'pass') {
    cue.a = endpoint(cue.from,'chest',cue.start);
    cue.b = endpoint(cue.to,'chest',cue.end);
  }
  if (cue.type === 'shot') {
    cue.a = endpoint(cue.from,'release',cue.start);
    cue.b = rimTarget(cue);
  }
  if (cue.type === 'net') {
    cue.a = rimTarget({ half: 0, made: true });
    cue.b = floorHit;
  }
  if (cue.type === 'pickup') {
    cue.a = floorHit;
    cue.b = endpoint(cue.to, 'chest', cue.end);
  }
  if (cue.type === 'carom') {
    cue.a = rimTarget({ half: 1, made: false });
    cue.b = endpoint(cue.to, 'high', cue.end);
  }
  // Release gives the ball backspin. It settles when secured in two hands.
  cue.spinStart = spinTurns;
  cue.turns = cue.type === 'dribble' ? cue.beats * 0.48 : (spinRates[cue.type] || 0) * (cue.end - cue.start);
  spinTurns += cue.turns;
}
const spinScale = TAU * Math.round(spinTurns) / spinTurns;
const interpolate = (a,b,u) => ({x:mix(a.x,b.x,u),z:mix(a.z,b.z,u),h:mix(a.h,b.h,u)});
function ballAt(cue,people,t) {
  const dt = cue.end-cue.start, u = clamp((t-cue.start)/dt);
  if (cue.type === 'touch') {
    const a = hand(people,cue.from,cue.beginGrip,t), b = hand(people,cue.from,cue.endGrip,t);
    return interpolate(a,b,ease(u));
  }
  if (cue.type === 'dribble') {
    const ball = hand(people,cue.from,'side',t);
    const beat = (u*cue.beats + 0.5) % 1;
    const lift = 1-(2*beat-1)**2;
    ball.h = mix(BALL_FLOOR,ball.h,lift);
    const p = people[cue.from], lead = (1-lift) * Math.min(0.19,p.speed*.055);
    ball.x += lead * Math.cos(p.heading);
    ball.z += lead * Math.sin(p.heading);
    return ball;
  }
  const ball = interpolate(cue.a, cue.b, u);
  if (cue.type === 'pass' && cue.style === 'bounce') {
    // The bounce is slightly beyond the midpoint so it comes up at the receiver's waist.
    const before = u < 0.58, v = before ? u/0.58 : (u-0.58)/0.42;
    const a = before ? cue.a.h : BALL_FLOOR, b = before ? BALL_FLOOR : cue.b.h;
    ball.h = mix(a,b,v) + 0.25*v*(1-v);
  } else {
    const arc = cue.type === 'pass' ? (cue.style === 'skip' ? 2.85 : 0.68) : 4.905*dt*dt;
    ball.h += arc*u*(1-u);
  }
  return ball;
}
function motionCue(people,t,cue) {
  const half = cue.half, time = t-half*POSSESSION;
  const u = clamp((t-cue.start)/(cue.end-cue.start));
  for (const p of people) {
    const attacking = (p.index < 5) === !half;
    p.stance = !attacking && time > 5 && time < 17.25 ? 'guard' : 'run';
    p.action = p.stance === 'guard' ? 0.68 : 0;
    p.jump = jumpAt(t,p.index);
  }
  const gesture = (id,stance,action) => {
    people[id].stance = stance;
    people[id].action = clamp(action);
  };
  if (cue.type === 'dribble') {
    const beat = (u*cue.beats+0.5)%1;
    gesture(cue.from,'dribble',1-(2*beat-1)**2);
  } else if (cue.type === 'pass') {
    gesture(cue.from,'pass',1-ease(Math.min(1,u*1.35))*.8);
    gesture(cue.to,'catch',0.22+0.78*ease(u));
  } else if (cue.type === 'touch') {
    if (cue.endGrip === 'release') gesture(cue.from,'shoot',ease(u));
    else if (cue.beginGrip === 'high') gesture(cue.from,'rebound',1-ease(u));
    else if (cue.beginGrip === 'side') gesture(cue.from,'pass',0.18+0.5*ease(u));
    else gesture(cue.from,'catch',cue.endGrip === 'side' ? 1-ease(u)*.67 : .49);
  } else if (cue.type === 'shot') {
    gesture(cue.from,'shoot',1-ease(clamp((t-cue.start)/0.65)));
  } else {
    gesture(cue.to,'rebound',cue.type === 'carom' ? ease(u) : .16+.43*u);
  }
  const contest = globalIndex(half ? 6 : 9,half);
  if (time > 15.40 && time < 16.63) {
    gesture(contest,'rebound',Math.sin(Math.PI*(time-15.4)/1.23));
  }
}

export function samplePlay(seconds) {
  // Start in the first frontcourt possession, with both fives already visible and moving.
  const t = wrap(seconds + 6.25), cue = cueAt(t), players = cyclePose(t);
  motionCue(players,t,cue);
  const ball = ballAt(cue,players,t);
  ball.spin = (cue.spinStart + cue.turns * ((t - cue.start) / (cue.end - cue.start))) * spinScale;
  const local = t - cue.half*POSSESSION;
  let phase = cue.type;
  if (cue.type === 'touch') phase = local > 17.7 ? 'outlet' : cue.endGrip === 'release' ? 'gather' : 'catch';
  return { players, ball, phase };
}
