import { heightScale, smooth, sat, turn } from './footwork.js';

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
function torso(sides, low, chevrons = false) {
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
    if (chevrons) return CLOTH;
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
function clothPrint(mesh, low, wide = false, chevrons = false) {
  const print = new Part();
  const { shape, indices, materials } = mesh;
  function onCloth(a, b, t) {
    const normal = unit([0, 1, 2].map(k => mix(shape[a + 3 + k], shape[b + 3 + k], t)));
    const point = normal.map((n, k) => mix(shape[a + k], shape[b + k], t) + .002 * n);
    return [point, normal];
  }
  const stitch = (a, b, t) => print.vertex(...onCloth(a, b, t));
  // Each fabric panel consists of two triangles with corners ordered around the garment.
  for (let i = 0; i < materials.length - 1; i += 2) {
    const material = materials[i];
    const offset = i * 3;
    const a = indices[offset] * 6, b = indices[offset + 1] * 6;
    const c = indices[offset + 2] * 6, d = indices[offset + 5] * 6;
    const height = (shape[c + 2] + shape[d + 2] - shape[a + 2] - shape[b + 2]) * .5;
    if (height < .009) continue;
    if (chevrons) {
      // The blue jersey breaks its yellow side tapes into diagonal bars under the arms.
      const edge = Math.abs(shape[a+1]) > Math.abs(shape[b+1]);
      if (material !== CLOTH || Math.abs(shape[edge ? a+4 : b+4]) < .98) continue;
      const span = low ? .42 : .73;
      const left = edge ? .01 : .99, right = edge ? span : 1 - span;
      const bands = height > .18 ? 3 : height > .11 ? 2 : 1;
      for (let j = 0; j < bands; j++) {
        const at = (x, y) => {
          const [pa, normal] = onCloth(a, b, x);
          const [pb] = onCloth(d, c, x);
          return print.vertex(mixPoint(pa, pb, (j+y)/bands), normal);
        };
        print.quad(at(left,.38), at(right,.02), at(right,.62), at(left,.98), PIPING);
      }
      continue;
    }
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

// A small shield and ball read at court scale. The sample only has numbers on the back.
function kursayBadge() {
  const p = new Part();
  const point = (r, h, layer) => p.vertex(
    [.165 - 1.45*r*r + layer*.002, r, h], [1, 0, 0]);
  for (const [layer, paint] of [PIPING, INK].entries()) {
    const w = .101 - layer*.013, top = .388 - layer*.011;
    p.quad(point(-w,top,layer),point(w,top,layer),point(.71*w,.266,layer),point(-.71*w,.266,layer),paint);
    p.triangle(point(-.71*w,.266,layer),point(.71*w,.266,layer),point(0,.205+.014*layer,layer),paint);
  }
  for (const side of [-1,1])
    p.quad(point(0,.318,3),point(side*.075,.318,3),point(side*.065,.281,3),point(0,.281,3),MARK);
  ellipsoid(p,[.169,0,.37],[.007,.046,.046],8,4,MARK);
  return p.finish();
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
  const blueVest = torso(bodySides, low, true);
  const arm = low ? [
    [-.026,0,.064,.063],[.072,-.006,.086,.076],[.318,0,.050,.048],
  ] : [
    [-.05,0,.043,.047],[.010,-.002,.08,.079],[.074,-.007,.088,.077],
    [.161,.008,.077,.069],[.232,.006,.064,.057],[.318,0,.05,.047],
  ];
  const forearm = [[-.032,0,.054,.048],[.054,.009,.063,.054],[.154,.005,.052,.041],[.274,0,.033,.030]];
  const hand = [[-.014,0,.033,.028],[.034,.003,.047,.032],[.089,.009,.045,.029],[.128,.008,.018,.014]];
  const shin = [
    [-.025,0,.066,.056],[.064,-.002,.068,.060],[.135,-.014,.074,.061],[.247,-.006,.049,.044],
    [.25,-.006,.053,.048],[.268,-.005,.052,.047],[.28,-.003,.049,.044],[.450,0,.037,.035],
  ];
  return {
    torso: vest, jerseyPrint: clothPrint(vest, low),
    blueVest, sideBars: clothPrint(blueVest, low, false, true),
    crest: kursayBadge(),
    stripedVest: clothPrint(vest, low, true), stripedShorts: clothPrint(shorts, low, true),
    splashVest: splashPrint(vest, false), splashShorts: splashPrint(shorts, true),
    goldVest: goldHem(vest, .205, .025), shoulders: shoulderOrnament(vest),
    band: segment([[.797,.018,.116,.104],[.835,.015,.121,.108],[.844,.015,.121,.108]],bodySides,
      i=>i===0 ? SOCK : PIPING),
    topknot: segment([[.86,-.058,.049,.055],[.927,-.068,.081,.076],[.976,-.071,.059,.061]],sides,HAIR,'top'),
    tape: segment([[.204,0,.05,.042],[.254,0,.042,.038]],sides,SOCK),
    bicepSleeve: segment([[.139,0,.084,.077],[.166,.007,.081,.073],[.26,.005,.067,.061],
      [.34,0,.062,.056]],sides,i=>i===0 ? PIPING : UPPER,true),
    armSleeve: segment([[-.033,0,.057,.052],[.06,.008,.07,.063],[.236,0,.046,.041],
      [.261,0,.042,.038]],sides,i=>i===2 ? PIPING : UPPER,true),
    kneeSleeve: segment([[.323,0,.091,.081],[.342,0,.089,.078],[.475,0,.074,.068],
      [.51,0,.06,.058]],sides,i=>i===0 ? PIPING : INK,true),
    calfSleeve: segment([[-.04,0,.07,.065],[.053,0,.077,.07],[.13,-.012,.084,.071],
      [.163,-.011,.08,.067]],sides,INK,true),
    heads: [0,1,2].map((style)=>head(low ? 7 : 12,style,low)),
    hips: segment(low ? [[-.07,0,.122,.17],[.012,0,.142,.179],[.035,0,.137,.177]] :
      [[-.08,0,.117,.17],[-.046,-.003,.131,.178],[.004,0,.142,.179],[.035,0,.137,.177]], bodySides,
      (i)=>i===(low?1:2) ? PANEL : CLOTH),
    upperArm: segment(arm,sides,SKIN,true),
    forearm: segment(low ? [forearm[0],forearm[1],forearm[3]] : forearm,sides,SKIN,true),
    hand: segment(low ? [hand[0],hand[1],hand[3]] : hand, low ? 4 : 8, SKIN,low ? 'top' : true),
    thigh: segment([[.241,.005,.094,.084],[.417,0,.063,.059],[.472,0,.060,.057]],low ? 4 : sides,SKIN,true),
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
function numerals(number, backOnly = false) {
  const p = new Part();
  const caption = number === '#' ? '#' : String(number).replace(/[^0-9]/g,'').slice(0,2);
  const width = caption.length === 1 ? .128 : .096, height = .185;
  for (const face of backOnly ? [-1] : [-1,1]) {
    const front = face === 1, baseH = front ? .201 : .211;
    const vertex = (u,v,i) => {
      const r = (u - .5 - (caption.length - 1) * .56 + i * 1.12) * width * face;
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
        const nx=-dy/len*.014/width, ny=dx/len*.014/height;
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
      ribbon.push([-1,1].map(side=>part.vertex(n.map((v,k)=>v*(ballRadius+.0008)+side*.0065*width[k]),n)));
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
    index%4===2 ? rgb('#424348') : rgb('#e7e6dc'), rgb('#ff752c'),rgb('#3b2019'),ink ? rgb(ink) : emblem,
    stripe ? rgb(stripe) : panel, rgb('#20354a')];
  if (scrollwork) {
    palette[BROCADE] = tone(panel, binding, .72);
    for (let i = 0; i < hemShades; i++) palette[HEM + i] = tone(panel, binding, i / (hemShades - 1));
  }
  return palette;
}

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
// Layer the gestures over a running pose. Incoming hands meet the ball at arm's
// length, yield on reception and stay extended briefly after the ball has gone.
function armTargets(p, side, speed, torso, ballLocal) {
  const right=side===1;
  const shoulder=transform(torso,0,side*.219,.516);
  const wave=Math.sin(p.rhythm+side*.92);
  const swing=-side*Math.sin(p.stride)*speed;
  let wrist=[shoulder[0]+.135+.35*swing,side*(.292-.025*swing),shoulder[2]-.419+.20*speed+.14*swing];
  let handDirection=[.062+.041*speed,-side*.017,-.088+.12*speed+.058*swing];
  let bend=[-1,side*.34,-.57];
  function pose(weight, goal, palm, pole) {
    if (!weight) return;
    wrist=mixPoint(wrist,goal,weight);
    handDirection=mixPoint(handDirection,palm,weight);
    bend=mixPoint(bend,pole,weight);
  }
  // Hands are staggered, with one in the passing lane and one pressuring the dribble.
  const lead=side*(p.index%2 ? -1 : 1);
  pose(p.guard,[shoulder[0]+.22+lead*.086+.06*wave,side*(.585+.067*wave),
    shoulder[2]+.06*wave+lead*(.07+.19*p.pressure)-.08+.09*p.pressure],
    [.084,side*.078,.03+lead*.057],[-.64,side*.66,-.81]);
  pose(p.ready*.68,[.34,side*.27,1.15+side*.073+.04*wave],
    [.104,-side*.026,.023],[-.6,side*.48,-.82]);
  pose(p.screen,[.215,side*.053,1.26-side*.045],[.023,-side*.103,.025],[-.54,side*.57,-.83]);
  if (side===(p.index%2 ? -1 : 1))
    pose(p.call,[.31,side*.405,1.86+.075*wave],[.024,side*.008,.125],[-.68,side*.62,-.21]);
  pose(p.contest,[.275,side*(right ? .22 : .39),right ? 2.09 : 1.87],
    [.034,-side*.02,.124],[-.59,side*.54,-.36]);

  // Use the same anatomical references on either side of every ball contact.
  const receive=p.catch || p.pass || p.rebound;
  if (receive) {
    const high=p.overhead || p.rebound;
    const depth=p.rebound ? .34 : p.overhead ? .46 : p.pass ? .69 : .59;
    const h=p.rebound ? 2.10 : p.overhead ? 1.99 : p.pass ? 1.44 : 1.39;
    pose(receive,[depth-.083,side*.13,h-.04],
      high ? [.063,-side*.015,.11] : [.112,-side*.02,.035],[-.57,side*.57,-.84]);
  }
  if (p.hold && ballLocal) {
    const [f,r,h]=ballLocal;
    const high=smooth((h-1.55)/.46);
    pose(1,[f-.084,r+side*.134,h-.043],
      [.112-.055*high,-side*.015,.035+.078*high],[-.57,side*.57,-.84]);
    const dribble=Math.abs(p.hand)+p.cross*(1-Math.abs(p.hand));
    // The free elbow shields the ball. The palm follows the top of the bounce
    // only until the ball leaves reach, then recovers for the next bounce.
    pose(dribble,[.31+.085*wave,side*.431,1.23+.054*wave],
      [.084,side*.059,-.041],[-.71,side*.59,-.5]);
    pose(sat(p.hand*side+.44*p.cross),
      [f-.074,r,Math.max(.79,h+.164)+.042*p.bounce],[.11,side*.01,-.038-.073*p.bounce],
      [-.91,side*.46,-.23]);
  }
  if (p.shoot) {
    const follow=p.follow || 0;
    const set=p.hold && ballLocal ? ballLocal : (p.finish ? [.49,.19,2.16] : [.388,.13,2.18]);
    if (right) {
      pose(p.shoot,[set[0]-.116+.096*follow,set[1]+.018,set[2]-.129+.037*follow],
        [.077+.04*follow,-.012,.081-.164*follow],[.20,.31,-.97]);
    } else {
      const guide=p.finish ? .71 : .24*follow;
      pose(p.shoot,mixPoint([set[0]-.058,set[1]-.15,set[2]-.065],[.33,-.39,1.42],guide),
        [.062,.028,.105],[-.41,-.62,-.79]);
    }
  }
  const reach=difference(wrist,shoulder), len=Math.hypot(...reach);
  if (len>.59) wrist=shoulder.map((n,i)=>n+reach[i]*.59/len);
  const elbow=middleJoint(shoulder,wrist,.318,.277,bend);
  const palm=unit(handDirection);
  return {shoulder,elbow,wrist,fingertips:wrist.map((n,i)=>n+palm[i]*.134)};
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
    const printKey = team.chevrons ? 'back-' + number : number;
    if (!digits.has(printKey)) digits.set(printKey,numerals(number, team.chevrons));
    originX=p.x; originZ=p.z; originH=.034+Math.max(0,p.jump||0);
    cos=Math.cos(p.heading);sin=Math.sin(p.heading);
    scale=heightScale[index];breadth=builds[index];
    const phase=p.stride, speed=smooth(p.speed/4.45)*(1-p.plant);
    const drive=Math.abs(p.hand || 0)+(p.cross || 0)*(1-Math.abs(p.hand || 0));
    const guard=p.guard*(1-p.plant);
    const action=p.load+.79*p.absorb;
    const bounce=Math.cos(phase*2)*.034*speed;
    const rock=.023*Math.sin(p.rhythm)+.029*Math.cos(phase);
    const lean=.048+.156*speed+.16*guard+.102*drive+.20*action+.033*p.ready-.08*p.lift;
    const twist=-.15*Math.sin(phase)*speed-.14*p.sight-.053*p.yawRate+.095*(p.hand||0);
    const sink=.034+.127*guard+.069*drive+.173*action+.049*p.ready+.041*p.pressure+
      .056*(p.cross||0)+.026*(p.bounce||0);
    const pelvis=[-.024-.067*guard-.068*action,rock*(.52+guard)-.009*p.yawRate+.044*(p.hand||0),
      .993-sink-bounce+.01*Math.sin(p.rhythm)+.035*p.lift];
    const local=(x,z,h) => [
      ((x-p.x)*cos+(z-p.z)*sin)/scale,
      ((x-p.x)*sin-(z-p.z)*cos)/(scale*breadth),
      (h-originH)/scale,
    ];
    const ankles=p.feet.map(({x,z,lift})=>local(x,z,originH+.101*scale+lift));
    // Limit hip height when reaching during a cut so the shin cannot stretch.
    for (let i=0;i<2;i++) {
      const [f,r,h]=ankles[i], across=r-pelvis[1]-(i ? .108 : -.108);
      const span=.918**2-(f-pelvis[0])**2-across**2;
      pelvis[2]=Math.min(pelvis[2],h+.021+Math.sqrt(Math.max(.30,span)));
    }
    const torsoBasis=tiltedAt(pelvis,lean,twist);
    const ballLocal=gameBall && p.hold ? local(gameBall.x,gameBall.z,gameBall.h) : null;
    draw(models.hips,tiltedAt(pelvis,0,-.45*twist));
    const vest = team.chevrons ? models.blueVest : team.splash ? models.splashVest : scrollwork ? models.goldVest : models.torso;
    const shorts = team.splash ? models.splashShorts : scrollwork ? models.goldShorts : models.shorts;
    draw(vest,torsoBasis);
    if (stripe) draw(team.wideStripes ? models.stripedVest : models.jerseyPrint,torsoBasis);
    if (scrollwork) draw(models.shoulders,torsoBasis);
    if (team.chevrons) {
      draw(models.sideBars,torsoBasis);
      draw(models.crest,torsoBasis);
    }
    draw(digits.get(printKey),torsoBasis);
    const headBasis=tiltedAt(pelvis,lean*.28-.41*p.lookUp-.25*(p.shoot||0),-.88*p.sight-.062*p.yawRate);
    const neck=transform(torsoBasis,.016,0,.649),headNeck=transform(headBasis,.016,0,.649);
    for(let k=0;k<3;k++) headBasis[k]+=neck[k]-headNeck[k];
    draw(models.heads[index%3],headBasis);
    if (index===0 || index===7) draw(models.band,headBasis);
    if (index===3 || index===5) draw(models.topknot,headBasis);
    for (const side of [-1,1]) {
      const i=side===1 ? 1 : 0;
      const hip=[pelvis[0],pelvis[1]+side*.108,pelvis[2]-.021];
      const ankle=ankles[i], shoe=p.feet[i];
      const toeAngle=turn(shoe.yaw,p.heading);
      const knee=middleJoint(hip,ankle,.472,.451,[1,side*.16+.26*Math.sin(toeAngle),-.12]);
      const femur=bone(hip,knee,.472), tibia=bone(knee,ankle,.445);
      draw(models.thigh,femur); draw(shorts,femur);
      if (stripe) draw(team.wideStripes ? models.stripedShorts : models.shortsPrint,femur);
      draw(models.shin,tibia);
      if ((index===2 && i) || (index===4 && !i) || index===8) {
        draw(models.kneeSleeve,femur);
        draw(models.calfSleeve,tibia);
      }
      draw(models.shoe,tiltedAt(ankle,shoe.roll,toeAngle));
      const arm=armTargets(p,side,speed,torsoBasis,ballLocal);
      const upper=bone(arm.shoulder,arm.elbow,.318), lower=bone(arm.elbow,arm.wrist,.274);
      draw(models.upperArm,upper);
      draw(models.forearm,lower);
      if ((index===1 || index===6) && i || (index===4 || index===8) && !i) {
        draw(models.bicepSleeve,upper);
        draw(models.armSleeve,lower);
      } else if ((index+i)%3===0) draw(models.tape,lower);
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
