// Sculpted game pieces in metres. Model space is [forward, player's right, height].
// Each joint transforms one reusable indexed mesh; the renderer receives one triangle batch.
const TAU = Math.PI * 2;
const INK = 0, CLOTH = 1, PIPING = 2, PANEL = 3, SKIN = 4, HAIR = 5;
const SOLE = 6, UPPER = 7, SOCK = 8, LEATHER = 9, CHANNEL = 10, MARK = 11;
const PINSTRIPE = 12, SEAM = 13, BROCADE = 14, HEM = 15;
const hemShades = 12;
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const mix = (a, b, t) => a + (b - a) * t;
const mixPoint = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => {
  const length = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / length, a[1] / length, a[2] / length];
};
const difference = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

class Part {
  constructor() {
    this.shape = [];
    this.indices = [];
    this.materials = [];
  }
  vertex(point, normal) {
    this.shape.push(...point, ...normal);
    return this.shape.length / 6 - 1;
  }
  triangle(a, b, c, paint) {
    this.indices.push(a, b, c);
    this.materials.push(paint);
  }
  quad(a, b, c, d, paint) {
    this.triangle(a, b, c, paint);
    this.triangle(a, c, d, paint);
  }
  finish() {
    return {
      shape: Float32Array.from(this.shape), indices: Uint16Array.from(this.indices),
      materials: Uint8Array.from(this.materials)
    };
  }
}

// Loft contours share their vertices. A profile row is [height, forward offset,
// forward radius, lateral radius, optional lateral offset].
function contours(part, rows, sides, point, material, caps = false) {
  const rings = rows.map((row) => Array.from({ length: sides }, (_, j) => point(row, j * TAU / sides)));
  const indices = rings.map((ring, i) => ring.map((p, j) => {
    const tangent = difference(ring[(j + 1) % sides], ring[(j + sides - 1) % sides]);
    const slope = difference(rings[Math.min(i + 1, rings.length - 1)][j], rings[Math.max(i - 1, 0)][j]);
    return part.vertex(p, unit(cross(tangent, slope)));
  }));
  for (let i = 0; i < rings.length - 1; i++) {
    for (let j = 0; j < sides; j++) {
      const k = (j + 1) % sides;
      const paint = typeof material === 'number' ? material : material(i, (j + .5) * TAU / sides);
      part.quad(indices[i][j], indices[i][k], indices[i + 1][k], indices[i + 1][j], paint);
    }
  }
  if (caps) {
    for (const end of caps === 'top' ? [rings.length - 1] : [0, rings.length - 1]) {
      const top = end !== 0, ring = rings[end];
      const middle = ring.reduce((p, v) => p.map((c, k) => c + v[k] / sides), [0, 0, 0]);
      const normal = [0, 0, top ? 1 : -1];
      const centre = part.vertex(middle, normal);
      const edge = ring.map((p) => part.vertex(p, normal));
      for (let j = 0; j < sides; j++) {
        const k = (j + 1) % sides;
        const paint = typeof material === 'number' ? material : material(top ? end - 1 : 0, (j + .5) * TAU / sides);
        part.triangle(centre, edge[top ? j : k], edge[top ? k : j], paint);
      }
    }
  }
}
const ellipsePoint = ([h, f, rf, rr, r = 0], a) => [f + rf * Math.cos(a), r + rr * Math.sin(a), h];
function loft(part, rows, sides, paint, caps = false) {
  contours(part, rows, sides, ellipsePoint, paint, caps);
}
function ellipsoid(part, centre, radii, sides, levels, material) {
  const rows = Array.from({ length: levels + 1 }, (_, i) => {
    const a = -.495 * Math.PI + (i / levels) * .99 * Math.PI;
    return [centre[2] + radii[2] * Math.sin(a), centre[0], radii[0] * Math.cos(a), radii[1] * Math.cos(a), centre[1]];
  });
  loft(part, rows, sides, material);
}

// A tank top cuts down between the straps and underneath both shoulders. The small
// parts of the shoulder above those edges are skin, sharing the garment's contour.
function torso(sides, low) {
  const p = new Part();
  const cut = (a) => {
    const side = Math.abs(Math.sin(a)), front = Math.cos(a) > 0;
    if (side < .50) return (front ? .465 : .515) + side * (front ? .185 : .105);
    if (side < .82) return .565 + .009 * Math.sin((side - .5) * Math.PI / .32);
    return .563 - .164 * Math.pow((side - .82) / .18, 1.15);
  };
  const rows = [
    [.01, -.003, .144, .199], [.024, -.004, .145, .201],
    [.12, -.006, .139, .177], [.27, 0, .15, .202],
    [.35, .005, .153, .217], ['edge', 0], ['binding', 0], ['skin', 0], ['shoulder', 0], ['neck', 0],
  ];
  const contourRows = low ? rows.filter((_, i) => ![1, 2, 4, 7].includes(i)) : rows;
  const binding = contourRows.findIndex(([kind]) => kind === 'binding');
  contours(p, contourRows, sides, (row, a) => {
    if (typeof row[0] === 'number') {
      const [f, r, h] = ellipsePoint(row, a);
      const hem = row[0] < .03 ? .011 * (1 - Math.cos(a * 2)) : 0;
      return [f, r, h + hem];
    }
    const c = Math.cos(a), s = Math.sin(a);
    if (row[0] === 'neck') return [.002 + .083 * c, .081 * s, .598];
    if (row[0] === 'shoulder') return [.004 + .107 * c, .202 * s, .567 - .018 * Math.abs(s)];
    const h = cut(a) + (row[0] === 'edge' ? -.022 : row[0] === 'skin' ? .004 : 0);
    const t = (h - .35) / .24;
    return [.006 + (.155 - t * .036) * c, (.222 + .008 * Math.sin(t * Math.PI)) * s, h];
  }, (i, a) => {
    const r = Math.abs(Math.sin(a));
    // Both straps continue over the tops of the shoulders at steep camera angles.
    if (i >= binding) {
      const strap = r > .56 && (i === contourRows.length - 2 || r < .89);
      return strap ? CLOTH : SKIN;
    }
    if (i === binding - 1) return PIPING;
    if (!low && i === 0) return PANEL;
    if (r > .966) return PIPING;
    if (r > .85) return PANEL;
    return CLOTH;
  });
  loft(p, [[.571,.004,.074,.073],[.662,.027,.068,.065]], sides, SKIN);
  return p.finish();
}

function head(sides, hairStyle, low) {
  const p = new Part();
  const hairDepth = [.016, .042, .006][hairStyle];
  const rows = low ? ['chin','cheek','line','cap','tip'] :
    ['chin','jaw','cheek','temple','line','cap','crown','tip'];
  const line = rows.indexOf('line');
  contours(p, rows, sides, (row,a) => {
    const c=Math.cos(a),s=Math.sin(a);
    const hairline = .775 + .067 * Math.max(0,c) - .036 * Math.max(0,-c);
    if (row === 'chin') return [.054+.05*c,.047*s,.640];
    if (row === 'jaw') return [.045+.081*c,.070*s,.670];
    if (row === 'cheek') return [.033+.102*c,.087*s,.710];
    if (row === 'temple') return [.024+.109*c,.096*s,.723+.053*Math.max(0,c)];
    if (row === 'line') return [.015+.114*c,.099*s,hairline];
    if (row === 'cap') return [.009+(.113+hairDepth*.23)*c,(.101+hairDepth*.23)*s,.851+hairDepth*.28];
    if (row === 'crown') return [.003+.100*c,.086*s,.896+hairDepth*.65];
    return [.003+.048*c,.047*s,.925+hairDepth];
  }, (i) => i >= line ? HAIR : SKIN, low ? 'top' : true);
  if (!low) {
    for (const side of [-1, 1]) ellipsoid(p, [.012, side * .095, .771], [.023,.017,.031], 6, 3, SKIN);
    // The tip and two small planes provide a readable profile without a painted face.
    const nose = [[.133,0,.796],[.138,-.018,.756],[.160,0,.753],[.138,.018,.756],[.129,0,.741]];
    for (const ids of [[0,1,2],[0,2,3],[1,4,2],[2,4,3]]) {
      const pts = ids.map((i) => nose[i]), n = unit(cross(difference(pts[1],pts[0]),difference(pts[2],pts[0])));
      if (n[0] < 0) n.forEach((v,i) => {n[i] = -v;});
      p.triangle(...pts.map((q) => p.vertex(q,n)), SKIN);
    }
  }
  return p.finish();
}

function segment(rows, n, paint, caps = false) {
  const part = new Part();
  loft(part, rows, n, paint, caps);
  return part.finish();
}

function shoe(n, low) {
  const p = new Part();
  // A flared sole, sprung toe, padded heel and asymmetrically raised tongue.
  const rows = [
    [-.096,.064,.163,.056],[-.083,.061,.174,.067],[-.062,.06,.172,.065],
    [-.043,.071,.153,.061],[.013,.030,.105,.057],[.061,-.006,.067,.054],
  ];
  loft(p, low ? [rows[0],rows[2],rows[3],rows[5]] : rows, n, (i, a) => {
    if (i < (low ? 1 : 2)) return SOLE;
    if (i === (low ? 1 : 2) || (!low && i === 3 && Math.sin(a) > .65)) return PIPING;
    return UPPER;
  }, low ? 'top' : true);
  return p.finish();
}

function shortsLeg(n,low) {
  const rows = [
    [-.011,0,.13,.108],[.102,0,.134,.112],[.216,0,.125,.115],
    [.242,0,.126,.117],[.261,0,.122,.113],[.261,0,.077,.068],
  ];
  return segment(low ? [rows[0],rows[2],rows[4],rows[5]] : rows, n, (i, a) => {
    if (i === (low ? 1 : 2)) return PIPING;
    if (Math.abs(Math.sin(a)) > .90) return PANEL;
    return CLOTH;
  });
}

// Follow the existing fabric panels so the print bends with the torso and each shorts leg.
function clothPrint(mesh, low, wide = false) {
  const print = new Part();
  const { shape, indices, materials } = mesh;
  function stitch(a, b, t) {
    const normal = unit([0, 1, 2].map(k => mix(shape[a + 3 + k], shape[b + 3 + k], t)));
    const point = normal.map((n, k) => mix(shape[a + k], shape[b + k], t) + .002 * n);
    return print.vertex(point, normal);
  }
  // Each fabric panel consists of two triangles with corners ordered around the garment.
  for (let i = 0; i < materials.length - 1; i += 2) {
    const material = materials[i];
    const offset = i * 3;
    const a = indices[offset] * 6, b = indices[offset + 1] * 6;
    const c = indices[offset + 2] * 6, d = indices[offset + 5] * 6;
    const height = (shape[c + 2] + shape[d + 2] - shape[a + 2] - shape[b + 2]) * .5;
    if (height < .009) continue;
    if (material === CLOTH || material === PANEL) {
      if (wide) {
        // Place four green bands on each face, independent of tessellation.
        const across = Math.abs(shape[a+4] + shape[b+4]) * .5;
        if (across > .77) {
          print.quad(stitch(a,b,0), stitch(a,b,1), stitch(d,c,1), stitch(d,c,0), PINSTRIPE);
          if (height > .06) {
            const left = Math.abs(shape[a+1]) > Math.abs(shape[b+1]) ? .16 : .55;
            print.quad(stitch(a,d,left), stitch(b,c,.71-left),
              stitch(b,c,.91-left), stitch(a,d,left+.2), PIPING);
          }
        } else {
          const half = low ? .055 : .112;
          for (const centre of low ? [.24,.76] : [.5])
            print.quad(stitch(a,b,centre-half), stitch(a,b,centre+half),
              stitch(d,c,centre+half), stitch(d,c,centre-half), PINSTRIPE);
        }
        continue;
      }
      for (const centre of low ? [.5] : [.26, .74]) {
        const half = .037;
        print.quad(stitch(a, b, centre - half), stitch(a, b, centre + half),
          stitch(d, c, centre + half), stitch(d, c, centre - half), PINSTRIPE);
      }
    } else if (material === PIPING && height < .035) {
      print.quad(stitch(a, d, .16), stitch(b, c, .16), stitch(b, c, .46), stitch(a, d, .46), SEAM);
    }
  }
  return print.finish();
}

// The gold fades into the black knit at the waist and shorts hems. Cache the
// colour indices in garment space so the hem stays attached throughout a stride.
function goldHem(mesh, start, end) {
  const paint = Uint8Array.from(mesh.indices, (vertex, i) => {
    const material = mesh.materials[Math.floor(i / 3)];
    if (material !== CLOTH && material !== PANEL) return material;
    const t = clamp((mesh.shape[vertex * 6 + 2] - start) / (end - start), 0, 1);
    return t === 0 ? material : HEM + Math.round(t * t * (3 - 2 * t) * (hemShades - 1));
  });
  return { ...mesh, vertexPaint: paint };
}

// Split only the printed cloth into small facets. The splash follows the shoulder
// and the opposite hem in garment space, so its edges stay fixed as players move.
function splashPrint(mesh, shorts) {
  const part = new Part();
  const { shape, indices, materials } = mesh;
  part.shape = Array.from(shape);
  function midpoint(a, b) {
    const point = [0, 1, 2].map(k => (shape[a * 6 + k] + shape[b * 6 + k]) / 2);
    const normal = unit([3, 4, 5].map(k => shape[a * 6 + k] + shape[b * 6 + k]));
    return part.vertex(point, normal);
  }
  function patch(a, b, c) {
    const centre = k => (part.shape[a * 6 + k] + part.shape[b * 6 + k] + part.shape[c * 6 + k]) / 3;
    const across = centre(1) * Math.sign(centre(0)) / (shorts ? .115 : .215);
    const height = shorts ? 1 - centre(2) / .26 : centre(2) / .57;
    const edge = Math.abs(height - .5 + .27 * across);
    const speckle = Math.sin(a * 12.9898 + b * 78.233 + c * 11.13);
    const colour = edge + speckle * .15 > .50 || Math.abs(across) > .89 ? PIPING : CLOTH;
    part.triangle(a, b, c, colour);
  }
  for (let i = 0; i < materials.length; i++) {
    const a = indices[i * 3], b = indices[i * 3 + 1], c = indices[i * 3 + 2];
    const material = materials[i];
    if (material === SKIN || material === PIPING) {
      part.triangle(a, b, c, material === SKIN ? SKIN : CLOTH);
    } else {
      const ab = midpoint(a, b), bc = midpoint(b, c), ca = midpoint(c, a);
      patch(a, ab, ca);
      patch(ab, b, bc);
      patch(ca, bc, c);
      patch(ab, bc, ca);
    }
  }
  return part.finish();
}

// Paired horn curls fitted inside the existing chest and back panels, below the binding.
function shoulderOrnament(mesh) {
  const part = new Part(), { shape, indices, materials } = mesh;
  const curl = [[.5,.46],[.42,.55],[.36,.72],[.27,.84],[.16,.84],[.10,.75],[.12,.63],[.20,.59],[.26,.65]];
  for (let i = 0; i < materials.length; i += 2) {
    if (materials[i] !== CLOTH && materials[i] !== PANEL) continue;
    const a = indices[i * 3] * 6, b = indices[i * 3 + 1] * 6;
    const c = indices[i * 3 + 2] * 6, d = indices[i * 3 + 5] * 6;
    if (shape[a + 2] > .36 || shape[d + 2] < .43 || shape[c + 2] < .43) continue;
    function vertex(u, v) {
      const at = k => mix(mix(shape[a+k], shape[b+k], u), mix(shape[d+k], shape[c+k], u), v);
      const normal = unit([at(3), at(4), at(5)]);
      return part.vertex(normal.map((n, k) => at(k) + .0028 * n), normal);
    }
    for (const mirrored of [false, true]) {
      let prev;
      curl.forEach(([u, v], j) => {
        const before = curl[Math.max(0, j - 1)], after = curl[Math.min(curl.length - 1, j + 1)];
        const du = after[0] - before[0], dv = after[1] - before[1];
        const width = (j === curl.length - 1 ? .018 : .045) / Math.hypot(du, dv);
        const x = mirrored ? 1 - u : u, dx = (mirrored ? dv : -dv) * width;
        const pair = [vertex(x + dx, v + du * width), vertex(x - dx, v - du * width)];
        if (prev) part.quad(prev[0], prev[1], pair[1], pair[0], BROCADE);
        prev = pair;
      });
    }
  }
  return part.finish();
}

function makeParts(low) {
  const sides = low ? 5 : 10, bodySides = low ? 8 : 16;
  const vest = torso(bodySides, low), shorts = shortsLeg(sides, low);
  const arm = low ? [
    [-.026,0,.064,.063],[.072,-.006,.086,.076],[.318,0,.050,.048],
  ] : [
    [-.05,0,.043,.047],[.010,-.002,.08,.079],[.074,-.007,.088,.077],
    [.161,.008,.077,.069],[.232,.006,.064,.057],[.318,0,.05,.047],
  ];
  const forearm = [[-.022,0,.051,.046],[.054,.009,.063,.054],[.154,.005,.052,.041],[.274,0,.033,.030]];
  const hand = [[-.014,0,.033,.028],[.034,.003,.047,.032],[.089,.009,.045,.029],[.128,.008,.018,.014]];
  const shin = [
    [-.025,0,.066,.056],[.064,-.002,.068,.060],[.135,-.014,.074,.061],[.247,-.006,.049,.044],
    [.25,-.006,.053,.048],[.268,-.005,.052,.047],[.28,-.003,.049,.044],[.450,0,.037,.035],
  ];
  return {
    torso: vest, jerseyPrint: clothPrint(vest, low),
    stripedVest: clothPrint(vest, low, true), stripedShorts: clothPrint(shorts, low, true),
    splashVest: splashPrint(vest, false), splashShorts: splashPrint(shorts, true),
    goldVest: goldHem(vest, .205, .025), shoulders: shoulderOrnament(vest),
    heads: [0,1,2].map((style)=>head(low ? 7 : 12,style,low)),
    hips: segment(low ? [[-.07,0,.122,.17],[.012,0,.142,.179],[.035,0,.137,.177]] :
      [[-.08,0,.117,.17],[-.046,-.003,.131,.178],[.004,0,.142,.179],[.035,0,.137,.177]], bodySides,
      (i)=>i===(low?1:2) ? PANEL : CLOTH),
    upperArm: segment(arm,sides,SKIN),
    forearm: segment(low ? [forearm[0],forearm[1],forearm[3]] : forearm,sides,SKIN),
    hand: segment(low ? [hand[0],hand[1],hand[3]] : hand, low ? 4 : 8, SKIN,low ? 'top' : true),
    thigh: segment([[.241,.005,.094,.084],[.417,0,.063,.059],[.472,0,.060,.057]],low ? 4 : sides,SKIN),
    shorts, shortsPrint: clothPrint(shorts, low), goldShorts: goldHem(shorts, .13, .25),
    shin: segment(low ? [shin[0],shin[2],shin[4],shin[7]] : shin,low ? 4 : sides,
      (i) => low ? i===2 ? SOCK : SKIN : i<4 ? SKIN : i===5 ? PIPING : SOCK),
    shoe: shoe(low ? 6 : 11, low)
  };
}

const strokes = [
  [[.18,.04],[.83,.04]], [[.85,.05],[.84,.48]], [[.84,.48],[.83,.94]],
  [[.83,.96],[.16,.96]], [[.15,.95],[.16,.51]], [[.16,.51],[.17,.05]], [[.16,.50],[.84,.50]],
];
const digitLines = ['012345','12','01643','01623','5612','05623','056432','012','0123456','012356'];
function numerals(number) {
  const p = new Part();
  const caption = number === '#' ? '#' : String(number).replace(/[^0-9]/g,'').slice(0,2);
  const width = caption.length === 1 ? .116 : .087, height = .162;
  for (const face of [-1,1]) {
    const front = face === 1, baseH = front ? .243 : .250;
    const vertex = (u,v,i) => {
      const r = (.5 - u + (caption.length - 1) * .56 - i * 1.12) * width * face;
      const h = baseH + (1-v)*height;
      const depth = (h < .35 ? .156 : .148) * Math.sqrt(Math.max(.1,1-(r/.222)**2));
      return p.vertex([.004 + face * (depth + .008),r,h],[face,0,0]);
    };
    for (let i = 0; i < caption.length; i++) {
      const d = caption[i];
      const lines = d === '#' ? [
        [[.41,.04],[.23,.96]], [[.77,.04],[.59,.96]],
        [[.12,.34],[.96,.34]], [[.04,.66],[.88,.66]],
      ] : d === '1' ? [[[.32,.20],[.66,.04]],[[.66,.04],[.66,.95]],[[.31,.95],[.89,.95]]]
        : [...digitLines[d]].map((s)=>strokes[+s]);
      for (const [[ax,ay],[bx,by]] of lines) {
        // Joined strokes have flat, athletic block terminals rather than a segmented clock face.
        const dx=(bx-ax)*width, dy=(by-ay)*height, len=Math.hypot(dx,dy);
        const nx=-dy/len*.011/width, ny=dx/len*.011/height;
        const ex=dx/len*.006/width, ey=dy/len*.006/height;
        p.quad(vertex(ax-ex+nx,ay-ey+ny,i),vertex(bx+ex+nx,by+ey+ny,i),
          vertex(bx+ex-nx,by+ey-ny,i),vertex(ax-ex-nx,ay-ey-ny,i),MARK);
      }
    }
  }
  return p.finish();
}

const ballRadius = .132;
function basketball(low) {
  const part = new Part();
  ellipsoid(part, [0,0,0], [ballRadius,ballRadius,ballRadius], low ? 10 : 18, low ? 5 : 10, LEATHER);
  const segments = low ? 16 : 34;
  const channels = [
    a=>[Math.cos(a),Math.sin(a),0], a=>[0,Math.cos(a),Math.sin(a)],
    ...[-1,1].map(sign => a => {
      const latitude = sign * (.25 + .44 * (Math.sin(a)**2));
      const k = Math.sqrt(1-latitude**2);
      return [k*Math.cos(a),latitude,k*Math.sin(a)];
    })
  ];
  for (const curve of channels) {
    const ribbon = [];
    for (let i=0; i<segments; i++) {
      const a=i/segments*TAU, n=curve(a);
      const tangent = unit(difference(curve(a+.002),curve(a-.002))), width = unit(cross(n,tangent));
      ribbon.push([-1,1].map(side=>part.vertex(n.map((v,k)=>v*(ballRadius+.0008)+side*.0038*width[k]),n)));
    }
    for (let i=0;i<segments;i++) {
      const j=(i+1)%segments;
      part.quad(ribbon[i][0],ribbon[j][0],ribbon[j][1],ribbon[i][1],CHANNEL);
    }
  }
  return part.finish();
}

const skins = ['#ac775a','#d3a27f','#8e604a','#be8869','#a76d54','#be9479','#94684f','#d5a081','#986448','#bb8166'];
const hair = ['#352a27','#302522','#252527','#403029','#262422','#392c25','#262223','#362823','#282528','#2c2724'];
const heights = [.965,.985,1.008,1.025,1.052,.977,.992,1.015,1.039,1.057];
const builds = [.97,1.01,.98,1.045,1.08,.99,.96,1.045,1.025,1.08];
const fallback = {body:'#155e58',trim:'#f3deaa',numbers:[4,7,11,22,34]};
const rgb = (hex) => [1,3,5].map((i)=>parseInt(hex.slice(i,i+2),16)/255);
const hexColor = (value, other) => /^#[a-f\d]{6}$/i.test(value || '') ? value : other;
const tone = (a,b,t) => a.map((c,i)=>mix(c,b[i],t));
const brightness = (c) => .2126*c[0]+.7152*c[1]+.0722*c[2];
function outfit(index, body, trim, stripe, ink, scrollwork) {
  const panel = rgb(body), binding = rgb(trim), dark = rgb('#17262b'), pale = rgb('#fff2d5');
  const emblem = Math.abs(brightness(panel)-brightness(binding))>.36 ? binding : brightness(panel)>.48 ? dark : pale;
  const palette = [dark, panel, binding, stripe ? tone(panel,binding,.12) : tone(panel,dark,.52),rgb(skins[index]),rgb(hair[index]),
    rgb('#ebe9dd'), index%3===1 ? rgb('#dfded2') : tone(dark,panel,.17),
    index%4===2 ? rgb('#424348') : rgb('#e7e6dc'), rgb('#e77e35'),rgb('#442d26'),ink ? rgb(ink) : emblem,
    stripe ? rgb(stripe) : panel, rgb('#20354a')];
  if (scrollwork) {
    palette[BROCADE] = tone(panel, binding, .72);
    for (let i = 0; i < hemShades; i++) palette[HEM + i] = tone(panel, binding, i / (hemShades - 1));
  }
  return palette;
}

const identityAt = (f,r,h) => [f,r,h,1,0,0,0,1,0,0,0,1];
function tiltedAt(point, lean, twist = 0) {
  const ca=Math.cos(lean),sa=Math.sin(lean),ct=Math.cos(twist),st=Math.sin(twist);
  return [...point, ct*ca,st*ca,-sa, -st,ct,0, ct*sa,st*sa,ca];
}
function transform(p, f, r, h) {
  return [p[0]+p[3]*f+p[6]*r+p[9]*h, p[1]+p[4]*f+p[7]*r+p[10]*h, p[2]+p[5]*f+p[8]*r+p[11]*h];
}
// Project the bend direction onto the plane perpendicular to the limb. The feet
// stay at their ground contact points while the pelvis sinks into a defensive stance.
function middleJoint(start, end, proximal, distal, bend) {
  const d=difference(end,start), gap=Math.hypot(...d) || .001, axis=d.map(n=>n/gap);
  const l=clamp(gap,Math.abs(proximal-distal)+.001,proximal+distal-.001);
  const along=(proximal*proximal-distal*distal+l*l)/(2*l);
  const out=Math.sqrt(Math.max(0,proximal*proximal-along*along));
  const dot=bend[0]*axis[0]+bend[1]*axis[1]+bend[2]*axis[2];
  const pole=unit(bend.map((n,i)=>n-dot*axis[i]));
  return start.map((n,i)=>n+axis[i]*along+pole[i]*out);
}
function bone(start, end, length) {
  const d=difference(end,start), axis=unit(d);
  // Cross with the fore/aft axis for limbs extended sideways.
  const reference=Math.abs(axis[1])>.93?[0,0,1]:[0,1,0];
  const across=unit(cross(axis,reference)), side=unit(cross(across,axis));
  return [...start,...across,...side,d[0]/length,d[1]/length,d[2]/length];
}
function armTargets(p, side, phase, speed, torso, ballLocal) {
  const right=side===1, a=clamp(p.action || 0,0,1);
  const shoulder=transform(torso,0,side*.220,.526);
  let wrist = [shoulder[0]+.074+speed*.276*Math.sin(phase),side*(.255+.056*speed),shoulder[2]-.371+.116*speed*Math.sin(phase)];
  let handDirection = [.077,side*.008,-.082];
  let bend = [-.80,side*.35,-.28];
  if (p.stance==='guard') {
    wrist=[shoulder[0]+.155,side*(.41+.236*(.42+.58*a)),shoulder[2]-.155+.09*Math.cos(phase)];
    handDirection=[.081,side*.072,.012]; bend=[-.35,side*.78,-.45];
  } else if (p.stance==='dribble') {
    if (right) {
      const nearby=ballLocal && Math.hypot(ballLocal[0],ballLocal[1])<.88 && ballLocal[2]<1.58;
      const grip=nearby?[clamp(ballLocal[0]-.035,.04,.45),clamp(ballLocal[1],.19,.46),clamp(ballLocal[2]+.186,.76,1.31)] : [.26,.332,1.08];
      wrist=mixPoint(wrist,grip,.87);
      handDirection=[.048,.015,-.117]; bend=[-.65,.41,-.23];
    } else {
      wrist[0]+=.085; wrist[1]-=.040;
    }
  } else if (p.stance==='pass' || p.stance==='catch') {
    const reach=p.stance==='pass'?a:1-a*.64;
    wrist=[shoulder[0]+.209+.356*reach,side*(.139+.019*reach),shoulder[2]-.12+.114*reach];
    handDirection=[.122,-side*.009,.009]; bend=[-.45,side*.55,-.72];
  } else if (p.stance==='shoot') {
    if (right) {
      wrist=[shoulder[0]+.21+.085*a,side*(.16-.035*a),shoulder[2]+.138+.358*a];
      handDirection=mixPoint([.064,-.014,.096],[.110,-.014,-.065],a);
      bend=[.08,side*.56,-.89];
    } else {
      wrist=[shoulder[0]+.22+.024*a,-.118-.095*a,shoulder[2]+.145+.18*a];
      handDirection=[.093,.013,.062]; bend=[-.38,-.48,-.68];
    }
  } else if (p.stance==='rebound') {
    wrist=[shoulder[0]+.128,side*(.30+.08*a),shoulder[2]+.11+.40*a];
    handDirection=[.04,side*.012,.12]; bend=[-.66,side*.68,-.21];
  }
  if (ballLocal && p.stance !== 'dribble' && ballLocal[0] > -.09 && ballLocal[0] < .74 &&
      Math.abs(ballLocal[1]) < .48 && ballLocal[2] > 1.06 && ballLocal[2] < 2.27) {
    // Keep the palm on the near hemisphere as the catch becomes a pass or a shot.
    const high=ballLocal[2]>1.64;
    const grip=[ballLocal[0]-(high?.037:.085),ballLocal[1]+side*(high?.103:.122),ballLocal[2]-(high?.123:.058)];
    const proximity=clamp((.77-ballLocal[0])/.23,0,1);
    wrist=mixPoint(wrist,grip,proximity);
    if (!high) handDirection=[.098,-side*.034,.043];
  }
  const reach=difference(wrist,shoulder), len=Math.hypot(...reach);
  if (len>.59) wrist=shoulder.map((n,i)=>n+reach[i]*.59/len);
  const elbow=middleJoint(shoulder,wrist,.318,.277,bend);
  return {shoulder,elbow,wrist,fingertips:wrist.map((n,i)=>n+handDirection[i])};
}

export function createAthleteMesh(lowDetail = false) {
  const models = makeParts(lowDetail), ballModel=basketball(lowDetail);
  const digits = new Map(), kits = [], ballPaint=outfit(0,fallback.body,fallback.trim);
  let localVertices = new Float32Array(2304);
  let storage = new Float32Array((lowDetail?10000:23000)*18), offset=0;
  const output = {vertices: storage.subarray(0,0),count:0};
  let originX,originZ,originH,cos,sin,scale,breadth,palette;
  function draw(part,m) {
    const xyz=part.shape, indices=part.indices, paints=part.materials;
    const required=offset+indices.length*6;
    if (required>storage.length) {
      const grown=new Float32Array(Math.max(required,storage.length*2));
      grown.set(storage.subarray(0,offset)); storage=grown;
    }
    if (xyz.length/6*4>localVertices.length) localVertices=new Float32Array(xyz.length/6*4);
    const sx=sin*breadth, sz=-cos*breadth;
    const x=originX+scale*(cos*m[0]+sx*m[1]), z=originZ+scale*(sin*m[0]+sz*m[1]), h=originH+scale*m[2];
    const x0=cos*m[3]+sx*m[4], z0=sin*m[3]+sz*m[4], h0=m[5];
    const x1=cos*m[6]+sx*m[7], z1=sin*m[6]+sz*m[7], h1=m[8];
    const x2=cos*m[9]+sx*m[10],z2=sin*m[9]+sz*m[10],h2=m[11];
    const k0=-.43*x0+.36*z0+.83*h0, k1=-.43*x1+.36*z1+.83*h1, k2=-.43*x2+.36*z2+.83*h2;
    for(let i=0,j=0;i<xyz.length;i+=6,j+=4) {
      const f=xyz[i],r=xyz[i+1],up=xyz[i+2];
      localVertices[j]=x+scale*(x0*f+x1*r+x2*up);
      localVertices[j+1]=z+scale*(z0*f+z1*r+z2*up);
      localVertices[j+2]=h+scale*(h0*f+h1*r+h2*up);
      const key=xyz[i+3]*k0+xyz[i+4]*k1+xyz[i+5]*k2;
      localVertices[j+3]=.78 + .26*Math.max(0,key)+.07*Math.min(0,key);
    }
    for(let i=0,t=0;i<indices.length;t++) {
      const flat=palette[paints[t]];
      for(let k=0;k<3;k++,i++) {
        const col=part.vertexPaint ? palette[part.vertexPaint[i]] : flat;
        const vi=indices[i]*4, light=localVertices[vi+3];
        storage[offset++]=localVertices[vi]; storage[offset++]=localVertices[vi+1]; storage[offset++]=localVertices[vi+2];
        storage[offset++]=col[0]*light; storage[offset++]=col[1]*light; storage[offset++]=col[2]*light;
      }
    }
  }

  function athlete(p, uni, gameBall) {
    const index=p.index, team=uni || fallback;
    const body=hexColor(team.body,fallback.body),trim=hexColor(team.trim,fallback.trim);
    const stripe=hexColor(team.stripe,null), ink=hexColor(team.ink,null), scrollwork=Boolean(team.scrollwork);
    const previous=kits[index];
    if (!previous || previous.body!==body || previous.trim!==trim || previous.stripe!==stripe ||
        previous.ink!==ink || previous.scrollwork!==scrollwork)
      kits[index]={body,trim,stripe,ink,scrollwork,paint:outfit(index,body,trim,stripe,ink,scrollwork)};
    palette=kits[index].paint;
    const number=String(team.numbers?.[index%5] ?? fallback.numbers[index%5]);
    if (!digits.has(number)) digits.set(number,numerals(number));
    originX=p.x; originZ=p.z; originH=.034+Math.max(0,p.jump||0);
    cos=Math.cos(p.heading);sin=Math.sin(p.heading);
    scale=heights[index];breadth=builds[index];
    const phase=p.stride, speed=clamp(p.speed/3.9,0,1);
    const guard=p.stance==='guard'?1:0, dribble=p.stance==='dribble'?1:0;
    const sink=.122*guard+.069*dribble+(p.stance==='shoot'?(1-p.action)*.076:0);
    const pelvis=[-.015-.033*guard,.021*Math.sin(phase)*speed,.979-sink+(.035*Math.abs(Math.sin(phase))-.02)*speed];
    const lean=.053+.109*speed+.101*guard+.057*dribble;
    const torsoBasis=tiltedAt(pelvis,lean,.069*Math.sin(phase)*speed);
    const ballLocal=gameBall && p.stance!=='run' && p.stance!=='guard' ? [
      ((gameBall.x-p.x)*cos+(gameBall.z-p.z)*sin)/scale,
      ((gameBall.x-p.x)*sin-(gameBall.z-p.z)*cos)/(scale*breadth),
      (gameBall.h-originH)/scale,
    ] : null;
    draw(models.hips,identityAt(...pelvis));
    const vest = team.splash ? models.splashVest : scrollwork ? models.goldVest : models.torso;
    const shorts = team.splash ? models.splashShorts : scrollwork ? models.goldShorts : models.shorts;
    draw(vest,torsoBasis);
    if (stripe) draw(team.wideStripes ? models.stripedVest : models.jerseyPrint,torsoBasis);
    if (scrollwork) draw(models.shoulders,torsoBasis);
    draw(digits.get(number),torsoBasis);
    // The neck counters the trunk's lean: the head continues looking across the floor.
    const headBasis=tiltedAt(pelvis,lean*.42,.075*Math.sin(phase)*speed);
    const neck=transform(torsoBasis,.016,0,.649),headNeck=transform(headBasis,.016,0,.649);
    for(let k=0;k<3;k++) headBasis[k]+=neck[k]-headNeck[k];
    draw(models.heads[index%3],headBasis);
    const velocity = Math.hypot(p.vx || 0, p.vz || 0);
    const advance = velocity > .02 ? (p.vx * cos + p.vz * sin) / velocity : 1;
    const sideways = velocity > .02 ? (p.vx * sin - p.vz * cos) / velocity : 0;
    const stepLength = (1.48 + Math.min(.87, p.speed * .20)) * clamp(p.speed / .85, 0, 1);
    const contact = .49 - .075 * speed;
    for (const side of [-1, 1]) {
      const gait = phase + (side === 1 ? Math.PI : 0);
      const u = (gait / TAU + 1) % 1;
      const flight = clamp((u - contact) / (1 - contact), 0, 1);
      const lift = Math.sin(Math.PI * flight);
      // During stance the shoe travels backwards relative to the pelvis. Its world
      // motion nearly cancels the player's travel, including shuffles and backpedals.
      const step = u < contact
        ? (.5 * contact - u) * stepLength
        : stepLength * (contact * (flight * flight * (3 - 2 * flight) - .5)
          - (1 - contact) * flight * (1 - flight) * (1 - 2 * flight));
      const hip = [pelvis[0], pelvis[1] + side * .108, pelvis[2] - .021];
      const footF = .015 + advance * step + (1 - speed) * side * (guard ? .108 : .064);
      const footR = side * (.136 + .105 * guard) + clamp(sideways * step, -.176, .176);
      const ankle = [footF, footR, .102 + speed * (guard ? .095 : .212) * lift * lift];
      const knee=middleJoint(hip,ankle,.472,.451,[1,side*.115,-.12]);
      const femur=bone(hip,knee,.472), tibia=bone(knee,ankle,.445);
      draw(models.thigh,femur); draw(shorts,femur);
      if (stripe) draw(team.wideStripes ? models.stripedShorts : models.shortsPrint,femur);
      draw(models.shin,tibia);
      const toeRoll = speed * lift * (.30 - .55 * flight);
      draw(models.shoe,tiltedAt(ankle,toeRoll,side*(.085+.105*guard)));
      const arm=armTargets(p,side,phase+(side===1?0:Math.PI),speed,torsoBasis,ballLocal);
      draw(models.upperArm,bone(arm.shoulder,arm.elbow,.318));
      draw(models.forearm,bone(arm.elbow,arm.wrist,.274));
      draw(models.hand,bone(arm.wrist,arm.fingertips,.129));
    }
  }
  return {
    update(frame, uniforms) {
      offset=0;
      for(const player of frame.players) athlete(player,uniforms?.[player.index<5?0:1],frame.ball);
      if(frame.ball) {
        const b=frame.ball;
        originX=b.x;originZ=b.z;originH=b.h;
        cos=.840;sin=.543;scale=1;breadth=1;palette=ballPaint;
        draw(ballModel,tiltedAt([0,0,0],b.spin || 0,.31));
      }
      if(output.vertices.buffer!==storage.buffer || output.vertices.length!==offset)
        output.vertices=storage.subarray(0,offset);
      output.count=offset/6;
      return output;
    }
  };
}
