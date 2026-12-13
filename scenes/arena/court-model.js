import { drawDraftStructure } from './draft-structure.js';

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

// Tone the architectural materials once, before either painter builds its buffers.
// Team seating, players and the ball retain their own pigments in both themes.
function nightDrawing(faces, lines) {
  const paint = new Map();
  function tone(hex, pen) {
    const key = hex + pen;
    if (paint.has(key)) return paint.get(key);
    const [r,g,b] = [1,3,5].map(i => parseInt(hex.slice(i, i + 2),16));
    const light = (.24*r + .66*g + .1*b) / 255;
    const t = pen ? 1-light : light ** 3;
    const rgb = r-b > 48 ? [246,140,78] : pen
      ? [46+186*t,66+176*t,82+171*t]
      : [8+100*t,15+112*t,23+122*t];
    const result = '#' + rgb.map(n => Math.round(n).toString(16).padStart(2,'0')).join('');
    paint.set(key,result);
    return result;
  }
  for (const f of faces) {
    if (f.material === 'home' || f.material === 'away') continue;
    f.color = f.material === 'shadow' || f.color === '#666357' ? '#03070e' : tone(f.color,false);
  }
  for (const l of lines) l.color = tone(l.color,true);
}

export function createHallModel(night = false) {
  const faces = [], lines = [];
  function face(points,color,options) {
    faces.push(options ? {points,color,...options} : {points,color});
  }
  function line(points,color,width=.9,sortAnchor) {
    lines.push(sortAnchor ? {points,color,width,sortAnchor} : {points,color,width});
  }
  function texture(points,material,color) {face(points,color,{material,uv});}
  function skin(points,center,color,material) {
    const n=unit(cross(sub(points[1],points[0]), sub(points[2],points[0])));
    const sign=dot(n,sub(points[0],center)) < 0 ? -1:1;
    const lightDot=sign*(-.41*n[0]+.32*n[1]+.83*n[2]);
    const tinted=shade(color,.91+Math.max(-.55,lightDot)*.105);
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
  drawDraftStructure({face, line, box, beam, quad, texture, identity, endStand});
  // The gap between the two stands houses a glazed officials' booth, a camera and flight cases.
  function cornerBooth() {
    const x0=16.13, x1=18.54, z0=-13.85, z1=-10.72;
    box(x0-.18,z0-.14,.016,x1+.15,z1+.15,.24,'#ddd9cb');
    box(x0-.07,z0-.06,.24,x1+.07,z1+.06,.41,'#9a978b');
    box(x0,z0,.41,x1,z1,1.08,'#c6c2b6');
    box(x1-.14,z0,1.08,x1,z1,2.14,'#b8b5aa');
    box(x0,z0,1.08,x1,z0+.09,2.14,'#d8d5c8');
    // Soft interior ceiling, desk and two upholstered stools visible through the long window.
    box(x0+.30,z0+.14,.99,x0+.73,z1-.13,1.14,'#e9e4d2');
    for(const z of [z0+.71,z1-.75]) {
      box(x0+.86,z-.17,.44,x0+.98,z+.17,.81,'#817f75');
      box(x0+.67,z-.21,.81,x0+1.08,z+.21,.93,'#a09b90');
      box(x0+.99,z-.19,.94,x0+1.07,z+.19,1.33,'#7e7b72');
      box(x0+.38,z-.20,1.145,x0+.46,z+.20,1.40,'#54534c');
    }
    box(x0-.13,z0-.13,2.10,x1+.13,z1+.13,2.26,'#f0ecdf',identity,{bottom:true});
    box(x0-.07,z0-.09,2.26,x1+.07,z1+.09,2.32,'#e7e3d6');
    // No solid façade behind the glazing. Horizontal sills and mullions frame actual depth.
    for(const z of [z0+.025,(z0+z1)/2,z1-.025]){
      box(x0-.01,z-.033,1.07,x0+.065,z+.033,2.09,'#75756b');
    }
    const glass={opacity:.19};
    face([[x0-.012,z0+.05,1.13],[x0-.012,z1-.05,1.13],[x0-.012,z1-.05,2.07],[x0-.012,z0+.05,2.07]],'#d6d7ce',glass);
    face([[x0+.05,z1+.012,1.13],[x1-.08,z1+.012,1.13],[x1-.08,z1+.012,2.07],[x0+.05,z1+.012,2.07]],'#d9dbd1',glass);
    line([[x0-.025,z0+.04,1.12],[x0-.025,z1-.04,1.12],[x1-.065,z1+.025,1.12]],'#55544e',1.02);
    line([[x0-.135,z1+.135,2.11],[x1+.135,z1+.135,2.11],[x1+.135,z0-.135,2.11]],'#55534d',1.2);
    line([[x0-.135,z0-.135,2.266],[x0-.135,z1+.135,2.266],[x1+.135,z1+.135,2.266]],'#77746b',1.0);
    for (const z of [z0+.23, z0+.39, z1-.9]) {
      line([[x0-.025,z,1.39],[x0-.025,z+.46,1.91]],'#b3b1a6',.65);
    }
    for (const x of [x0+.46, x0+.63]) {
      line([[x,z1+.027,1.39],[x+.40,z1+.027,1.89]],'#b3b1a6',.65);
    }
    box(x1-.84,z0+.16,2.321,x1-.19,z0+1.01,2.53,'#d0ccbd');
    for(let z=z0+.24;z<z0+.99;z+=.125) line([[x1-.77,z,2.535],[x1-.24,z,2.535]],'#77746b',.86);
    for(let y=.50;y<2.01;y+=.18) line([[x1+.01,z0+.23,y],[x1+.01,z1-.30,y]],'#979588',.7);
    box(x0+.55,z1+.10,.03,x0+1.53,z1+.49,.14,'#d3d0c4');
    box(x0+.55,z1+.10,.14,x0+1.53,z1+.31,.25,'#e1ddd0');
    // The tripod head points diagonally inward. Its matte box and eyepiece give the rig a profile.
    const x=16.35,z=-9.95;
    for(const [dx,dz] of [[-.28,.20],[.29,.16],[0,-.34]]) {
      beam([x+dx,z+dz,.055],[x,z,1.12],.024,'#706f66');
    }
    box(x-.10,z-.12,1.11,x+.12,z+.13,1.24,'#585952');
    const dir=[-.72,.69,0], side=[.69,.72,0];
    const body=(u,v,h)=>[x+u*dir[0]+v*side[0],z+u*dir[1]+v*side[1],h];
    box(-.24,-.11,1.23,.12,.11,1.46,'#66665d',body);
    beam(body(.09,0,1.34),body(.32,0,1.34),.075,'#5d5e54');
    box(.28,-.126,1.23,.38,.126,1.44,'#77776e',body);
    face([body(.382,-.096,1.26),body(.382,.096,1.26),body(.382,.096,1.408),body(.382,-.096,1.408)],'#3b3d39');
    line([body(-.16,0,1.463),body(-.16,0,1.53),body(.04,0,1.53),body(.04,0,1.455)],'#77796e',.87);
    for(let i=0;i<2;i++) {
      const xa=17.48+i*.62;
      box(xa,-10.20,.06,xa+.54,-9.72,.45,'#969487');
      box(xa-.02,-10.21,.43,xa+.55,-9.71,.49,'#bbb8ac');
      for(const xx of [xa+.08,xa+.47])line([[xx,-9.712,.10],[xx,-9.712,.45]],'#5d5d53',.83);
    }
  }
  cornerBooth();
  // Centre scoreboard has a legible display on both faces and vents below the rear hood.
  const boardZ=-14.20;
  for(const x of [-1.56,1.56]) {
    beam([x,boardZ,2.39],[x,boardZ,4.49],.08,'#827f73');
    beam([x,boardZ-.38,2.45],[x,boardZ,4.0],.046,'#a29d8f');
  }
  box(-2.54,boardZ-.16,4.16,2.54,boardZ+.16,5.54,'#69675c',identity,{bottom:true});
  for(const sign of [-1,1]) {
    const z=boardZ+sign*.17;
    texture([[sign*-2.38,z,5.43],[sign*2.38,z,5.43],[sign*2.38,z,4.28],[sign*-2.38,z,4.28]],'board','#373831');
    line([[-2.35,z+sign*.012,4.21],[2.35,z+sign*.012,4.21]],'#acaa9b',1.07);
    for(const x of [-2.44,2.44]) line([[x,z,5.27],[x,z,4.42]],'#6a695d',.77);
  }
  box(-2.59,boardZ-.22,5.52,2.59,boardZ+.22,5.61,'#d1cbbb');

  function ball(x,z,h,r) {
    const latitude=(angle,rad)=>ring(x,z,Math.cos(angle)*r,Math.cos(angle)*r,h+Math.sin(angle)*r,rad);
    const count=9;
    const lats=[-1.39,-.72,-.1,.48,1.12,1.49].map(k=>latitude(k,count));
    for(let v=0;v<lats.length-1;v++) for(let i=0;i<count;i++) {
      const j=(i+1)%count;
      skin([lats[v][i],lats[v][j],lats[v+1][j],lats[v+1][i]],[x,z,h],'#b39677');
    }
    face(lats.at(-1),'#ccb294');
    const path=[];
    for(let i=0;i<=12;i++) {const t=i*TAU/12;path.push([x+r*Math.cos(t),z+r*Math.sin(t)*.62,h+r*Math.sin(t)*.80]);}
    line(path,'#585146',.69);
    const seam=lats[2];line([...seam,seam[0]],'#75685b',.62);
  }
  function bench(center,color,team) {
    const zb=-8.95, left=center-2.78,right=center+2.78;
    quad(left-.16,zb-.72,right+.16,zb+.67,.034,'#c4c0b5');
    box(left+.05,zb-.05,.19,right-.05,zb+.065,.31,'#9d9b8e');
    for(const x of [left+.39,center,right-.39]) {
      box(x-.068,zb-.10,.04,x+.068,zb+.10,.29,'#817f75');
      box(x-.20,zb-.17,.032,x+.20,zb+.22,.062,'#979489');
    }
    for(let i=0;i<8;i++) {
      const x=left+.405+i*.674;
      chair(identity,x,zb,.15,color,team);
      if(i===2 || i===6) {
        const base=i===2?'#ece6d5':'#d2d4c7';
        // Folded training bibs lie over the backrest, with a contrasting hem.
        face([[x-.112,zb-.212,.87],[x+.115,zb-.212,.87],[x+.114,zb-.153,.575],[x-.105,zb-.159,.56]],base);
        line([[x-.104,zb-.151,.586],[x+.111,zb-.151,.593]],shade(base,.67),.66);
      }
    }
    // A low storage trunk faces outward between the home seats and the access aisle.
    box(center-1.0,zb-.88,.06,center+.88,zb-.47,.34,'#a19e92');
    for(const x of [center-.66,center+.53]) line([[x,zb-.881,.08],[x,zb-.881,.32]],'#605f54',1.10);
  }
  bench(-8.15,'#dedccc','home');bench(8.15,'#ebe8dc','away');
  function trolley() {
    const x=-12.84,z=-9.16;
    for(const s of [-1,1]) for(const m of [-1,1]) box(x+s*.56-.072,z+m*.20-.052,.04,x+s*.56+.072,z+m*.20+.052,.16,'#606057');
    for(const dx of [-.65,.65]) for(const dz of [-.25,.25]) line([[x+dx,z+dz,.14],[x+dx,z+dz,.98]],'#77776b',1.12);
    for(const dz of [-.22,.22]) for(const y of [.23,.63,.94]) beam([x-.67,z+dz,y],[x+.67,z+dz,y],.018,'#66675d');
    for(const y of [.41,.81]) for(const dx of [-.4,0,.4]) ball(x+dx,z,y,.167);
    for(const dx of [-.64,.64]) line([[x+dx,z-.23,.98],[x+dx,z+.24,.98]],'#797a6d',1.03);
    // Cooler and nested cups at the other bench.
    box(12.13,-9.40,.055,13.08,-8.88,.31,'#939183');
    cylinder(12.56,-9.14,.30,.39,.198,.227,'#aaa897');
    cylinder(12.56,-9.14,.39,.86,.222,.232,'#aca693');
    cylinder(12.56,-9.14,.86,.92,.247,.233,'#d4cfbb');
    cylinder(12.56,-9.14,.92,.954,.16,.13,'#c3bdac');
    box(12.52,-8.937,.44,12.59,-8.879,.51,'#f0ebdb');
    for(const x of [12.21,12.89]) cylinder(x,-9.02,.31,.49,.047,.066,'#e2dfce',7);
  }
  trolley();
  function scorer() {
    const z=-8.63;
    quad(-2.48,z-.97,2.48,z+.50,.034,'#c1bfb1');
    for(const x of [-1.54,0,1.54]) {
      box(x-.12,z-.74,.05,x+.12,z-.44,.23,'#a4a196');
      chair(identity,x,z-.71,.12,'#c2c0b0');
    }
    box(-2.28,z-.23,.13,2.28,z+.36,.78,'#d4d1c3');
    box(-2.35,z-.32,.79,2.35,z+.38,.885,'#ece5d3',identity,{bottom:true});
    texture([[-1.58,z+.367,.694],[1.58,z+.367,.694],[1.58,z+.367,.245],[-1.58,z+.367,.245]],'board','#363933');
    for(const x of [-1.85,1.85]) line([[x-.14,z+.369,.342],[x+.14,z+.369,.342]],'#8c887b',.96);
    for(const x of [-1.38,.31]) {
      box(x-.19,z-.12,.89,x+.20,z+.09,.917,'#838174');
      const pts=[[x-.18,z+.07,1.13],[x+.18,z+.07,1.13],[x+.18,z+.04,.921],[x-.18,z+.04,.921]];
      face(pts,'#64645b');line([...pts,pts[0]],'#89887b',.70);
    }
    box(.93,z+.08,.89,1.58,z+.26,1.05,'#67675b');
    face([[1.09,z+.267,.947],[1.367,z+.267,.947],[1.367,z+.267,.994],[1.09,z+.267,.994]],'#a28264');
    face([[1.36,z+.268,.914],[1.49,z+.268,.972],[1.36,z+.268,1.027]],'#a28264');
    quad(-.52,z-.19,-.28,z+.02,.895,'#f7f2e4');
    quad(-.49,z-.15,-.21,z+.04,.898,'#e5e2d3');
    cylinder(-.15,z-.10,.89,1.032,.047,.049,'#b7b7a9');
  }
  scorer();
  function hoop(sign) {
    const world=(x,z,h)=>[sign*x,z,h];
    const post=(a,b,r,c,wide)=>beam(world(...a),world(...b),r,c,wide);
    const trace=(ps,c,w)=>line(ps.map(p=>world(...p)),c,w);
    const plane=(ps,c,opts)=>face(ps.map(p=>world(...p)),c,opts);
    // Broad wheels, steel chassis and a tapered protective pad surrounding the hydraulic post.
    for(const xb of [14.77,15.82]) for(const zb of [-.38,.38]) {
      box(xb-.096,zb-.087,.045,xb+.103,zb+.087,.224,'#41413b',world);
    }
    box(14.55,-.53,.19,16.02,.53,.57,'#b4b1a2',world,{bottom:true});
    box(14.69,-.46,.57,15.90,.46,.72,'#cac5b6',world);
    for (const signZ of [-1,1]) {
      const z=signZ*.536;
      trace([[14.56,z,.19],[16.02,z,.19],[16.02,z,.57]],'#504f47',1.2);
      trace([[14.69,signZ*.465,.724],[15.9,signZ*.465,.724]],'#6c695e',.84);
    }
    for(const sz of [-1,1]) {
      const z=sz*.31;
      post([15.51,z,.69],[14.49,z,2.84],.084,'#707066');
      post([14.49,z,2.84],[12.83,z,3.45],.071,'#78776b');
      post([15.60,z,.73],[14.49,z,3.21],.041,'#a8a496');
      post([14.49,z,3.21],[12.83,z,3.48],.036,'#a9a497');
      post([14.49,z,3.21],[14.49,z,2.84],.032,'#858277');
      trace([[14.25,sz*.523,.58],[15.9,sz*.523,.58]],'#66655e',.89);
      for(const x of [14.9,15.02,15.14,15.26]) trace([[x,sz*.535,.30],[x+.06,sz*.535,.47]],'#878276',.68);
    }
    for(const x of [14.57,13.54]) post([x,-.30,2.84+(14.57-x)*.365],[x,.30,2.84+(14.57-x)*.365],.032,'#88857a');
    const padFace=[[14.53,-.33,.65],[15.03,-.33,.65],[14.67,-.33,1.63],[14.35,-.33,1.53]];
    plane(padFace,'#8d897d');
    plane(padFace.map(([x,,h])=>[x,.33,h]),'#9f9a8e');
    for(let i=0;i<4;i++) {
      const p=padFace[i],q=padFace[(i+1)%4];
      plane([p,q,[q[0],.33,q[2]],[p[0],.33,p[2]]],i===2?'#b4afa1':'#888478');
    }
    for(const sz of [-1,1]) trace([[14.52,sz*.336,1.31],[14.77,sz*.336,1.35]],'#59574f',1.10);
    for (const side of [-1,1]) {
      const z=side*.338;
      trace([[14.52,z,.66],[14.35,z,1.53],[14.67,z,1.63]],'#55534b',1.17);
      for (let i=0;i<6;i++) {
        const y=.76+i*.092, x=14.57-i*.017;
        trace([[x,z,y],[x+.23,z,y+.15]],'#727065',.63);
      }
    }
    // Real-size transparent backboard, painted target box, iron and knotted taper net.
    const bp=12.80;
    plane([[bp,-.92,2.90],[bp,.92,2.90],[bp,.92,3.966],[bp,-.92,3.966]],'#c9c9be',{opacity:.25});
    const frame=[[bp,-.931,2.885],[bp,.931,2.885],[bp,.931,3.973],[bp,-.931,3.973]];
    trace([...frame,frame[0]],'#34362f',1.5);
    trace([[bp-.018,-.61,3.65],[bp-.018,-.24,3.875]],'#a3a398',.66);
    trace([[bp-.019,-.56,3.63],[bp-.019,-.37,3.74]],'#a9aa9e',.58);
    for(const z of [-.92,.92]) post([bp,z,2.9],[bp,z,3.966],.021,'#34362f');
    post([bp,-.935,3.965],[bp,.935,3.965],.018,'#41433b');
    post([bp,-.933,2.898],[bp,.933,2.898],.034,'#43453c');
    trace([[bp-.013,-.305,3.057],[bp-.013,-.305,3.508],[bp-.013,.305,3.508],[bp-.013,.305,3.057]],'#3d403a',1.05);
    trace([[bp,-.66,3.82],[bp,-.43,3.915]],'#8f9184',.60);
    post([bp-.02,0,3.05],[12.63,0,3.05],.047,'#975935');
    const localCircle=(a,r,h)=>[12.425+Math.cos(a)*r,Math.sin(a)*r,h];
    const hoopN=20;
    for(let i=0;i<hoopN;i++) {
      const a=i*TAU/hoopN,b=(i+1)*TAU/hoopN;
      plane([localCircle(a,.247,3.067),localCircle(b,.247,3.067),localCircle(b,.216,3.067),localCircle(a,.216,3.067)],'#af6639');
      plane([localCircle(a,.247,3.038),localCircle(b,.247,3.038),localCircle(b,.247,3.067),localCircle(a,.247,3.067)],'#7b452e');
    }
    for(let i=0;i<10;i++) {
      const a=TAU*i/10;
      for(const d of [-1,1]) trace([localCircle(a,.22,3.035),localCircle(a+d*.26,.172,2.89),localCircle(a+d*.60,.11,2.68)],d===1?'#73756a':'#aba99a',.69);
    }
    trace(Array.from({length:13},(_,i)=>localCircle(TAU*i/12,.111,2.68)),'#777a6e',.7);
    post([12.855,0,3.94],[12.855,0,4.265],.034,'#777769');
    box(12.79,-.328,4.18,12.93,.328,4.57,'#5d5e54',world,{bottom:true});
    for(const near of [1,-1]) {
      const x=near===1?12.783:12.937;
      const z=sign*near*.278;
      texture([world(x,-z,4.525),world(x,z,4.525),world(x,z,4.226),world(x,-z,4.226)],'clock','#373a32');
    }
    // Project the backboard frame and support onto the court. Open glass leaves a clear
    // centre in the shadow, as it does in a pencil study lit from the upper left.
    const onFloor = ([x,z,h]) => [sign*x+.44*h, z+.26*h, .046];
    const shadeBar = (a,b,width,opacity) => {
      const p=onFloor(a),q=onFloor(b),dx=q[0]-p[0],dz=q[1]-p[1];
      const length=Math.hypot(dx,dz);
      if (length<.015) return;
      const nx=-dz*width/length,nz=dx*width/length;
      face([[p[0]+nx,p[1]+nz,p[2]],[q[0]+nx,q[1]+nz,q[2]],
        [q[0]-nx,q[1]-nz,q[2]],[p[0]-nx,p[1]-nz,p[2]]],
        '#5f5b50',{opacity,material:'shadow'});
    };
    plane([[14.42,-.43,.042],[15.96,-.43,.042],[16.02,.68,.042],[14.62,.64,.042]],
      '#5e5a4f',{opacity:.22,material:'shadow'});
    for(const z of [-.31,.31]){
      shadeBar([15.51,z,.67],[14.49,z,2.84],.09,.25);
      shadeBar([14.49,z,2.84],[12.83,z,3.45],.07,.25);
    }
    shadeBar([bp,-.92,2.90],[bp,.92,2.90],.048,.31);
    shadeBar([bp,-.92,3.96],[bp,.92,3.96],.039,.26);
    for(const z of [-.92,.92]) shadeBar([bp,z,2.90],[bp,z,3.96],.039,.27);
  }
  hoop(-1);hoop(1);

  // Broad removable signs on the open touchline frame the action without raising a wall.
  for(const center of [-9.5,9.2]) {
    const x0=center-1.82,x1=center+1.82,z=8.82;
    box(x0,z-.09,.046,x1,z+.09,.62,'#aca797',identity,{bottom:true});
    texture([[x0+.05,z+.097,.565],[x1-.05,z+.097,.565],[x1-.05,z+.097,.121],[x0+.05,z+.097,.121]],'branding','#55574d');
    texture([[x1-.05,z-.097,.565],[x0+.05,z-.097,.565],[x0+.05,z-.097,.121],[x1-.05,z-.097,.121]],'branding','#55574d');
    for(const x of [x0+.39,x1-.39]) box(x-.11,z-.23,.029,x+.11,z+.24,.09,'#827f71');
  }
  // End apron offers an uninterrupted sightline from the low seats opposite the scorer.
  for(const x of [-16.60,-16.48,-16.36]) line([[x,-7.1,.005],[x,7.15,.005]],'#a7a395',.67);

  if (night) nightDrawing(faces,lines);
  return {faces,lines};
}
