import { buildFootwork, heightScale, sat, smooth, mix, turn } from './footwork.js';

// Authored in court metres. Each row is PG, SG, SF, PF, C, followed by their five defenders.
// The opposing possession reflects x, keeping players in their running lanes after a change of ends.
const POSSESSION = 15.4;
export const PLAY_DURATION = POSSESSION * 2;
const TAU = Math.PI * 2;
const RIM = 12.425;
const BALL_FLOOR = 0.162;

const openingAttack = [[-9,-1.7],[-6.1,-5.25],[-3.7,5.45],[-4.2,1.65],[-13.65,0.2]];
const openingGuard = [[-5.4,-1.1],[-2.5,-4.5],[-0.2,4.7],[-3.65,3.15],[-6.6,1.05]];
const breakOut = [
  [1.68,[[-7.25,-1.9],[-1.95,-5.45],[0.35,5.6],[-1.45,2.32],[-8.8,0.32]],
       [[-3.35,-1.27],[0.74,-4.3],[3.57,4.12],[-0.2,3.29],[-3.75,0.79]]],
  [3.55,[[0.15,-1.32],[4,-5.68],[7.2,5.57],[5.18,2.84],[-1.24,0.39]],
        [[2.45,-1.15],[5.58,-4.70],[8.4,4.29],[6.67,2.35],[2.9,0.61]]],
];

// A return pass sets up a high ball screen. The weak-side forward lifts to clear the roll.
const roll = [
  [0,[...openingAttack.slice(0,4),[-11.1,0.92]],openingGuard],
  ...breakOut,
  [5.12,[[3.23,-0.83],[7.45,-5.35],[10.87,5.77],[8.62,3.04],[2.69,2.21]],
        [[4.80,-0.62],[8.48,-4.55],[11.38,4.31],[9.59,2.35],[6.93,1.12]]],
  [6.94,[[3.62,0.51],[6.20,-4.25],[11.63,5.92],[9.65,3.65],[5.93,1.91]],
        [[5.25,0.48],[7.55,-3.48],[11.98,4.42],[10.23,2.41],[7.31,-0.17]]],
  [8.18,[[4.14,3.13],[5.08,-5.57],[11.81,5.87],[8.80,4.48],[5.98,1.85]],
         [[5.03,1.87],[6.82,-4.35],[12.08,4.4],[9.32,3.41],[7.95,1.13]]],
  [9.65,[[8.03,2.61],[4.86,-5.62],[11.67,5.61],[7.4,4.96],[8.09,-0.43]],
         [[6.99,2.09],[6.95,-4.22],[11.97,4.04],[8.44,3.70],[9.98,1.45]]],
  [10.69,[[9.52,2.77],[5.88,-5.72],[11.03,5.35],[6.63,4.8],[9.58,-1.62]],
         [[8.38,2.39],[7.79,-4.5],[11.80,4.04],[7.62,3.59],[11.45,0.78]]],
  [11.69,[[10.01,2.77],[6.58,-5.64],[10.49,5.47],[5.92,4.45],[11.30,-0.85]],
         [[9.08,2.03],[8.15,-4.52],[11.39,4.35],[7.18,3.30],[11.79,0.22]]],
  [12.84,[[9.20,2.06],[6.2,-5.00],[8.02,5.60],[5.65,3.97],[11.95,-0.98]],
         [[9.39,0.79],[8.31,-4.05],[9.31,4.78],[7.47,2.43],[12.81,0.96]]],
  [14.10,[[7.85,0.07],[4.98,-4.62],[5.2,5.12],[5.35,3.28],[10.75,-0.26]],
         [[9.33,-0.62],[7.53,-4.72],[7.06,4.94],[6.35,1.81],[13.58,0.22]]],
];

// The other five run a different set. An elbow touch draws the low defender in and the
// skip pass finds the shooting guard outside the corner three. The rim sends it long.
const corner = [
  [0,openingAttack,openingGuard],
  ...breakOut,
  [5.12,[[3.27,0.38],[8.45,-5.7],[8.29,5.52],[6.80,2.02],[1.95,-2.68]],
        [[5.08,0.23],[9.12,-4.40],[9.48,4.44],[8.09,1.63],[6.62,-1.15]]],
  [6.94,[[4.98,-0.35],[10.69,-6.12],[8.34,4.48],[7.78,2.27],[6.71,-2.01]],
        [[6.22,-0.32],[10.68,-4.57],[9.49,3.72],[8.96,1.71],[8.16,-1.88]]],
  [8.18,[[5.10,-1.04],[11.16,-5.95],[8.56,5.10],[8.67,1.76],[8.21,-2.52]],
         [[6.48,-0.56],[10.50,-4.62],[9.47,4.05],[9.97,1.40],[9.41,-2.03]]],
  [9.65,[[4.73,-0.53],[9.35,-6.03],[10.28,5.63],[10.05,1.55],[9.74,-2.60]],
         [[6.21,-0.11],[10.93,-3.63],[10.74,4.29],[11.00,1.13],[10.74,-1.94]]],
  [10.69,[[4.57,-0.8],[10.77,-6.72],[10.87,5.42],[10.74,1.84],[10.62,-2.81]],
         [[6.31,-0.54],[10.66,-4.74],[11.23,4.00],[11.85,1.39],[11.42,-1.57]]],
  [11.69,[[4.57,-1.31],[10.86,-6.61],[10.67,5.08],[10.61,2.20],[11.41,-2.70]],
         [[6.37,-0.63],[10.82,-5.61],[11.09,3.84],[11.72,1.98],[11.91,-1.45]]],
  [12.84,[[5.28,-1.71],[9.84,-6.56],[8.70,4.94],[9.85,2.73],[11.69,-2.02]],
         [[7.10,-0.62],[10.87,-4.89],[9.76,3.92],[11.04,2.48],[11.40,0.43]]],
  [14.10,[[5.95,-1.67],[7.72,-5.93],[5.49,4.86],[7.38,3.58],[9.86,-1.03]],
         [[8.37,-1.14],[8.99,-4.97],[7.06,4.99],[8.39,2.61],[10.95,1.03]]],
];

const globalIndex = (role, half) => half ? (role + 5) % 10 : role;
const wrap = (t) => (t % PLAY_DURATION + PLAY_DURATION) % PLAY_DURATION;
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
  // One letter per apex. A change of hand is a low, diagonal bounce across the body.
  const dribble = (end, role, hands) => push(end, 'dribble', role, role, { hands, beats: hands.length-1 });
  const pass = (end, from, to, style = 'chest') => push(end, 'pass', from, to, { style });
  const wing = half ? 2 : 1, creator = half ? 3 : 0, scorer = half ? 1 : 4;
  touch(.38, 4, 'chest', 'push');
  pass(.92, 4, 0);
  touch(1.19, 0, 'catch', 'R');
  dribble(4.86, 0, half ? 'RRLLLRR' : 'RRRLLRR');
  touch(5.12, 0, 'R', 'push');
  pass(5.66, 0, wing);
  touch(5.90, wing, 'catch', 'L');
  dribble(6.87, wing, 'LLR');
  touch(7.14, wing, 'R', 'push');
  pass(7.68, wing, creator);
  touch(7.93, creator, 'catch', 'R');
  dribble(9.45, creator, half ? 'RRLL' : 'RLLL');
  touch(9.71, creator, 'L', half ? 'overhead' : 'push');
  pass(10.36, creator, scorer, half ? 'skip' : 'bounce');
  if (half) {
    // Square up, show the ball, then dip into a corner jumper.
    touch(10.74, scorer, 'catch', 'show');
    touch(11.12, scorer, 'show', 'load');
  } else {
    touch(10.56, scorer, 'catch', 'R');
    dribble(11.03, scorer, 'RR');
    touch(11.12, scorer, 'R', 'load');
  }
  touch(11.64, scorer, 'load', half ? 'release' : 'layup');
  if (half) {
    push(12.83, 'shot', scorer, 9, { made: false });
    push(13.47, 'carom', scorer, 9);
    touch(13.97, 9, 'high', 'chest');
  } else {
    push(12.34, 'shot', scorer, 9, { made: true });
    push(12.88, 'net', scorer, 9);
    push(13.40, 'pickup', scorer, 9);
    touch(13.97, 9, 'catch', 'chest');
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
    z: cue.made ? 0 : -0.16, h: cue.made ? 3.05 : 3.19 };
}

// Defenders watch their check and the ball. In transition they run first, then open
// up into a shuffle at different points, depending on how close their opponent is.
function prepare(t) {
  const people=trackAt(t), cue=cueAt(t), half=cue.half;
  const clock=t-half*POSSESSION;
  const from=people[cue.from], to=people[cue.to];
  const u=smooth((t-cue.start)/(cue.end-cue.start));
  const rim={x:half ? -RIM : RIM,z:0};
  const between=(a,b,w) => ({x:mix(a.x,b.x,w),z:mix(a.z,b.z,w)});
  let focus=from;
  if (cue.type==='pass') focus=between(from,to,u);
  if (cue.type==='shot') focus=between(from,rim,u);
  if (cue.type==='net') focus=rim;
  if (cue.type==='carom' || cue.type==='pickup') focus=between(rim,to,u);
  for (const [i,p] of people.entries()) {
    const role=globalIndex(i,half);
    const mark=people[(i+5)%10];
    const near=Math.hypot(p.x-mark.x,p.z-mark.z);
    p.guard=role<5 ? 0 : smooth((clock-2.6-.16*(role%5))/1.4)*
      smooth((12.9-clock+.07*(role%5))/1.15)*(.53+.47*smooth((3.8-near)/2.5));
    let target=role<5 ? focus : between(mark,focus,.23);
    if (i===cue.from) target=cue.type==='pass' ? to : rim;
    if (i===cue.to && cue.type==='pass') target=from;
    if (role===9 && clock>11.8) target=between(rim,people[globalIndex(5,half)],smooth((clock-13.52)/.48));
    if (role===4 && clock<.4) target=people[globalIndex(0,half)];
    const look=Math.atan2(target.z-p.z,target.x-p.x);
    const travel=Math.atan2(p.vz,p.vx);
    let run=smooth((p.speed-.7-1.2*p.guard)/(1.9+.7*p.guard));
    if (cue.type==='pass' && (i===cue.from || i===cue.to)) run*=.15;
    if (i===cue.from && cue.type==='touch') run*=.33;
    if (role===(half ? 1 : 4) && clock>10.3 && clock<12.45) run*=.12;
    if (role===9 && clock>11.8) run*=.15;
    // Blend direction vectors rather than switching turn direction at +/- 180 degrees.
    p.aim=Math.atan2(mix(Math.sin(look),Math.sin(travel),run),
                     mix(Math.cos(look),Math.cos(travel),run));
  }
  return people;
}

const fps=30;
const plantFeet=buildFootwork(
  Array.from({length:Math.round(PLAY_DURATION*fps)},(_,i)=>prepare(i/fps)),1/fps,[
    {id:4,start:11.34,duration:.64,layup:true},
    {id:9,start:11.49,duration:.49},
    {id:6,start:POSSESSION+11.37,duration:.59},
    {id:1,start:POSSESSION+11.52,duration:.48},
    {id:4,start:POSSESSION+13.2,duration:.56}
  ]);
const cyclePose = t => plantFeet(trackAt(t),t);

// Ball centres measured from the player's root. Height follows player size, so the
// same catch sits against a guard's chest and a centre's chest at different heights.
const grip = {
  chest:[.32,0,1.32], push:[.69,0,1.44], catch:[.59,.01,1.39],
  overhead:[.46,0,1.99], high:[.34,0,2.1],
  show:[.42,.06,1.74], load:[.36,.19,1.08],
  release:[.388,.13,2.18], layup:[.49,.19,2.16],
  L:[.34,-.405,1.09], R:[.34,.405,1.09],
};
function hand(p,type) {
  const [front,right,h]=grip[type], scale=heightScale[p.index];
  const c=Math.cos(p.heading), s=Math.sin(p.heading);
  return {x:p.x+scale*(front*c+right*s),z:p.z+scale*(front*s-right*c),
    h:.034+scale*h+p.jump};
}
const endpoint = (i,type,t) => hand(cyclePose(t)[i],type);
const floorHit = {x:RIM+.43,z:.32,h:BALL_FLOOR};
const spinRates = {shot:2.25, pass:1.1, carom:1.55, net:1.65, pickup:1.2};
let spinTurns=0;
for (const cue of plays) {
  const {type,start,end,from,to}=cue;
  if (type==='dribble') {
    cue.apices=Array.from(cue.hands,(side,i)=>endpoint(from,side,mix(start,end,i/cue.beats)));
  } else if (type==='pass') {
    cue.a=endpoint(from,cue.style==='skip' ? 'overhead' : 'push',start);
    cue.b=endpoint(to,'catch',end);
  } else if (type==='shot') {
    cue.a=endpoint(from,cue.made ? 'layup' : 'release',start);
    cue.b=rimTarget(cue);
  } else if (type==='net') {
    cue.a=rimTarget({half:0,made:true});
    cue.b=floorHit;
  } else if (type==='pickup') {
    cue.a=floorHit;
    cue.b=endpoint(to,'catch',end);
  } else if (type==='carom') {
    cue.a=rimTarget({half:1,made:false});
    cue.b=endpoint(to,'high',end);
  }
  cue.spinStart=spinTurns;
  cue.turns=type==='dribble' ? cue.beats*.48 : (spinRates[type] || 0)*(end-start);
  spinTurns+=cue.turns;
}
const spinScale=TAU*Math.round(spinTurns)/spinTurns;
const interpolate=(a,b,u)=>({x:mix(a.x,b.x,u),z:mix(a.z,b.z,u),h:mix(a.h,b.h,u)});
const handSide = label => label==='L' ? -1 : label==='R' ? 1 : 0;
function ballAt(cue,people,t) {
  const dt=cue.end-cue.start, u=sat((t-cue.start)/dt);
  const p=people[cue.from];
  if (cue.type==='touch') {
    const {beginGrip:a,endGrip:b}=cue;
    const q=smooth(u);
    p.hold=1;
    p.hand=mix(handSide(a),handSide(b),q);
    // Receive with soft elbows before pushing out or transferring to the dribbling hand.
    const tuck= a==='catch' || b==='push' || b==='overhead';
    const point=interpolate(hand(p,a),hand(p,b),q);
    return tuck ? interpolate(point,hand(p,'chest'),.66*Math.sin(u*Math.PI)**2) : point;
  }
  if (cue.type==='dribble') {
    const beat=Math.min(cue.beats-1,Math.floor(u*cue.beats)), f=u*cue.beats-beat;
    const a=cue.apices[beat], b=cue.apices[beat+1];
    const start=handSide(cue.hands[beat]), end=handSide(cue.hands[beat+1]);
    const ball=interpolate(a,b,f);
    const depth=(1-Math.abs(2*f-1))**2;
    const cross=start!==end;
    const lead=(cross ? .225 : .045)*Math.sin(f*Math.PI);
    ball.x+=lead*Math.cos(p.heading);
    ball.z+=lead*Math.sin(p.heading);
    ball.h=mix(ball.h,BALL_FLOOR,depth);
    p.hand=mix(start,end,smooth((f-.27)/.46));
    p.hold=1;
    p.bounce=depth;
    p.cross=cross ? Math.sin(f*Math.PI)**2 : 0;
    return ball;
  }
  const ball=interpolate(cue.a,cue.b,u);
  if (cue.style==='bounce') {
    const before=u<.57, v=before ? u/.57 : (u-.57)/.43;
    const a=before ? cue.a.h : BALL_FLOOR, b=before ? BALL_FLOOR : cue.b.h;
    ball.h=mix(a,b,v)+4.905*(dt*(before ? .57 : .43))**2*v*(1-v);
  } else if (cue.type==='net') {
    // Preserve downward speed at the rim, then let the net take the horizontal momentum.
    ball.h=mix(cue.a.h,cue.b.h,u)+.56*u*(1-u);
    ball.x=mix(cue.a.x,cue.b.x,u**1.6);
    ball.z=mix(cue.a.z,cue.b.z,u**1.6);
  } else {
    const arc=cue.style==='skip' ? 3.6 : 4.905*dt*dt;
    ball.h+=arc*u*(1-u);
  }
  return ball;
}

function gestures(people,t,cue,ball) {
  const {half}=cue, clock=t-half*POSSESSION;
  const pulse=(start,peak,hold,end)=>smooth((clock-start)/(peak-start))*smooth((end-clock)/(end-hold));
  const who=role=>people[globalIndex(role,half)];
  for (const p of people) {
    const role=globalIndex(p.index,half);
    p.cross ??= 0;
    p.bounce ??= 0;
    p.rhythm=TAU*(t/PLAY_DURATION*(19+p.index%7)+.32*p.index);
    const dx=ball.x-p.x,dz=ball.z-p.z,dist=Math.hypot(dx,dz);
    p.pressure=p.guard*smooth((3.6-dist)/2.45);
    p.sight=Math.sin(turn(p.heading,Math.atan2(dz,dx)))*smooth((dist-.72)/1.6);
    p.lookUp=smooth((ball.h-1.65)/1.3)*sat(4/(dist+.1));
    p.ready=role<5 ? smooth((2.2-p.speed)/1.7)*pulse(3.4,4.7,11.85,12.8) : 0;
    p.stance=p.guard>.4 ? 'guard' : 'run';
  }
  if (cue.type==='pass') {
    const passer=people[cue.from], catcher=people[cue.to];
    passer.pass=smooth(1-(t-cue.start)/.38);
    passer.overhead=cue.style==='skip';
    catcher.catch=smooth((t-cue.end+.40)/.34);
  }
  if (cue.type==='pickup') people[cue.to].catch=smooth((t-cue.start)/.46);
  if (cue.type==='carom') people[cue.to].rebound=smooth((t-cue.start)/.54);
  if (cue.type==='dribble' || cue.type==='touch') people[cue.from].stance=cue.type;
  const scorer=who(half ? 1 : 4);
  scorer.shoot=pulse(11.12,11.63,11.79,12.31);
  scorer.follow=pulse(11.64,11.75,11.96,12.31);
  scorer.finish=!half;
  who(half ? 6 : 9).contest=pulse(11.23,11.68,11.86,12.27);
  who(half ? 2 : 1).call=pulse(4.02,4.61,4.94,5.48);
  who(half ? 3 : 0).call=pulse(6.01,6.67,7.10,7.57);
  who(half ? 1 : 4).call=pulse(8.82,9.36,9.79,10.29);
  if (!half) who(4).screen=pulse(6.48,6.91,7.84,8.34);
}

// Follow the action rather than each bounce. The camera leads the break and
// holds on the basket through the release. Both ends share a continuous path.
const focusKeys = [];
for (const half of [0,1]) {
  const sign=half ? -1 : 1;
  for (const [t,x,z] of [
    [0,-9.7,-.45],[1.3,-6.95,-1.04],[3.55,1.46,-.48],
    [5.12,5.40,sign*-1.62],[6.35,6.15,sign*-1.9],[8.18,6.93,1.55],
    [9.65,8.47,half ? -.94 : .84],[10.69,9.81,half ? -3.21 : -.35],
    [11.85,10.54,half ? -3.01 : -.4],[13.47,10.96,-.06],
  ]) focusKeys.push({t:t+half*POSSESSION,x:x*sign,z});
}
// Monotone interpolation keeps the focus between the keyframe extrema.
// Project this box once per angle for the cached software backdrop.
const focusRange = key => {
  const values = focusKeys.map(p => p[key]);
  return [Math.min(...values), Math.max(...values)];
};
const eyeHeight = 1.23, cameraRise = .6;
export const focusBounds = focusRange('x').flatMap(x => focusRange('z').flatMap(z =>
  [eyeHeight, eyeHeight + cameraRise].map(h => [x, z, h])));

function focusAt(t) {
  const k=focusKeys.findLastIndex(p=>p.t<=t);
  const a=focusKeys[k], b=focusKeys[(k+1)%focusKeys.length];
  const before=focusKeys[(k+focusKeys.length-1)%focusKeys.length], after=focusKeys[(k+2)%focusKeys.length];
  const dt=wrap(b.t-a.t), u=(t-a.t)/dt;
  const axis=key=>{
    const v0=tangent(before[key],a[key],b[key],wrap(a.t-before.t),dt);
    const v1=tangent(a[key],b[key],after[key],dt,wrap(after.t-b.t));
    return mix(a[key],b[key],smooth(u))+dt*u*(1-u)*((1-u)*v0-u*v1);
  };
  const clock=t%POSSESSION;
  const rise=cameraRise*smooth((clock-11.28)/.86)*smooth((13.23-clock)/.75);
  return [axis('x'),axis('z'),eyeHeight+rise];
}

export function samplePlay(seconds) {
  const t=wrap(seconds+4.47), cue=cueAt(t), players=cyclePose(t);
  const ball=ballAt(cue,players,t);
  gestures(players,t,cue,ball);
  ball.spin=(cue.spinStart+cue.turns*((t-cue.start)/(cue.end-cue.start)))*spinScale;
  const local=t-cue.half*POSSESSION;
  let phase=cue.type;
  if (phase==='touch') phase=local>13.4 ? 'outlet' : local>11 ? 'gather' : 'catch';
  return {players,ball,phase,focus:focusAt(t)};
}
