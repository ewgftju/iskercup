// Court-space contacts are baked from the paths rather than integrated from video frames.
// Seeking, changing the camera or dropping frames always produces the very same pose.
export const heightScale = [.965,.985,1.008,1.025,1.052,.977,.992,1.015,1.039,1.057];
const TAU = 2 * Math.PI;
export const sat = x => Math.min(1, Math.max(0, x));
export const mix = (a,b,u) => a + (b-a)*u;
export const smooth = u => sat(u)**2 * (3-2*sat(u));
export const turn = (a,b) => Math.atan2(Math.sin(b-a), Math.cos(b-a));
const angle = (a,b,u) => a + turn(a,b)*u;

// Store the duration of flight, not the height. Gravity then gives both the apex
// and the landing speed. The shooter leads with one knee on the running finish.
export function jumpPose(elapsed, duration, layup) {
  const u = sat(elapsed/duration);
  const jump = 4.905 * duration**2 * u * (1-u);
  const load = smooth((elapsed+.36)/.22) * smooth(-elapsed/.14);
  const landing = elapsed-duration;
  const absorb = smooth(landing/.12) * smooth((.45-landing)/.33);
  return {jump, load, absorb, lift: Math.sin(Math.PI*u), layup,
    plant: smooth((elapsed+.32)/.19)*smooth((.35-landing)/.21), u};
}

function interpolate(a,b,u) {
  return {x:mix(a.x,b.x,u), z:mix(a.z,b.z,u), yaw:angle(a.yaw,b.yaw,u)};
}

function foothold(p, side) {
  const {heading, guard, speed, x, z} = p;
  const run = smooth((speed-.8)/2.5);
  const across = side*(.155 + .092*guard - .042*run + .137*p.lateral);
  const forward = .015 + side*(.065+.05*guard)*(1-run);
  const c = Math.cos(heading), s = Math.sin(heading);
  return {x:x+forward*c+across*s, z:z+forward*s-across*c,
    yaw:heading-side*(.105+.18*guard)};
}

function steps(path, dt, index, jumps) {
  const count = path.length;
  const at = k => path[(k+count)%count];
  // Ease through pivots, including turns across the -pi/pi seam. A central average
  // makes the chest start to turn towards the next play before the feet follow.
  const filtered = path.map((p,k) => {
    let x=0,z=0;
    for (let j=-7;j<=7;j++) {
      const w = 8-Math.abs(j), yaw = at(k+j).aim;
      x += w*Math.cos(yaw); z += w*Math.sin(yaw);
    }
    return Math.atan2(z,x);
  });
  let yaw = filtered[count-60];
  for (let k=-60;k<count;k++) {
    const delta = turn(yaw,filtered[(k+count)%count]);
    yaw += Math.max(-5.6*dt, Math.min(5.6*dt, delta));
    at(k).yaw = yaw;
  }
  for (const [k,p] of path.entries()) {
    let sum=0;
    for (let j=-4;j<=4;j++) sum+=turn(p.yaw,at(k+j).yaw)*(5-Math.abs(j));
    p.heading=p.yaw+sum/25;
    const slide=Math.abs(p.vx*Math.sin(p.heading)-p.vz*Math.cos(p.heading));
    p.lateral=smooth(slide/1.52);
  }
  const phase = [0];
  path.forEach((p,k) => {
    const a = at(k-1), b = at(k+1);
    p.yawRate = turn(a.heading,b.heading)/(2*dt);
    const run = smooth((p.speed-1.4)/2.6);
    const distance = (.93 + .40*p.speed) * heightScale[index] * (1-.21*p.guard);
    const cadence = .23 + Math.min(1.85, p.speed/distance + Math.abs(p.yawRate)*.16 + .48*p.lateral);
    phase.push(phase[k] + cadence*dt);
    p.contact = .276-.108*run-.05*p.guard-.045*p.lateral;
  });
  // Use an integer stride count, distributing the small residual over the loop.
  const cycles = Math.round(phase[count]);
  const offset = (index*.371) % 1;
  for (let k=0;k<=count;k++) phase[k] = phase[k]/phase[count]*cycles + offset;
  const tracks = [-1,1].map((side, foot) => {
    const steps = [];
    let k = 0;
    for (let n=0;n<cycles;n++) {
      const centre = n + foot*.5;
      const when = centre < offset ? centre+cycles : centre;
      while (k+1 < count && phase[k+1] < when) k++;
      const u = (when-phase[k])/(phase[k+1]-phase[k]);
      const a = at(k), b = at(k+1);
      const landing = interpolate(foothold(a,side),foothold(b,side),u);
      landing.contact = mix(a.contact,b.contact,u);
      steps.push(landing);
      if (centre < offset) k=0;
    }
    return steps;
  });
  const atTime = (t,side) => {
    const f=t/dt, k=Math.floor(f);
    return interpolate(foothold(at(k),side),foothold(at(k+1),side),f-k);
  };
  for (const jump of jumps) jump.plants = [-1,1].map(side => ({
    start:atTime(jump.start-.045,side), end:atTime(jump.start+jump.duration+.05,side)
  }));
  return (p,k,u,t) => {
    const a=at(k), b=at(k+1);
    p.heading=angle(a.heading,b.heading,u);
    p.yawRate=mix(a.yawRate,b.yawRate,u);
    p.guard=mix(a.guard,b.guard,u);
    const stride=mix(phase[k],phase[k+1],u);
    p.stride=stride*TAU;
    const jump=jumps.find(j => t>j.start-.4 && t<j.start+j.duration+.46);
    if (jump) Object.assign(p,jumpPose(t-jump.start,jump.duration,jump.layup));
    else p.jump=p.load=p.absorb=p.lift=p.plant=0;
    p.feet=tracks.map((track,foot) => {
      const step=stride-foot*.5, n=Math.floor(step), f=step-n;
      const last=track[(n+cycles)%cycles], next=track[(n+1)%cycles];
      const u=sat((f-last.contact)/(1-last.contact-next.contact));
      const swing=Math.sin(Math.PI*u)**2;
      const dist=Math.min(1, Math.hypot(next.x-last.x,next.z-last.z)/2.25);
      const shoe=interpolate(last,next,smooth(u));
      shoe.lift=swing*(.035+dist*(.24-.14*p.guard))*(1.30-.63*u);
      shoe.roll=swing*(.14+dist*.51)*(1.40-2.35*u);
      if (p.plant) {
        const {start,end}=jump.plants[foot];
        const target=interpolate(start,end,p.u);
        // Tuck the trailing foot, bringing the opposite thigh up on a lay-up.
        const advance=p.lift*(p.layup ? (foot ? .24 : -.28) : -.075);
        target.x+=Math.cos(p.heading)*advance;
        target.z+=Math.sin(p.heading)*advance;
        Object.assign(shoe,interpolate(shoe,target,p.plant));
        shoe.lift=mix(shoe.lift,p.lift*(p.layup && foot ? .29 : .052),p.plant)
          +.06*Math.sin(p.plant*Math.PI)**2;
        shoe.roll=mix(shoe.roll,p.lift*(p.layup && !foot ? .72 : .29),p.plant);
      }
      return shoe;
    });
    // During defensive slides keep the trailing shoe outside the planted one.
    // Only move a foot while it is in flight. The small denominator eases toe-off.
    const [left,right]=p.feet, x=Math.sin(p.heading), z=-Math.cos(p.heading);
    const room=.164-((right.x-left.x)*x+(right.z-left.z)*z);
    if (room>0) {
      const travel=room/(left.lift+right.lift+.034);
      left.x-=x*left.lift*travel;
      left.z-=z*left.lift*travel;
      right.x+=x*right.lift*travel;
      right.z+=z*right.lift*travel;
    }
  };
}

export function buildFootwork(samples, dt, jumps) {
  const players=samples[0].map((_,id) => {
    const path=samples.map(frame=>frame[id]);
    return steps(path,dt,id,jumps.filter(jump => jump.id===id));
  });
  return (people,t) => {
    const f=t/dt, k=Math.min(samples.length-1,Math.floor(f));
    people.forEach((p,i) => {
      p.index=i;
      players[i](p,k,f-k,t);
    });
    return people;
  };
}
