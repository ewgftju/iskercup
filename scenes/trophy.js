/* Eight individually selectable ribbons form the season's concept trophy. */
const PI = Math.PI;
const TURN = 2 * PI;
const STAGE_HEIGHT = [0.4, 0.62, 0.82, 1];
const TEAM_NAMES = [
  'ISKER',
  'SUPROS',
  'Барсы Атырау Фарм',
  'EGMG',
  'Kursai',
  'Dostyq',
  'SILLENO',
  'Western Wolves',
];
const COPY = {
  kk: {
    figure: 'Кубоктың үш өлшемді үлгісі',
    concept: 'Кубоктың эскизі',
    hint: 'Сүйреп айналдырыңыз',
    keys: 'Көріністі көрсеткі пернелерімен бұрыңыз. Home пернесі бастапқы көрініске қайтарады.',
    rotateLeft: 'Солға бұру',
    rotateRight: 'Оңға бұру',
    stages: 'Құрастыру кезеңі',
    parts: ['Тұрақты маусым', '1/4 финал', '1/2 финал', 'Финал'],
    select: 'Команда доғасы',
    all: 'Барлық команда',
  },
  ru: {
    figure: 'Объёмная модель кубка',
    concept: 'Эскиз трофея',
    hint: 'Потяни, чтобы повернуть',
    keys: 'Используй стрелки, чтобы повернуть кубок. Клавиша Home возвращает исходный ракурс.',
    rotateLeft: 'Повернуть влево',
    rotateRight: 'Повернуть вправо',
    stages: 'Стадия сборки',
    parts: ['Регулярный сезон', '1/4 финала', '1/2 финала', 'Финал'],
    select: 'Дуга команды',
    all: 'Все команды',
  },
};
const STYLE = `
.ict{font:inherit;line-height:1.35;color:#f5efe6;background:#172021;border:1px solid #354040;border-radius:14px;overflow:hidden;isolation:isolate;container-type:inline-size;}
.ict *{box-sizing:border-box;}
.ict-screen{position:relative;width:100%;height:clamp(300px,54cqw,480px);overflow:hidden;background:#192326;}
.ict-screen canvas{display:block;width:100%;height:100%;touch-action:pan-y;cursor:grab;outline-offset:-3px;}
.ict-screen canvas:active{cursor:grabbing;}
.ict-kicker,.ict-hint,.ict-turn{position:absolute;z-index:1;}
.ict-kicker{top:18px;left:22px;font:650 12px/1.15 system-ui,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#e1dbcd;pointer-events:none;}
.ict-hint{bottom:18px;left:22px;color:#d1d2c8;font:500 13px/1.2 system-ui,sans-serif;pointer-events:none;}
.ict-turn{bottom:12px;right:16px;display:flex;gap:4px;}
.ict .ict-turn button{display:grid;place-items:center;padding:0;width:40px;height:40px;border:1px solid #617072;background:#202c2dd9;color:#f4ebda;border-radius:50%;font:500 20px/1 system-ui,sans-serif;cursor:pointer;}
.ict .ict-turn button:hover{background:#394340;}
.ict-tools{padding:16px 22px 19px;display:flex;flex-wrap:wrap;gap:12px 22px;justify-content:space-between;align-items:flex-end;border-top:1px solid #414a47;background:#182020;}
.ict .ict-field{display:flex;flex-direction:column;align-items:stretch;gap:6px;margin:0;padding:0;border:0;min-width:0;color:#dfdfd4;font:550 14px/1.3 system-ui,sans-serif;}
.ict .ict-stages{display:flex;flex-wrap:wrap;gap:4px;}
.ict .ict-stages button,.ict .ict-team{font:550 14px/1.25 system-ui,sans-serif;color:#f4efe5;background:#202a29;border:1px solid #53605b;border-radius:4px;min-height:39px;cursor:pointer;box-shadow:none;text-transform:none;letter-spacing:normal;}
.ict .ict-stages button{padding:7px 12px;}
.ict .ict-stages button:hover,.ict .ict-team:hover{background:#36413d;}
.ict .ict-stages button[aria-pressed=true]{color:#161d1d;background:#ecdfc0;border-color:#ecdfc0;}
.ict .ict-team{padding:7px 31px 7px 10px;color-scheme:dark;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 10'%3E%3Cpath d='m2 2 6 6 6-6' fill='none' stroke='%23efdfcb' stroke-width='2'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 10px center;background-size:12px;appearance:none;max-width:100%;}
.ict :is(canvas,button,select):focus-visible{outline:3px solid #ff9c68;outline-offset:-3px;}
.ict-access{position:absolute;width:1px;height:1px;padding:0;margin:-1px;clip-path:inset(50%);overflow:hidden;white-space:nowrap;}
@container(max-width:480px){.ict-tools{padding:12px 13px 15px;gap:10px}.ict-kicker{top:13px;left:14px}.ict-hint{bottom:17px;left:14px;font-size:12px}.ict-turn{right:10px;bottom:8px}.ict .ict-stages button{padding:7px 8px}.ict .ict-field{width:100%}.ict .ict-team{width:100%}.ict-screen{height:320px}}
@media (pointer:coarse){.ict .ict-turn button,.ict .ict-stages button,.ict .ict-team{min-height:44px}.ict .ict-turn button{width:44px}}
`;
const palette = {
  titanium: [167, 170, 159, 0.92],
  champagne: [192, 176, 139, 1],
  interior: [110, 112, 106, 0.7],
  copper: [213, 110, 58, 0.89],
  edge: [218, 203, 168, 1.07],
  steel: [94, 101, 100, 0.74],
  gold: [205, 151, 85, 0.92],
  seam: [70, 44, 28, 0.26],
  ink: [37, 47, 48, 0.47],
  black: [24, 30, 32, 0.25],
};
const clamp = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (a) => {
  const m = Math.hypot(...a) || 1;
  return a.map((v) => v / m);
};
const radial = (r, y, a) => [r * Math.sin(a), y, r * Math.cos(a)];
const smooth = (t) => t * t * (3 - 2 * t);

function sculpture(growth, selected) {
  const faces = [];
  let ribbon = -1;
  function face(points, outward, material) {
    let n = cross(sub(points[1], points[0]), sub(points[2], points[0]));
    if (Math.hypot(...n) < 0.0000001) return;
    n = unit(n);
    if (dot(n, outward) < 0) n = n.map((x) => -x);
    const center = [0, 1, 2].map((k) => points.reduce((sum, p) => sum + p[k], 0) / points.length);
    faces.push({ points, n, center, material, ribbon });
  }
  function lathe(section, segments = 56) {
    const rings = section.map(([radius, y]) =>
      Array.from({ length: segments }, (_, i) => radial(radius, y, (TURN * i) / segments))
    );
    for (let row = 0; row < section.length - 1; row++) {
      const [r0, y0] = section[row],
        [r1, y1, material] = section[row + 1];
      for (let i = 0; i < segments; i++) {
        const a = ((i + 0.5) * TURN) / segments,
          j = (i + 1) % segments;
        face(
          [rings[row][i], rings[row][j], rings[row + 1][j], rings[row + 1][i]],
          [(y1 - y0) * Math.sin(a), r0 - r1, (y1 - y0) * Math.cos(a)],
          material
        );
      }
    }
  }
  // Stepped graphite plinth, two thin inlays and a spun collar supporting the eight ribbons.
  lathe([
    [0.63, 0.02],
    [0.75, 0.055, 'black'],
    [0.78, 0.1, 'ink'],
    [0.78, 0.125, 'copper'],
    [0.775, 0.14, 'ink'],
    [0.754, 0.245, 'black'],
    [0.72, 0.275, 'steel'],
    [0.63, 0.275, 'ink'],
    [0.6, 0.31, 'black'],
    [0.59, 0.49, 'ink'],
    [0.55, 0.535, 'steel'],
    [0.45, 0.535, 'ink'],
    [0.38, 0.55, 'edge'],
    [0.26, 0.59, 'steel'],
    [0.21, 0.67, 'champagne'],
    [0.22, 0.73, 'gold'],
    [0.245, 0.75, 'edge'],
    [0.23, 0.79, 'champagne'],
  ]);
  const steps = 24,
    widths = [-1, -0.5, -0.15, 0.22, 0.6, 1];
  for (let blade = 0; blade < 8; blade++) {
    ribbon = blade;
    const active = selected === blade;
    const metal = active
      ? 'copper'
      : selected !== -1
        ? 'titanium'
        : blade % 3 === 1
          ? 'champagne'
          : 'titanium';
    const inside = active ? 'gold' : 'interior',
      bladeEdge = active ? 'gold' : 'edge';
    const shift = (blade * TURN) / 8;
    function point(t, u, inner) {
      // Formed sheet with a raised asymmetric crease and a bevelled trailing lip.
      const a = shift - 0.64 + 1.12 * smooth(t) + u * (0.22 + 0.095 * t);
      const crown = 1 - Math.min(1, Math.abs(u + 0.15) / (u < -0.15 ? 0.85 : 1.15));
      const r =
        0.223 -
        0.074 * Math.sin(PI * clamp(t / 0.34)) +
        0.88 * smooth(t) * (0.79 + 0.21 * growth) +
        (0.019 + 0.052 * t) * crown -
        (inner ? 0.038 : 0);
      const y = 0.747 + 2.15 * growth * t + (0.116 * u - 0.074 * u * u) * t * t * t;
      return radial(r, y, a);
    }
    let previousOuter, previousInner;
    for (let k = 0; k <= steps; k++) {
      const t = k / steps,
        a = shift - 0.64 + 1.12 * smooth(t),
        outer = widths.map((u) => point(t, u, false)),
        inner = widths.map((u) => point(t, u, true));
      if (k > 0) {
        for (let j = 0; j < widths.length - 1; j++) {
          const b = a + (widths[j] + widths[j + 1]) * 0.16,
            outward = radial(1, 0, b);
          face([previousOuter[j], previousOuter[j + 1], outer[j + 1], outer[j]], outward, metal);
          face(
            [previousInner[j], inner[j], inner[j + 1], previousInner[j + 1]],
            outward.map((v) => -v),
            inside
          );
        }
        const last = widths.length - 1;
        face(
          [previousOuter[0], outer[0], inner[0], previousInner[0]],
          [-Math.cos(a), 0, Math.sin(a)],
          bladeEdge
        );
        face(
          [previousOuter[last], outer[last], inner[last], previousInner[last]],
          [Math.cos(a), 0, -Math.sin(a)],
          bladeEdge
        );
      }
      if (k === steps)
        for (let j = 0; j < widths.length - 1; j++)
          face([outer[j], outer[j + 1], inner[j + 1], inner[j]], [0, 1, 0], bladeEdge);
      previousOuter = outer;
      previousInner = inner;
    }
  }
  ribbon = -1;
  const cy = 0.75 + 2.15 * growth - 0.08,
    radius = 0.16 + 0.185 * growth;
  // The bronze basketball is carried by an internal stem above the open crown.
  lathe(
    [
      [0.09, 0.74],
      [0.09, cy - radius * 0.92, 'steel'],
      [0.13, cy - radius * 0.84, 'gold'],
    ],
    32
  );
  function spin(v) {
    const [x, y, z] = v,
      s = 0.32,
      c = 0.9474,
      h = 0.23,
      k = 0.9732;
    const a = c * x - s * y,
      b = s * x + c * y;
    return [a, k * b - h * z, h * b + k * z];
  }
  function spherePoint(v, lift = 0) {
    const a = spin(v);
    return [a[0] * (radius + lift), cy + a[1] * (radius + lift), a[2] * (radius + lift)];
  }
  const sphereRow = (t, u) => [Math.cos(t) * Math.sin(u), Math.sin(t), Math.cos(t) * Math.cos(u)];
  const around = 40,
    stack = 20;
  for (let j = 0; j < stack; j++)
    for (let i = 0; i < around; i++) {
      const t0 = -PI / 2 + (PI * j) / stack,
        t1 = t0 + PI / stack,
        u0 = (TURN * i) / around,
        u1 = u0 + TURN / around;
      const points = [
        spherePoint(sphereRow(t0, u0)),
        spherePoint(sphereRow(t0, u1)),
        spherePoint(sphereRow(t1, u1)),
        spherePoint(sphereRow(t1, u0)),
      ];
      face(
        j === 0
          ? [points[0], points[2], points[3]]
          : j === stack - 1
            ? [points[0], points[1], points[2]]
            : points,
        spin(sphereRow((t0 + t1) / 2, (u0 + u1) / 2)),
        'gold'
      );
    }
  function groove(path) {
    const count = 72,
      sides = [];
    for (let i = 0; i <= count; i++) {
      const t = (TURN * i) / count,
        v = path(t),
        tangent = sub(path(t + 0.002), path(t - 0.002)),
        edge = unit(cross(v, tangent));
      const side = (sign) => spherePoint(unit(v.map((x, j) => x + sign * 0.024 * edge[j])), 0.0028);
      sides.push([side(-1), side(1)]);
      if (i) face([sides[i - 1][0], sides[i - 1][1], sides[i][1], sides[i][0]], spin(v), 'seam');
    }
  }
  groove((t) => [Math.sin(t), 0, Math.cos(t)]);
  groove((t) => [0, Math.sin(t), Math.cos(t)]);
  for (const sign of [-1, 1])
    groove((t) => {
      const x = sign * (0.48 + 0.19 * Math.cos(2 * t)),
        r = Math.sqrt(1 - x * x);
      return [x, Math.sin(t) * r, Math.cos(t) * r];
    });
  return faces;
}

const key = unit([-0.72, 0.88, 0.76]),
  rim = unit([0.7, 0.48, -0.69]);
// Smooth normals and a true depth buffer preserve the thin seams and the
// reflections across the curved strips. Each vertex has two poses; the
// real sheet profile is linear between them, so stage changes stay fluid.
function roundedCorners(faces) {
  const neighbors = new Map();
  function keyFor(p, face) {
    return face.material + ':' + p.map((v) => Math.round(v * 100000)).join(',');
  }
  const keys = faces.map((face) =>
    face.points.map((p) => {
      const key = keyFor(p, face),
        group = neighbors.get(key);
      if (group) group.push(face.n);
      else neighbors.set(key, [face.n]);
      return key;
    })
  );
  return faces.map((face, i) =>
    keys[i].map((key) => {
      const sum = [0, 0, 0];
      for (const n of neighbors.get(key))
        if (dot(n, face.n) > 0.83) {
          sum[0] += n[0];
          sum[1] += n[1];
          sum[2] += n[2];
        }
      return unit(sum);
    })
  );
}
function metalRenderer() {
  const target = document.createElement('canvas'),
    gl = target.getContext('webgl', {
      alpha: true,
      antialias: true,
      premultipliedAlpha: true,
      powerPreference: 'low-power',
    });
  if (!gl) return null;
  const vs = `
    attribute vec3 smallPos,fullPos,smallNormal,fullNormal;
    attribute vec4 material;
    attribute vec2 ribbon;
    uniform vec4 orbit;
    uniform vec3 lens;
    uniform float assembly,team;
    varying vec3 position,normal;
    varying vec4 finish;
    void main(){
      position=mix(smallPos,fullPos,assembly);
      normal=normalize(mix(smallNormal,fullNormal,assembly));
      finish=material;
      if(team>=0. && ribbon.x>=0.){
        if(abs(team-ribbon.x)<.1){
          if(ribbon.y<.5)finish=vec4(213./255.,110./255.,58./255.,.89);
          else finish=vec4(205./255.,151./255.,85./255.,.92);
        }else if(ribbon.y<.5)finish=vec4(167./255.,170./255.,159./255.,.92);
      }
      vec3 rel=position-vec3(0.,lens.z,0.);
      float side=rel.x*orbit.y-rel.z*orbit.x,forward=rel.x*orbit.x+rel.z*orbit.y;
      float vertical=rel.y*orbit.w-forward*orbit.z, depth=7.-rel.y*orbit.z-forward*orbit.w;
      gl_Position=vec4(side*lens.x,vertical*lens.y,depth*1.013423-0.201342,depth);
    }`;
  const fs = `
    precision highp float;
    uniform vec3 eye;
    varying vec3 position,normal;
    varying vec4 finish;
    float card(float az,float angle,float spread){return exp(-(1.-cos(az-angle))/spread);}
    void main(){
      vec3 n=normalize(normal),v=normalize(eye-position);
      float facing=dot(n,v);
      if(facing<-.018)discard;
      float lit=max(0.,dot(n,normalize(vec3(-.72,.88,.76))));
      float rim=max(0.,dot(n,normalize(vec3(.70,.48,-.69))));
      vec3 reflected=reflect(-v,n);
      float az=atan(reflected.x,reflected.z),up=clamp(.55+.45*reflected.y,0.,1.);
      float sheen=finish.a*(card(az,-.84,.074)*(.46+.16*up)+card(az,2.22,.13)*.30+card(az,.98,.031)*.19);
      float light=.22+.54*lit+.24*rim+.15*up;
      float glint=.075*pow(1.-clamp(facing,0.,1.),2.);
      gl_FragColor=vec4(finish.rgb*(light+sheen)+vec3(.977,.922,.808)*(.14*sheen+glint),1.);
    }`;
  const shaders = [],
    program = gl.createProgram();
  function shader(type, code) {
    const result = gl.createShader(type);
    shaders.push(result);
    gl.shaderSource(result, code);
    gl.compileShader(result);
    if (!gl.getShaderParameter(result, gl.COMPILE_STATUS)) throw Error('Trophy shader unavailable');
    gl.attachShader(program, result);
  }
  try {
    shader(gl.VERTEX_SHADER, vs);
    shader(gl.FRAGMENT_SHADER, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error('Trophy program unavailable');
  } catch {
    gl.deleteProgram(program);
    shaders.forEach((s) => gl.deleteShader(s));
    return null;
  }
  shaders.forEach((s) => gl.deleteShader(s));
  const small = sculpture(STAGE_HEIGHT[0], -1),
    full = sculpture(1, -1),
    aNormals = roundedCorners(small),
    bNormals = roundedCorners(full),
    data = [];
  for (let i = 0; i < full.length; i++) {
    const f = full[i],
      m = palette[f.material],
      role = f.material === 'titanium' || f.material === 'champagne' ? 0 : 1;
    const inds = f.points.length === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2];
    for (const j of inds)
      data.push(
        ...small[i].points[j],
        ...f.points[j],
        ...aNormals[i][j],
        ...bNormals[i][j],
        m[0] / 255,
        m[1] / 255,
        m[2] / 255,
        m[3],
        f.ribbon,
        role
      );
  }
  gl.useProgram(program);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
  let offset = 0;
  for (const [name, size] of [
    ['smallPos', 3],
    ['fullPos', 3],
    ['smallNormal', 3],
    ['fullNormal', 3],
    ['material', 4],
    ['ribbon', 2],
  ]) {
    const at = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, size, gl.FLOAT, false, 72, 4 * offset);
    offset += size;
  }
  const uni = (name) => gl.getUniformLocation(program, name);
  const angle = uni('orbit'),
    lens = uni('lens'),
    percent = uni('assembly'),
    team = uni('team'),
    uEye = uni('eye'),
    count = data.length / 18;
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  gl.clearColor(0, 0, 0, 0);
  return {
    draw(ctx, width, height, canvasWidth, canvasHeight, yaw, pitch, growth, selected, projection) {
      if (gl.isContextLost()) return false;
      if (target.width !== canvasWidth || target.height !== canvasHeight) {
        target.width = canvasWidth;
        target.height = canvasHeight;
      }
      gl.viewport(0, 0, canvasWidth, canvasHeight);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform4f(angle, Math.sin(yaw), Math.cos(yaw), Math.sin(pitch), Math.cos(pitch));
      gl.uniform3f(
        lens,
        (14 * projection.scale) / width,
        (14 * projection.scale) / height,
        1.41 + 0.18 * growth
      );
      gl.uniform3fv(uEye, projection.eye);
      gl.uniform1f(percent, (growth - STAGE_HEIGHT[0]) / (1 - STAGE_HEIGHT[0]));
      gl.uniform1f(team, selected);
      gl.drawArrays(gl.TRIANGLES, 0, count);
      ctx.drawImage(target, 0, 0, width, height);
      return true;
    },
    release() {
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
function finish(n, view, material) {
  const base = palette[material],
    facing = dot(n, view),
    lit = Math.max(0, dot(n, key)),
    rimLit = Math.max(0, dot(n, rim));
  const rx = 2 * facing * n[0] - view[0],
    ry = 2 * facing * n[1] - view[1],
    rz = 2 * facing * n[2] - view[2];
  const az = Math.atan2(rx, rz);
  const panel = (angle, width) => Math.exp(-(1 - Math.cos(az - angle)) / width);
  const ceiling = clamp(0.55 + 0.45 * ry),
    sheen =
      base[3] *
      (panel(-0.84, 0.07) * (0.43 + 0.18 * ceiling) +
        panel(2.22, 0.12) * 0.29 +
        panel(0.98, 0.025) * 0.19);
  const light = 0.22 + 0.54 * lit + 0.24 * rimLit + 0.15 * ceiling,
    edge = 0.1 * Math.pow(1 - clamp(facing), 2);
  const channels = [0, 1, 2].map((i) =>
    Math.round(clamp(base[i] * (light + sheen) + [249, 235, 206][i] * (0.14 * sheen + edge), 0, 255))
  );
  return `rgb(${channels.join(',')})`;
}
function makeProjection(width, height, yaw, pitch, growth) {
  const dist = 7,
    cy = 1.41 + 0.18 * growth,
    scale = Math.min(width * 0.33, height * 0.267),
    ax = Math.sin(yaw),
    az = Math.cos(yaw),
    s = Math.sin(pitch),
    c = Math.cos(pitch);
  const eye = [dist * ax * c, cy + dist * s, dist * az * c];
  function project(p) {
    const x = p[0] * az - p[2] * ax,
      forward = p[0] * ax + p[2] * az,
      y = p[1] - cy,
      z = y * s + forward * c,
      k = (dist * scale) / (dist - z);
    return [width * 0.5 + x * k, height * 0.5 - (y * c - forward * s) * k, z];
  }
  return { project, eye, scale };
}
function backdrop(ctx, w, h, project, scale) {
  const studio = ctx.createRadialGradient(
    w * 0.44,
    h * 0.23,
    1,
    w * 0.5,
    h * 0.53,
    Math.max(w * 0.75, h * 0.95)
  );
  studio.addColorStop(0, '#414c48');
  studio.addColorStop(0.39, '#2c3736');
  studio.addColorStop(0.78, '#182426');
  studio.addColorStop(1, '#121a1d');
  ctx.fillStyle = studio;
  ctx.fillRect(0, 0, w, h);
  const [bx, by] = project([0, 0, 0]);
  ctx.save();
  ctx.translate(bx, by + 3);
  ctx.scale(scale * 1.8, scale * 0.22);
  const sh = ctx.createRadialGradient(0, 0, 0.02, 0, 0, 1);
  sh.addColorStop(0, 'rgba(6,10,12,.82)');
  sh.addColorStop(0.35, 'rgba(10,14,15,.63)');
  sh.addColorStop(1, 'rgba(10,14,15,0)');
  ctx.fillStyle = sh;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}
function displayName(team, index, lang) {
  if (typeof team === 'string') return team;
  if (!team) return TEAM_NAMES[index];
  const choices = [
    team.name?.[lang],
    team.title?.[lang],
    team[lang],
    team.name,
    team.label?.[lang],
    team.label,
    team.short,
    team.title,
  ];
  return choices.find((name) => typeof name === 'string' && name.trim()) || TEAM_NAMES[index];
}
function make(element, className, text) {
  const node = document.createElement(element);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

export function mountTrophy(root, { lang = 'kk', teams = [], onTeam } = {}) {
  const words = COPY[lang] || COPY.kk;
  const scene = make('section', 'ict'),
    style = make('style'),
    screen = make('div', 'ict-screen'),
    canvas = make('canvas'),
    turn = make('div', 'ict-turn'),
    controls = make('div', 'ict-tools');
  style.textContent = STYLE;
  scene.setAttribute('aria-label', words.figure);
  canvas.tabIndex = 0;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', `${words.figure}. ${words.keys}`);
  canvas.textContent = words.figure;
  const rotateButtons = [
    [-1, '↶', words.rotateLeft],
    [1, '↷', words.rotateRight],
  ].map(([sign, icon, label]) => {
    const b = make('button', '', icon);
    b.type = 'button';
    b.setAttribute('aria-label', label);
    b.addEventListener('click', () => {
      setYaw(yaw + (sign * PI) / 7);
    });
    turn.append(b);
    return b;
  });
  screen.append(
    canvas,
    make('span', 'ict-kicker', words.concept),
    make('span', 'ict-hint', words.hint),
    turn
  );
  const stageField = make('div', 'ict-field'),
    stageTitle = make('span', '', words.stages),
    stageButtons = make('div', 'ict-stages');
  stageButtons.setAttribute('role', 'group');
  stageButtons.setAttribute('aria-label', words.stages);
  const stages = words.parts.map((name, i) => {
    const b = make('button', '', name);
    b.type = 'button';
    b.setAttribute('aria-pressed', String(i === 3));
    b.addEventListener('click', () => setStage(i));
    stageButtons.append(b);
    return b;
  });
  stageField.append(stageTitle, stageButtons);
  const teamField = make('label', 'ict-field'),
    teamMenu = make('select', 'ict-team');
  [words.all, ...TEAM_NAMES.map((_, i) => displayName(teams[i], i, lang))].forEach((name, i) => {
    const option = make('option', '', name);
    option.value = String(i - 1);
    teamMenu.append(option);
  });
  teamField.append(make('span', '', words.select), teamMenu);
  controls.append(stageField, teamField);
  scene.append(style, screen, controls);
  root.replaceChildren(scene);
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    for (const el of [...stages, ...rotateButtons, teamMenu]) el.disabled = true;
    return () => scene.remove();
  }
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  let metal;
  try {
    metal = metalRenderer();
  } catch {
    metal = null;
  }
  let selected = -1,
    growth = 1,
    faces = null,
    stage = 3,
    frame = 0,
    dead = false,
    drag = null,
    transition = null;
  let yaw = -0.24,
    pitch = 0.21,
    yawMotion = null;
  function setStage(next) {
    if (stage === next) return;
    stage = next;
    stages.forEach((b, i) => b.setAttribute('aria-pressed', String(i === stage)));
    transition = {
      from: growth,
      to: STAGE_HEIGHT[stage],
      start: performance.now(),
      duration: reduce.matches ? 0 : 460,
    };
    schedule();
  }
  function setYaw(target) {
    yawMotion = {
      from: yaw,
      to: target,
      start: performance.now(),
      duration: reduce.matches ? 0 : 300,
    };
    schedule();
  }
  teamMenu.addEventListener('change', () => {
    selected = Number(teamMenu.value);
    faces = null;
    onTeam?.(teams[selected]?.id || null);
    if (selected >= 0) {
      const to = (selected * TURN) / 8 + 0.16;
      const diff = Math.atan2(Math.sin(to - yaw), Math.cos(to - yaw));
      setYaw(yaw + diff);
    } else schedule();
  });
  canvas.addEventListener('keydown', (e) => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home'].includes(e.key)) return;
    e.preventDefault();
    if (e.key === 'Home') {
      pitch = 0.21;
      setYaw(-0.24);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight')
      setYaw(yaw + (e.key === 'ArrowRight' ? 1 : -1) * 0.23);
    else {
      pitch = clamp(pitch + (e.key === 'ArrowUp' ? 0.09 : -0.09), -0.04, 0.66);
      schedule();
    }
  });
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || !e.isPrimary) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw, pitch, active: false };
    yawMotion = null;
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    if (!drag.active) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 4) return;
      if (e.pointerType === 'touch' && Math.abs(dy) > Math.abs(dx)) {
        drag = null;
        return;
      }
      canvas.setPointerCapture(e.pointerId);
      drag.active = true;
    }
    yaw = drag.yaw - dx * 0.012;
    pitch = clamp(drag.pitch + dy * 0.005, -0.04, 0.66);
    schedule();
  });
  const end = () => {
    drag = null;
  };
  canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('lostpointercapture', end);
  function schedule() {
    if (!dead && !frame) frame = requestAnimationFrame(draw);
  }
  function draw(now) {
    frame = 0;
    if (dead) return;
    if (transition) {
      const t = transition.duration ? clamp((now - transition.start) / transition.duration) : 1;
      growth = transition.from + (transition.to - transition.from) * smooth(t);
      faces = null;
      if (t === 1) transition = null;
    }
    if (yawMotion) {
      const t = yawMotion.duration ? clamp((now - yawMotion.start) / yawMotion.duration) : 1;
      yaw = yawMotion.from + (yawMotion.to - yawMotion.from) * smooth(t);
      if (t === 1) yawMotion = null;
    }
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75),
      bw = Math.round(w * dpr),
      bh = Math.round(h * dpr);
    if (canvas.width !== bw || canvas.height !== bh) {
      canvas.width = bw;
      canvas.height = bh;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const projection = makeProjection(w, h, yaw, pitch, growth),
      { project, eye, scale } = projection;
    backdrop(ctx, w, h, project, scale);
    if (!metal?.draw(ctx, w, h, bw, bh, yaw, pitch, growth, selected, projection)) {
      faces ||= sculpture(growth, selected);
      const projected = new Map(),
        drawn = [];
      for (const f of faces) {
        const v = sub(eye, f.center);
        if (dot(v, f.n) <= 0) continue;
        const p = f.points.map((point) => {
          let xy = projected.get(point);
          if (!xy) {
            xy = project(point);
            projected.set(point, xy);
          }
          return xy;
        });
        const depth = p.reduce((sum, pt) => sum + pt[2], 0) / p.length;
        drawn.push({ p, depth, color: finish(f.n, unit(v), f.material) });
      }
      drawn.sort((a, b) => a.depth - b.depth);
      ctx.lineWidth = 0.46;
      ctx.lineJoin = 'round';
      for (const { p, color } of drawn) {
        ctx.fillStyle = color;
        ctx.strokeStyle = color;
        ctx.beginPath();
        ctx.moveTo(p[0][0], p[0][1]);
        for (let j = 1; j < p.length; j++) ctx.lineTo(p[j][0], p[j][1]);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }
    // The narrow mark is on the physical plinth; it disappears naturally when turned away.
    const normal = [0, 0, 1],
      v = unit(sub(eye, [0, 0.4, 0.605])),
      front = dot(v, normal);
    if (front > 0.45) {
      const a = project([-0.32, 0.346, 0.596]),
        b = project([0.32, 0.346, 0.596]),
        top = project([-0.32, 0.467, 0.596]);
      ctx.save();
      ctx.globalAlpha = clamp((front - 0.45) * 2.2);
      ctx.transform(
        (b[0] - a[0]) / 124,
        (b[1] - a[1]) / 124,
        (a[0] - top[0]) / 20,
        (a[1] - top[1]) / 20,
        a[0],
        a[1]
      );
      ctx.fillStyle = '#d7cbb0';
      ctx.font = '700 15px Arial,sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('I S K E R   C U P', 62, -3);
      ctx.restore();
    }
    if (transition || yawMotion) schedule();
  }
  const observer = new ResizeObserver(schedule);
  observer.observe(screen);
  schedule();
  return () => {
    dead = true;
    observer.disconnect();
    if (frame) cancelAnimationFrame(frame);
    metal?.release();
    scene.remove();
  };
}
