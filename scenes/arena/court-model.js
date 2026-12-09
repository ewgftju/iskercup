// Coordinates are [longitudinal x, lateral z, height] in metres. UVs start at the top left.
const identity = (x, z, h) => [x, z, h];
const endStand = (u, v, h) => [-v, u, h];
const uv = [[0,0], [1,0], [1,1], [0,1]];
const TAU = Math.PI * 2;
const shadeCache = new Map();
function shade(color, light) {
  const step = Math.round(light * 32);
  const key = color + step;
  if (shadeCache.has(key)) return shadeCache.get(key);
  const channels = [1,3,5].map(i => Math.min(255, Math.round(parseInt(color.slice(i,i+2),16) * step / 32)));
  const result = '#' + channels.map(c => c.toString(16).padStart(2,'0')).join('');
  shadeCache.set(key,result);
  return result;
}
const sub = (a, b) => [a[0]-b[0], a[1]-b[1], a[2]-b[2]];
const cross = (a,b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
const dot = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const unit = v => {const k=1/(Math.hypot(...v)||1);return v.map(n=>n*k);};

export function createHallModel() {
  const faces = [], lines = [];
  function face(points,color,options) {
    faces.push(options ? {points,color,...options} : {points,color});
  }
  function line(points,color,width=.9) {lines.push({points,color,width});}
  function texture(points,material,color) {face(points,color,{material,uv});}
  function skin(points,center,color,material) {
    const n=unit(cross(sub(points[1],points[0]), sub(points[2],points[0])));
    const sign=dot(n,sub(points[0],center)) < 0 ? -1:1;
    const lightDot=sign*(-.41*n[0]+.32*n[1]+.83*n[2]);
    const tinted=shade(color,.81+Math.max(-.36,lightDot)*.28);
    face(points,tinted,material ? {material} : undefined);
  }
  // A single indexed ring for a prism keeps adjacent faces exactly coincident.
  function prism(bottom,top,color,flags={}) {
    const center=[0,0,0];
    for(const p of [...bottom,...top]) for(let d=0;d<3;d++) center[d]+=p[d]/(2*bottom.length);
    if(flags.bottom) skin(bottom,center,color);
    if(flags.top!==false) skin(top,center,color,flags.material);
    for(let i=0;i<bottom.length;i++) {
      const j=(i+1)%bottom.length;
      skin([bottom[i],bottom[j],top[j],top[i]],center,color);
    }
  }
  function box(x0,z0,h0,x1,z1,h1,color,world=identity,flags) {
    const base=[[x0,z0],[x1,z0],[x1,z1],[x0,z1]];
    prism(base.map(([x,z])=>world(x,z,h0)),base.map(([x,z])=>world(x,z,h1)),color,flags);
  }
  function quad(x0,z0,x1,z1,h,color,world=identity,options) {
    face([[x0,z0],[x1,z0],[x1,z1],[x0,z1]].map(([x,z])=>world(x,z,h)),color,options);
  }
  function beam(a,b,r,color,r2=r) {
    const direction=unit(sub(b,a));
    const ref=Math.abs(direction[2])>.86 ? [0,1,0] : [0,0,1];
    const side=unit(cross(direction,ref)), up=unit(cross(side,direction));
    const section=p=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([s,t])=>p.map((v,i)=>v+s*r*side[i]+t*r2*up[i]));
    prism(section(a),section(b),color,{bottom:true});
  }
  const ring=(x,z,rx,rz,h,n=10) => Array.from({length:n},(_,i)=>[x+rx*Math.cos(i*TAU/n),z+rz*Math.sin(i*TAU/n),h]);
  function cylinder(x,z,lo,hi,r0,r1,color,n=10) {
    prism(ring(x,z,r0,r0,lo,n),ring(x,z,r1,r1,hi,n),color);
  }
  const chamfer=(x0,z0,x1,z1,c,h)=>[
    [x0+c,z0,h],[x1-c,z0,h],[x1,z0+c,h],[x1,z1-c,h],
    [x1-c,z1,h],[x0+c,z1,h],[x0,z1-c,h],[x0,z0+c,h],
  ];
  const layers=[
    [-16.97,-15.34,19.21,9.49,1.05,-1.24],
    [-17.12,-15.49,19.36,9.64,1.16,-1.04],
    [-17.12,-15.49,19.36,9.64,1.16,-.92],
    [-17.04,-15.41,19.28,9.56,1.12,-.86],
    [-17.04,-15.41,19.28,9.56,1.12,-.29],
    [-17.13,-15.50,19.37,9.65,1.16,-.22],
    [-17.13,-15.50,19.37,9.65,1.16,-.105],
    [-17.00,-15.37,19.24,9.52,1.12,-.015],
  ].map(a=>chamfer(...a));
  const foundationColors=['#263b40','#375052','#947951','#354b50','#223c40','#819790','#496867'];
  for(let k=1;k<layers.length;k++) for(let i=0;i<8;i++) {
    const j=(i+1)%8;
    skin([layers[k-1][i],layers[k-1][j],layers[k][j],layers[k][i]],[1,-3,-.61],foundationColors[k-1]);
  }
  // The apron surrounds the parquet rather than intersecting it, including when seen from behind.
  const woodCut=chamfer(-16.003,-8.453,16.003,8.453,.006,.025), rim=layers.at(-1);
  for(let i=0;i<8;i++) {const j=(i+1)%8;face([rim[i],rim[j],woodCut[j],woodCut[i]],i%2?'#425a57':'#475e59');}
  texture([[-16,-8.45,.03],[16,-8.45,.03],[16,8.45,.03],[-16,8.45,.03]],'floor','#d7aa72');
  for(const side of [-1,1]) {
    const z=side<0?-15.418:9.568;
    for(let x=-15.4; x<18; x+=2.1) {
      line([[x,z,-.83],[x,z,-.32]],'#203a3f',.75);
      line([[x+.045,z,-.81],[x+.045,z,-.35]],'#718079',.55);
    }
    for(const x of [-10.7,-4.9,5.5,12.9]) {
      for(let j=0;j<6;j++) line([[x+j*.118,z+side*.012,-.68],[x+j*.118,z+side*.012,-.46]],'#122a31',.85);
    }
  }
  for(let z=-13.48;z<8.6;z+=1.9) {
    line([[-17.05,z,-.82],[-17.05,z,-.36]],'#19343b',.75);
    line([[19.292,z,-.83],[19.292,z,-.36]],'#1e3439',.75);
  }
  for(const x of [-14.9,-10.7,-5.2,.4,5.95,11.4,15.5]) line([[x,8.49,.031],[x,9.44,.031]],'#6a7b70',.62);

  // A pressed shell wraps continuously from the rolled lip up the chamfered backrest.
  function chair(world,u,v,base,color,material) {
    const pt=(x,z,h)=>world(u+x,v+z,base+h);
    const sections=[
      [.232,.182,.18],[.227,.233,.216],[-.055,.255,.227],
      [-.162,.302,.23],[-.214,.505,.238],[-.236,.655,.218],[-.242,.69,.168],
    ];
    const edges=sections.map(([z,h,w])=>[pt(-w,z,h),pt(w,z,h)]);
    for(let a=0;a<edges.length-1;a++){
      face([edges[a][0],edges[a][1],edges[a+1][1],edges[a+1][0]],shade(color,[.68,1.22,1.07,.97,1.08,1.25][a]),material && a===4?{material}:undefined);
    }
    // Back shell carries two structural ribs and the rolled rim is visible behind the stand.
    face([pt(-.224,-.199,.3),pt(.224,-.199,.3),pt(.215,-.271,.638),pt(-.215,-.271,.638)],shade(color,.68));
    face([pt(-.215,-.271,.638),pt(.215,-.271,.638),pt(.168,-.242,.69),pt(-.168,-.242,.69)],shade(color,.89));
    for(const sign of [-1,1]) {
      const toe=pt(sign*.227,-.055,.255), base=pt(sign*.224,-.199,.30);
      const rim=pt(sign*.215,-.271,.638), bend=pt(sign*.238,-.214,.505);
      const tone=shade(color,sign<0?.79:.65);
      face([toe,base,bend],tone);
      face([base,rim,bend],tone);
    }
  }
  function rail(world,u0,v0,u1,v1,h,pieces) {
    const count=pieces||Math.ceil(Math.hypot(u1-u0,v1-v0)/2.15);
    for(let i=0;i<=count;i++) {
      const s=i/count,u=u0+(u1-u0)*s,v=v0+(v1-v0)*s;
      line([world(u,v,h),world(u,v,h+.96)],'#9fb1a2',1.16);
    }
    beam(world(u0,v0,h+.98),world(u1,v1,h+.98),.032,'#bac9b9');
    line([world(u0,v0,h+.43),world(u1,v1,h+.43)],'#789491',.78);
  }
  function bank(short) {
    const world=short?endStand:identity;
    const sections=short?[[-7.78,-1.01],[1.01,7.84]]:[[-15.12,-9.26],[-8.4,-1.20],[1.20,8.4],[9.26,15.12]];
    const start=sections[0][0]-.16, finish=sections.at(-1)[1]+.16;
    const back=short?-18.87:-14.45, pitch=short?.71:.89;
    const C=['#397181','#407d87','#356575','#48838a','#315c69'];
    const rowHeight=r=>.62+.54*(3-r);
    for(let r=0;r<4;r++) {
      const v=back+r*pitch,h=rowHeight(r);
      for(let s=0;s<sections.length;s++) {
        const [left,right]=sections[s];
        box(left-.1,v-.02,.012,right+.1,v+pitch+.006,h,'#617471',world);
        // Warm nosing and a dark cove under each tread cast a long shadow across the riser.
        line([world(left-.07,v+pitch+.012,h-.042),world(right+.07,v+pitch+.012,h-.042)],'#a6aa94',.78);
        line([world(left-.06,v+pitch+.014,h-.135),world(right+.06,v+pitch+.014,h-.135)],'#2d484c',.81);
        const n=Math.floor((right-left)/.62),step=(right-left)/n;
        box(left+.09,v+pitch*.54-.047,h+.08,right-.09,v+pitch*.54+.059,h+.167,'#435955',world);
        for(let i=0;i<n;i++){
          const u=left+step*(i+.5);
          const color=short && (s===1 && i>=n-3) ? ['#a66c52','#bc805b'][r%2] : C[(s+Math.floor(i/3)+r)%C.length];
          chair(world,u,v+pitch*.53,h,color);
        }
      }
    }
    // Edge stair flights; the wide central gap runs all the way to the shaded access portal.
    for(let k=0;k<sections.length-1;k++) {
      const a=sections[k][1]+.10,b=sections[k+1][0]-.10;
      if(!short && k===1) continue;
      for(let step=0;step<8;step++) {
        const v=back+step*pitch/2,h=2.42-step*.27;
        box(a,v,.01,b,v+pitch*.5,h,'#80918a',world);
        line([world(a+.025,v+pitch/2+.012,h),world(b-.025,v+pitch/2+.012,h)],'#edc98a',1.04);
      }
      const u=(a+b)/2, pts=[];
      for(const r of [0,2,4,6,8]) {
        const v=back+pitch*r/2,h=2.42-r*.27;
        line([world(u,v,h),world(u,v,h+.74)],'#afb7a5',1.0);
        pts.push(world(u,v,h+.77));
      }
      line(pts,'#d3d4b6',1.3);
    }
    // Walking gallery, inward safety rails, external structural ribs and service louvres.
    box(start,back-.5,2.18,finish,back-.006,2.48,'#647e77',world,{bottom:true});
    rail(world,start+.02,back-.39,finish-.02,back-.39,2.48);
    for(const [left,right] of sections) {
      box(left-.10,back-.39,.01,right+.10,back-.20,2.27,'#425963',world);
      const divisions=Math.ceil((right-left)/1.42);
      for(let i=0;i<=divisions;i++) {
        const u=left+(right-left)*i/divisions;
        box(u-.048,back-.44,.12,u+.048,back-.385,2.14,'#6a847c',world);
      }
      for(const h of [.48,.59,.70]) line([world(left+.27,back-.4,h),world(right-.27,back-.4,h)],'#233f47',.95);
      const center=(left+right)/2;
      if(short || Math.abs(center)>9) {
        texture([world(right-.48,back-.449,1.82),world(left+.48,back-.449,1.82),world(left+.48,back-.449,1.16),world(right-.48,back-.449,1.16)],'branding','#29464b');
      }
      for(const endpoint of [left,right]) {
        const outside=endpoint===left?endpoint-.075:endpoint+.075;
        for(const r of [0,2]) {
          const v=back+r*pitch,h=rowHeight(r);
          line([world(outside,v+.13,h+.015),world(outside,v+.13,h+.47),world(outside,v+pitch*.62,h+.47)],'#a8b8a7',.94);
        }
      }
    }
    if(short) return;
    const gate=back+.13, inner=1.045;
    quad(-inner,back-.79,inner,back+3.86,.038,'#33484a');
    for(const s of [-1,1]) {
      const x=s*1.095;
      box(x-.07,gate-.45,.03,x+.07,gate+.60,2.23,'#4a625f');
      line([[s*.998,gate+.61,.19],[s*.998,gate+.61,2.16]],'#ffc484',1.8);
      beam([x,gate-.4,.18],[x,gate+.49,2.09],.033,'#8a9d8e');
    }
    box(-1.26,gate-.48,2.08,1.26,gate+.60,2.4,'#2a464a');
    box(-1.13,gate+.598,2.13,1.13,gate+.64,2.30,'#9a876b');
    line([[-.92,gate+.645,2.15],[.92,gate+.645,2.15]],'#ffe2a0',1.8);
    for(let z=gate-.35;z<gate+3.56;z+=.53) line([[-.94,z,.041],[.94,z,.041]],'#5b6e64',.65);
    // Stairway retaining edges guide the tunnel opening down to the court.
    for(const sign of [-1,1]) {
      const x=sign*1.13;
      for(let r=0;r<4;r++) {
        const v=back+r*pitch,h=rowHeight(r);
        face([[x,v,.04],[x,v+pitch,.04],[x,v+pitch,h],[x,v,h]],'#415955');
        line([[x,v,h+.025],[x,v+pitch,h+.025]],'#9daa90',.95);
      }
    }
  }
  bank(false);
  bank(true);
  // The gap between the two stands houses a glazed officials' booth, a camera and flight cases.
  function cornerBooth() {
    const x0=16.13, x1=18.54, z0=-13.85, z1=-10.72;
    box(x0-.18,z0-.14,.016,x1+.15,z1+.15,.24,'#647977');
    box(x0-.07,z0-.06,.24,x1+.07,z1+.06,.41,'#364f53');
    box(x0,z0,.41,x1,z1,1.08,'#4d696a');
    box(x1-.14,z0,1.08,x1,z1,2.14,'#50696b');
    box(x0,z0,1.08,x1,z0+.09,2.14,'#506c6a');
    // Soft interior ceiling, desk and two upholstered stools visible through the long window.
    box(x0+.30,z0+.14,.99,x0+.73,z1-.13,1.14,'#b6a786');
    for(const z of [z0+.71,z1-.75]) {
      box(x0+.86,z-.17,.44,x0+.98,z+.17,.81,'#59706b');
      box(x0+.67,z-.21,.81,x0+1.08,z+.21,.93,'#738985');
      box(x0+.99,z-.19,.94,x0+1.07,z+.19,1.33,'#577474');
      box(x0+.38,z-.20,1.145,x0+.46,z+.20,1.40,'#314b52');
    }
    box(x0-.13,z0-.13,2.10,x1+.13,z1+.13,2.26,'#9ba99a',identity,{bottom:true});
    box(x0-.07,z0-.09,2.26,x1+.07,z1+.09,2.32,'#708c87');
    // No solid façade behind the glazing. Horizontal sills and mullions frame actual depth.
    for(const z of [z0+.025,(z0+z1)/2,z1-.025]){
      box(x0-.01,z-.033,1.07,x0+.065,z+.033,2.09,'#b1c1af');
    }
    const glass={opacity:.28};
    face([[x0-.012,z0+.05,1.13],[x0-.012,z1-.05,1.13],[x0-.012,z1-.05,2.07],[x0-.012,z0+.05,2.07]],'#97c5c1',glass);
    face([[x0+.05,z1+.012,1.13],[x1-.08,z1+.012,1.13],[x1-.08,z1+.012,2.07],[x0+.05,z1+.012,2.07]],'#98c8c4',glass);
    line([[x0-.025,z0+.04,1.12],[x0-.025,z1-.04,1.12],[x1-.065,z1+.025,1.12]],'#e0cba1',1.02);
    box(x1-.84,z0+.16,2.321,x1-.19,z0+1.01,2.53,'#617771');
    for(let z=z0+.24;z<z0+.99;z+=.125) line([[x1-.77,z,2.535],[x1-.24,z,2.535]],'#3a5254',.86);
    for(let y=.50;y<2.01;y+=.18) line([[x1+.01,z0+.23,y],[x1+.01,z1-.30,y]],'#405958',.7);
    box(x0+.55,z1+.10,.03,x0+1.53,z1+.49,.14,'#7e8e7e');
    box(x0+.55,z1+.10,.14,x0+1.53,z1+.31,.25,'#8a9784');
    // The tripod head points diagonally inward. Its matte box and eyepiece give the rig a profile.
    const x=16.35,z=-9.95;
    for(const [dx,dz] of [[-.28,.20],[.29,.16],[0,-.34]]) {
      beam([x+dx,z+dz,.055],[x,z,1.12],.024,'#aab6a0');
    }
    box(x-.10,z-.12,1.11,x+.12,z+.13,1.24,'#51696a');
    const dir=[-.72,.69,0], side=[.69,.72,0];
    const body=(u,v,h)=>[x+u*dir[0]+v*side[0],z+u*dir[1]+v*side[1],h];
    box(-.24,-.11,1.23,.12,.11,1.46,'#405358',body);
    beam(body(.09,0,1.34),body(.32,0,1.34),.075,'#394c51');
    box(.28,-.126,1.23,.38,.126,1.44,'#667a73',body);
    face([body(.382,-.096,1.26),body(.382,.096,1.26),body(.382,.096,1.408),body(.382,-.096,1.408)],'#29434b');
    line([body(-.16,0,1.463),body(-.16,0,1.53),body(.04,0,1.53),body(.04,0,1.455)],'#8c9e8e',.87);
    for(let i=0;i<2;i++) {
      const xa=17.48+i*.62;
      box(xa,-10.20,.06,xa+.54,-9.72,.45,'#40565a');
      box(xa-.02,-10.21,.43,xa+.55,-9.71,.49,'#73867c');
      for(const xx of [xa+.08,xa+.47])line([[xx,-9.712,.10],[xx,-9.712,.45]],'#a8b2a3',.83);
    }
  }
  cornerBooth();
  // The gantry is a three-chord Warren truss. Narrow profiles let the reverse view see through it.
  function tower(x,z,height) {
    const r=.17;
    box(x-.27,z-.25,.025,x+.27,z+.25,.20,'#61736b');
    const legs=[[-r,-r],[r,-r],[r,r],[-r,r]];
    for(const [dx,dz] of legs) beam([x+dx,z+dz,.16],[x+dx,z+dz,height],.043,'#8b9c91');
    const bays=Math.ceil(height/1.2);
    for(let k=0;k<bays;k++) {
      const a=.18+(height-.18)*k/bays,b=.18+(height-.18)*(k+1)/bays;
      for(let f=0;f<4;f++) {
        const pa=legs[f],pb=legs[(f+1)%4];
        line([[x+pa[0],z+pa[1],a],[x+pb[0],z+pb[1],b]],'#92a498',1.05);
        line([[x+pa[0],z+pa[1],b],[x+pb[0],z+pb[1],b]],'#607b76',.85);
      }
    }
  }
  const trussZ=-15.03, trussH=6.37;
  for(const x of [-14.82,14.82]) tower(x,trussZ,trussH-.08);
  for(const [dz,dh] of [[-.18,.32],[.18,-.20],[-.18,-.20]]) {
    beam([-15.16,trussZ+dz,trussH+dh],[15.17,trussZ+dz,trussH+dh],.052,'#b2b9a3');
  }
  for(let i=0;i<23;i++) {
    const l=-15.10+30.2*i/23,r=-15.10+30.2*(i+1)/23,m=(l+r)/2;
    for(const s of [-1,1]) line([[l,trussZ+s*.18,trussH-.20],[m,trussZ-.18,trussH+.32],[r,trussZ+s*.18,trussH-.20]],'#859c8f',1.16);
    if(i%2===0) line([[l,trussZ-.18,trussH-.20],[l,trussZ+.18,trussH-.20]],'#81958b',.83);
  }
  function lamp(world,u,v,h) {
    const P=(x,z,y)=>world(u+x,v+z,h+y);
    // Bar-shaped barn door and warm LED diffuser face the parquet at 30 degrees.
    const top=[P(-.45,-.15,.11),P(.45,-.15,.11),P(.45,.15,-.01),P(-.45,.15,-.01)];
    const lens=[P(-.455,-.08,-.12),P(.455,-.08,-.12),P(.455,.22,-.24),P(-.455,.22,-.24)];
    prism(top,lens,'#526668',{bottom:true});
    face([P(-.405,-.066,-.134),P(.405,-.066,-.134),P(.405,.196,-.24),P(-.405,.196,-.24)],'#ffdfab');
    // The rolled lower lip catches sunlight even when the lens points away from the gallery.
    beam(P(-.46,.209,-.236),P(.46,.209,-.236),.020,'#d9b88b');
    for(const d of [-.30,0,.30]) {
      line([P(d,-.055,-.137),P(d,.189,-.239)],'#eed4a5',.64);
      line([P(d,-.15,.115),P(d,.115,.008)],'#253f46',.72);
    }
    line([P(-.32,-.09,.03),P(-.32,-.16,.31),P(.32,-.16,.31),P(.32,-.09,.03)],'#a5b3a1',1.12);
    // A slim fascia bounces light toward the viewer rather than pretending every lamp is face-on.
    face([P(-.42,.21,-.243),P(.42,.21,-.243),P(.42,.21,-.171),P(-.42,.21,-.171)],'#ffe3b6');
  }
  for(const station of [-11.15,-5.55,5.55,11.15]) {
    for(const u of [station-.56,station+.56]) lamp(identity,u,trussZ+.17,trussH-.46);
  }
  for(const u of [-5.8,5.6]) {
    const [x,z]=endStand(u,-18.82,0), h=4.93;
    box(x-.17,z-.18,2.47,x+.17,z+.18,2.69,'#5d7976');
    beam([x,z,2.59],[x,z,h],.069,'#84988c');
    beam(endStand(u-1.06,-18.76,h+.12),endStand(u+1.06,-18.76,h+.12),.055,'#9daa99');
    for(const offset of [-.53,.53]) lamp(endStand,u+offset,-18.69,h-.15);
  }
  // Centre scoreboard has a legible display on both faces and vents below the rear hood.
  const boardZ=-14.20;
  for(const x of [-1.56,1.56]) {
    beam([x,boardZ,2.39],[x,boardZ,4.49],.08,'#93a79b');
    beam([x,boardZ-.38,2.45],[x,boardZ,4.0],.046,'#68847c');
  }
  box(-2.54,boardZ-.16,4.16,2.54,boardZ+.16,5.54,'#475c60',identity,{bottom:true});
  for(const sign of [-1,1]) {
    const z=boardZ+sign*.17;
    texture([[sign*-2.38,z,5.43],[sign*2.38,z,5.43],[sign*2.38,z,4.28],[sign*-2.38,z,4.28]],'board','#15272b');
    line([[-2.35,z+sign*.012,4.21],[2.35,z+sign*.012,4.21]],'#9f9b81',1.07);
    for(const x of [-2.44,2.44]) line([[x,z,5.27],[x,z,4.42]],'#899a91',.77);
  }
  box(-2.59,boardZ-.22,5.52,2.59,boardZ+.22,5.61,'#a0ad97');

  function ball(x,z,h,r) {
    const latitude=(angle,rad)=>ring(x,z,Math.cos(angle)*r,Math.cos(angle)*r,h+Math.sin(angle)*r,rad);
    const count=9;
    const lats=[-1.39,-.72,-.1,.48,1.12,1.49].map(k=>latitude(k,count));
    for(let v=0;v<lats.length-1;v++) for(let i=0;i<count;i++) {
      const j=(i+1)%count;
      skin([lats[v][i],lats[v][j],lats[v+1][j],lats[v+1][i]],[x,z,h],'#e88d50');
    }
    face(lats.at(-1),'#f0a663');
    const path=[];
    for(let i=0;i<=12;i++) {const t=i*TAU/12;path.push([x+r*Math.cos(t),z+r*Math.sin(t)*.62,h+r*Math.sin(t)*.80]);}
    line(path,'#503e31',.69);
    const seam=lats[2];line([...seam,seam[0]],'#694832',.62);
  }
  function bench(center,color,team) {
    const zb=-8.95, left=center-2.78,right=center+2.78;
    quad(left-.16,zb-.72,right+.16,zb+.67,.034,'#314a4a');
    box(left+.05,zb-.05,.19,right-.05,zb+.065,.31,'#809694');
    for(const x of [left+.39,center,right-.39]) {
      box(x-.068,zb-.10,.04,x+.068,zb+.10,.29,'#83978b');
      box(x-.20,zb-.17,.032,x+.20,zb+.22,.062,'#6a7e77');
    }
    for(let i=0;i<8;i++) {
      const x=left+.405+i*.674;
      chair(identity,x,zb,.15,color,team);
      if(i===2 || i===6) {
        const base=i===2?'#dbd1b5':'#99b7ad';
        // Folded training bibs lie over the backrest, with a contrasting hem.
        face([[x-.112,zb-.212,.87],[x+.115,zb-.212,.87],[x+.114,zb-.153,.575],[x-.105,zb-.159,.56]],base);
        line([[x-.104,zb-.151,.586],[x+.111,zb-.151,.593]],shade(base,.67),.66);
      }
    }
    // A low storage trunk faces outward between the home seats and the access aisle.
    box(center-1.0,zb-.88,.06,center+.88,zb-.47,.34,'#405b5b');
    for(const x of [center-.66,center+.53]) line([[x,zb-.881,.08],[x,zb-.881,.32]],'#a8b3a0',1.10);
  }
  bench(-8.15,'#bd7e5d','home');bench(8.15,'#6ab0a4','away');
  function trolley() {
    const x=-12.84,z=-9.16;
    for(const s of [-1,1]) for(const m of [-1,1]) box(x+s*.56-.072,z+m*.20-.052,.04,x+s*.56+.072,z+m*.20+.052,.16,'#20383d');
    for(const dx of [-.65,.65]) for(const dz of [-.25,.25]) line([[x+dx,z+dz,.14],[x+dx,z+dz,.98]],'#c2cac0',1.12);
    for(const dz of [-.22,.22]) for(const y of [.23,.63,.94]) beam([x-.67,z+dz,y],[x+.67,z+dz,y],.018,'#adb7a9');
    for(const y of [.41,.81]) for(const dx of [-.4,0,.4]) ball(x+dx,z,y,.167);
    for(const dx of [-.64,.64]) line([[x+dx,z-.23,.98],[x+dx,z+.24,.98]],'#adbab0',1.03);
    // Cooler and nested cups at the other bench.
    box(12.13,-9.40,.055,13.08,-8.88,.31,'#4a7471');
    cylinder(12.56,-9.14,.30,.39,.198,.227,'#889b86');
    cylinder(12.56,-9.14,.39,.86,.222,.232,'#d88957');
    cylinder(12.56,-9.14,.86,.92,.247,.233,'#e4d7b6');
    cylinder(12.56,-9.14,.92,.954,.16,.13,'#e0c9a5');
    box(12.52,-8.937,.44,12.59,-8.879,.51,'#e6d8ba');
    for(const x of [12.21,12.89]) cylinder(x,-9.02,.31,.49,.047,.066,'#c1cfba',7);
  }
  trolley();
  function scorer() {
    const z=-8.63;
    quad(-2.48,z-.97,2.48,z+.50,.034,'#32474a');
    for(const x of [-1.54,0,1.54]) {
      box(x-.12,z-.74,.05,x+.12,z-.44,.23,'#576b66');
      chair(identity,x,z-.71,.12,'#607d76');
    }
    box(-2.28,z-.23,.13,2.28,z+.36,.78,'#476365');
    box(-2.35,z-.32,.79,2.35,z+.38,.885,'#bbac8a',identity,{bottom:true});
    texture([[-1.58,z+.367,.694],[1.58,z+.367,.694],[1.58,z+.367,.245],[-1.58,z+.367,.245]],'board','#173136');
    for(const x of [-1.85,1.85]) line([[x-.14,z+.369,.342],[x+.14,z+.369,.342]],'#b9aa87',.96);
    for(const x of [-1.38,.31]) {
      box(x-.19,z-.12,.89,x+.20,z+.09,.917,'#3d5353');
      const pts=[[x-.18,z+.07,1.13],[x+.18,z+.07,1.13],[x+.18,z+.04,.921],[x-.18,z+.04,.921]];
      face(pts,'#40575c');line([...pts,pts[0]],'#788d87',.70);
    }
    box(.93,z+.08,.89,1.58,z+.26,1.05,'#304a4a');
    face([[1.09,z+.267,.947],[1.367,z+.267,.947],[1.367,z+.267,.994],[1.09,z+.267,.994]],'#f1b16d');
    face([[1.36,z+.268,.914],[1.49,z+.268,.972],[1.36,z+.268,1.027]],'#f1b16d');
    quad(-.52,z-.19,-.28,z+.02,.895,'#e5dcc4');
    quad(-.49,z-.15,-.21,z+.04,.898,'#cdd4bf');
    cylinder(-.15,z-.10,.89,1.032,.047,.049,'#9ec0b2');
  }
  scorer();
  function hoop(sign) {
    const world=(x,z,h)=>[sign*x,z,h];
    const post=(a,b,r,c,wide)=>beam(world(...a),world(...b),r,c,wide);
    const trace=(ps,c,w)=>line(ps.map(p=>world(...p)),c,w);
    const plane=(ps,c,opts)=>face(ps.map(p=>world(...p)),c,opts);
    // Broad wheels, steel chassis and a tapered protective pad surrounding the hydraulic post.
    for(const xb of [14.77,15.82]) for(const zb of [-.38,.38]) {
      box(xb-.096,zb-.087,.045,xb+.103,zb+.087,.224,'#283b40',world);
    }
    box(14.55,-.53,.19,16.02,.53,.57,'#527674',world,{bottom:true});
    box(14.69,-.46,.57,15.90,.46,.72,'#81958a',world);
    for(const sz of [-1,1]) {
      const z=sz*.31;
      post([15.51,z,.69],[14.49,z,2.84],.084,'#6a8b87');
      post([14.49,z,2.84],[12.83,z,3.45],.071,'#99b0a2');
      post([15.60,z,.73],[14.49,z,3.21],.041,'#bac5ad');
      post([14.49,z,3.21],[12.83,z,3.48],.036,'#c1cab4');
      post([14.49,z,3.21],[14.49,z,2.84],.032,'#728c83');
      trace([[14.25,sz*.523,.58],[15.9,sz*.523,.58]],'#b7bdaa',.89);
      for(const x of [14.9,15.02,15.14,15.26]) trace([[x,sz*.535,.30],[x+.06,sz*.535,.47]],'#2e5052',.68);
    }
    for(const x of [14.57,13.54]) post([x,-.30,2.84+(14.57-x)*.365],[x,.30,2.84+(14.57-x)*.365],.032,'#aabba9');
    const padFace=[[14.53,-.33,.65],[15.03,-.33,.65],[14.67,-.33,1.63],[14.35,-.33,1.53]];
    plane(padFace,'#426c6c');
    plane(padFace.map(([x,,h])=>[x,.33,h]),'#508481');
    for(let i=0;i<4;i++) {
      const p=padFace[i],q=padFace[(i+1)%4];
      plane([p,q,[q[0],.33,q[2]],[p[0],.33,p[2]]],i===2?'#8da599':'#526f6f');
    }
    for(const sz of [-1,1]) trace([[14.52,sz*.336,1.31],[14.77,sz*.336,1.35]],'#e1a775',1.10);
    // Real-size transparent backboard, painted target box, iron and knotted taper net.
    const bp=12.80;
    plane([[bp,-.92,2.90],[bp,.92,2.90],[bp,.92,3.966],[bp,-.92,3.966]],'#bbdfd4',{opacity:.29});
    for(const z of [-.92,.92]) post([bp,z,2.9],[bp,z,3.966],.021,'#d5e0c9');
    post([bp,-.935,3.965],[bp,.935,3.965],.018,'#e6e6ce');
    post([bp,-.933,2.898],[bp,.933,2.898],.034,'#537773');
    trace([[bp-.013,-.305,3.057],[bp-.013,-.305,3.508],[bp-.013,.305,3.508],[bp-.013,.305,3.057]],'#f5eed5',1.05);
    trace([[bp,-.66,3.82],[bp,-.43,3.915]],'#d3e4d8',.60);
    post([bp-.02,0,3.05],[12.63,0,3.05],.047,'#d87e48');
    const localCircle=(a,r,h)=>[12.425+Math.cos(a)*r,Math.sin(a)*r,h];
    const hoopN=20;
    for(let i=0;i<hoopN;i++) {
      const a=i*TAU/hoopN,b=(i+1)*TAU/hoopN;
      plane([localCircle(a,.247,3.067),localCircle(b,.247,3.067),localCircle(b,.216,3.067),localCircle(a,.216,3.067)],'#ec8a48');
      plane([localCircle(a,.247,3.038),localCircle(b,.247,3.038),localCircle(b,.247,3.067),localCircle(a,.247,3.067)],'#b95431');
    }
    for(let i=0;i<10;i++) {
      const a=TAU*i/10;
      for(const d of [-1,1]) trace([localCircle(a,.22,3.035),localCircle(a+d*.26,.172,2.89),localCircle(a+d*.60,.11,2.68)],d===1?'#fff2ce':'#c4d4bf',.69);
    }
    trace(Array.from({length:13},(_,i)=>localCircle(TAU*i/12,.111,2.68)),'#d6dfcb',.7);
    post([12.855,0,3.94],[12.855,0,4.265],.034,'#617b75');
    box(12.79,-.328,4.18,12.93,.328,4.57,'#394c51',world,{bottom:true});
    for(const near of [1,-1]) {
      const x=near===1?12.783:12.937;
      const z=sign*near*.278;
      texture([world(x,-z,4.525),world(x,z,4.525),world(x,z,4.226),world(x,-z,4.226)],'clock','#172c31');
    }
    // A small offset open shadow ties the wheelbase and stanchion to the printed hardwood.
    plane([[14.47,-.48,.042],[15.95,-.41,.042],[16.0,.65,.042],[14.62,.64,.042]],'#263a32',{opacity:.21,material:'shadow'});
    plane([[14.58,.14,.044],[15.12,.23,.044],[13.64,1.34,.044],[13.43,1.18,.044]],'#33413c',{opacity:.17,material:'shadow'});
  }
  hoop(-1);hoop(1);

  // Broad removable signs on the open touchline frame the action without raising a wall.
  for(const center of [-9.5,9.2]) {
    const x0=center-1.82,x1=center+1.82,z=8.82;
    box(x0,z-.09,.046,x1,z+.09,.62,'#516665',identity,{bottom:true});
    texture([[x0+.05,z+.097,.565],[x1-.05,z+.097,.565],[x1-.05,z+.097,.121],[x0+.05,z+.097,.121]],'branding','#284547');
    texture([[x1-.05,z-.097,.565],[x0+.05,z-.097,.565],[x0+.05,z-.097,.121],[x1-.05,z-.097,.121]],'branding','#284547');
    for(const x of [x0+.39,x1-.39]) box(x-.11,z-.23,.029,x+.11,z+.24,.09,'#60726b');
  }
  // End apron offers an uninterrupted sightline from the low seats opposite the scorer.
  for(const x of [-16.60,-16.48,-16.36]) line([[x,-7.1,.005],[x,7.15,.005]],'#789184',.67);

  return {faces,lines};
}
