// Architectural linework is drawn directly on the section: it stays registered at any yaw or pitch.
const ink = '#383832';
const pencil = '#6b6a60';
const rubbing = '#a5a195';
const surface = '#e9e5d9';
const ivory = '#f7f4ea';

function clippedCorners(x0, z0, x1, z1, cut, y) {
  return [
    [x0 + cut, z0, y], [x1 - cut, z0, y], [x1, z0 + cut, y], [x1, z1 - cut, y],
    [x1 - cut, z1, y], [x0 + cut, z1, y], [x0, z1 - cut, y], [x0, z0 + cut, y],
  ];
}

export function drawDraftStructure({ face, line, box, beam, quad, texture, identity, endStand }) {
  // Strokes crossing a rectangular panel are clipped in its own metre coordinates.
  function hatch(width, height, point, spacing, slope, color, weight, sortAnchor) {
    const fall = Math.abs(slope) * height;
    for (let mark = spacing / 2; mark < width + fall; mark += spacing) {
      const y0 = Math.max(0, (mark - width) / Math.abs(slope));
      const y1 = Math.min(height, mark / Math.abs(slope));
      if (y1 - y0 < .065) continue;
      const x = (y) => slope > 0 ? width - mark + slope * y : mark + slope * y;
      line([point(x(y0), y0), point(x(y1), y1)], color, weight, sortAnchor);
    }
  }

  // Make the cut concrete edge read as a shaded section. Separate panels also sort correctly
  // in the software painter when a viewer looks along the length of the slab.
  const deck = clippedCorners(-17.05, -15.39, 19.28, 9.57, .91, -.015);
  const opening = clippedCorners(-16.003, -8.453, 16.003, 8.453, .004, .025);
  const floor = [[-16, -8.45, .03], [16, -8.45, .03], [16, 8.45, .03], [-16, 8.45, .03]];
  texture(floor, 'floor', ivory);
  // A narrow graphite rubbing around the slab anchors the cut model to the paper.
  // It extends farther on the same side as the stanchions' cast shadows.
  const wash = (amount) => deck.map(([x, z]) => [
    x + amount * (.59 + .64 * Math.sign(x - 1)),
    z + amount * (.33 + .55 * Math.sign(z + 3)), -.902,
  ]);
  const washBands = [0, .11, .25, .43, .66, .93].map(wash);
  for (let band=0; band<washBands.length-1; band++) {
    const inside=washBands[band], outside=washBands[band+1];
    for (let i=0; i<inside.length; i++) {
      const j=(i+1)%inside.length;
      face([inside[i],inside[j],outside[j],outside[i]],'#666357',
        {opacity:[.37,.27,.17,.09,.04][band]});
    }
  }
  for (let i = 0; i < deck.length; i++) {
    const next = (i + 1) % deck.length;
    const a = deck[i], b = deck[next];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const ux = (b[0] - a[0]) / length, uz = (b[1] - a[1]) / length;
    const point = (u, y, outset = 0) => [a[0] + ux * u + uz * outset, a[1] + uz * u - ux * outset, y];
    face([a, b, opening[next], opening[i]], i % 2 ? '#dedbce' : surface);
    const cuts = Math.ceil(length / 2.2);
    for (let j = 0; j < cuts; j++) {
      const left = length * j / cuts, right = length * (j + 1) / cuts;
      face([point(left, -.77), point(right, -.77), point(right, -.13), point(left, -.13)],
        uz>.3 || ux<-.3 ? '#b2afa2' : '#c9c5b8');
      face([point(left, -.13), point(right, -.13), point(right, -.015), point(left, -.015)], '#e7e3d5');
      face([point(left, -.88, -.025), point(right, -.88, -.025), point(right, -.77), point(left, -.77)], '#807d71');
      // A soft broken diagonal over a denser, crossed patch at the section breaks.
      const value = j % 4 === 1 ? '#79766a' : '#989487';
      const anchored = point((left+right)/2, -.45, .014);
      hatch(right - left - .045, .53, (u, y) => point(left + .022 + u, -.72 + y, .013),
        .15 + (j % 3) * .012, -.67, value, .65, anchored);
      if ((i + j) % 3 === 0)
        hatch(Math.min(.83, (right - left) * .57), .41, (u, y) => point(left + .04 + u, -.74 + y, .016),
          .21, .72, rubbing, .53, anchored);
      line([point(left, -.02, .006), point(right, -.02, .006)], '#514e46', 1.15);
      // A cut edge takes more graphite at corners and tapers as the pencil runs out.
      const mid = left+(right-left)*.53;
      const grain = .014 * Math.sin(i*2.3+j*4.7);
      face([point(left, -.72, .018), point(mid, -.754+grain, .018), point(right, -.733, .018),
        point(right, -.795, .018), point(mid, -.784+grain, .018), point(left, -.793, .018)], '#676457');
      line([point(left, -.774, .02), point(mid, -.77+grain, .02), point(right, -.779, .02)], ink, 1.32);
      if ((i + j) % 3 === 1) {
        line([point(left+.06, -.09, .009), point(mid, -.103+grain, .009),
          point(right-.16, -.079, .009)], '#a9a395', .56);
      }
    }
  }
  for (const x of [-14.1, -9.1, -4.1, .9, 5.9, 10.9, 15.9])
    line([[x, 8.48, .026], [x, 9.53, .009]], '#a39f90', .68);

  function rail(world, u0, u1, v, h, height, mesh) {
    const length = u1 - u0, ends = Math.ceil(length / 1.85);
    const pt = (u, y, go = 0) => world(u0 + u, v + go, h + y);
    if (mesh) {
      const screen = (u, y) => pt(u, y + .07, -.009);
      hatch(length, height - .14, screen, .27, -.67, '#9b998d', .58);
      hatch(length, height - .14, screen, .27, .67, '#b0ac9f', .55);
    }
    for (let i = 0; i <= ends; i++) {
      const u = length * i / ends;
      beam(pt(u, 0), pt(u, height), .024, pencil);
      line([pt(u, .016, .025), pt(u, height, .025)], '#484942', 1.0);
    }
    beam(pt(0, height), pt(length, height), .029, pencil);
    line([pt(0, height + .029), pt(length, height + .029)], ink, 1.15);
    line([pt(0, mesh ? .085 : height * .42), pt(length, mesh ? .085 : height * .42)],
      mesh ? pencil : rubbing, .8);
  }

  // Short foreground fence returns frame the court but leave the touchline and both baskets open.
  rail(identity, -15.9, -11.35, 9.09, .018, .88, true);
  rail(identity, 11.35, 16.74, 9.09, .018, .88, true);
  const returnRail = (u, v, y) => [-16.31 + v, u, y];
  rail(returnRail, 5.59, 8.9, 0, .017, .88, true);
  rail(returnRail, -8.44, -5.62, 0, .017, .88, true);

  // Three rows of slatted gymnasium benches. The fine edges of the ash slats sit above
  // broader riser shadows and the deeper graphite of their folded steel brackets.
  function spectatorBank(short) {
    const world = short ? endStand : identity;
    const bays = short ? [[-7.83, -.56], [.56, 7.83]] :
      [[-15.16, -9.15], [-8.29, -1.12], [1.12, 8.29], [9.15, 15.16]];
    const back = short ? -18.75 : -14.33, tread = short ? .88 : 1.16;
    for (let row = 0; row < 3; row++) {
      const v = back + row * tread, edge = v + tread;
      const h = .43 + (2 - row) * .62;
      for (const [a, b] of bays) {
        const pieces = Math.ceil((b - a) / 1.9);
        for (const [u,normal] of [[a-.045,-1],[b+.045,1]]) {
          const panel=(distance,y)=>world(u + normal * .009, v + distance, y);
          const sideHeight = h-.008;
          face([panel(0,.006),panel(tread,.006),panel(tread,h),panel(0,h)],
            normal<0 ? '#b4b0a3' : '#d3cfc1');
          const centre=panel(tread/2,h/2+.01);
          hatch(tread-.044,sideHeight-.07,(d,y)=>panel(d+.022,y+.04),.14,-.54,
            normal<0?'#827e72':'#a29e91',.64,centre);
          line([panel(.004,h),panel(tread,h),panel(tread,.029)], '#656257',1.12);
        }
        quad(a - .045, v + .005, b + .045, edge, h + .009, '#ebe8dc', world);
        for (let j = 0; j < pieces; j++) {
          const l = a + (b - a) * j / pieces, r = a + (b - a) * (j + 1) / pieces;
          const band = row === 2 ? .34 : .45;
          const pt = (u, y) => world(l + u, edge + .017, h - band + y);
          face([world(l,edge,.008),world(r,edge,.008),world(r,edge,h),world(l,edge,h)], '#c9c5b8');
          face([pt(0, 0), pt(r - l, 0), pt(r - l, band), pt(0, band)], '#c5c1b3');
          face([pt(0, band - .10), pt(r - l, band - .10), pt(r - l, band), pt(0, band)], '#9b9788');
          hatch(r - l - .04, band - .09, (u, y) => pt(.02 + u, .035 + y),
            .18, -.65, '#a7a397', .55, pt((r-l)/2, band/2));
          line([world(l, edge + .02, h + .012), world(r, edge + .02, h + .012)], pencil, .96);
        }
        // Two board widths with a true gap and their supporting angle brackets.
        const seat = v + tread * .49;
        const top = h + .345;
        face([world(a+.18,seat-.03,h+.017), world(b-.09,seat-.03,h+.017),
          world(b-.03,seat+.27,h+.017), world(a+.27,seat+.245,h+.017)], '#aaa799');
        for (const offset of [-.138, .085]) {
          box(a + .08, seat + offset - .086, top - .075, b - .08, seat + offset + .106, top,
            offset < 0 ? '#ded9c6' : '#eee8d8', world, { bottom: true });
          line([world(a + .08, seat + offset + .108, top - .011), world(b - .08, seat + offset + .108, top - .011)],
            offset < 0 ? pencil : '#777263', offset < 0 ? .75 : 1.02);
        }
        const rear = seat - .221;
        const ends = [a + .10, b - .10];
        const board = (u, height) => world(u, rear - .09 * (height - top), height);
        const rest = [board(ends[0], top + .36), board(ends[1], top + .36),
          board(ends[1], top + .62), board(ends[0], top + .62)];
        face(rest, '#e4dfcf');
        line([rest[0], rest[1]], '#646256', 1.12);
        line([rest[2], rest[3]], pencil, 1.08);
        const drop=.11;
        face([board(ends[0], top+.36), board(ends[1], top+.36),
          world(ends[1],rear+.018,top+.36-drop),world(ends[0]+.04,rear+.018,top+.36-drop)], '#a39d8c');
        const brackets = Math.max(2, Math.ceil((b - a) / 1.8));
        for (let i = 0; i < brackets; i++) {
          const u = a + .35 + i * (b - a - .70) / (brackets - 1);
          line([world(u, seat + .105, h + .02), world(u, seat + .105, top - .085),
            world(u, rear - .035, top - .085), world(u, rear - .082, top + .57)], '#67665e', 1.02);
          line([board(u + .04, top + .43), board(u + .04, top + .57)], rubbing, .58);
        }
      }
    }
    for (let bay = 0; bay < bays.length - 1; bay++) {
      const a = bays[bay][1] + .055, b = bays[bay + 1][0] - .055;
      for (let i = 0; i < 6; i++) {
        const v = back + i * tread / 2;
        const h = 1.7 - i * .28;
        box(a, v, .015, b, v + tread / 2, h, '#d9d5c8', world);
        line([world(a + .016, v + tread / 2 + .013, h), world(b - .016, v + tread / 2 + .013, h)], pencil, 1.07);
      }
      if (!short && bay === 1) continue;
      const centre = (a + b) / 2, handrail = [];
      for (const i of [0, 3, 5]) {
        const v = back + (i + .44) * tread / 2, h = 1.7 - i * .28;
        line([world(centre, v, h), world(centre, v, h + .66)], pencil, 1.04);
        handrail.push(world(centre, v, h + .69));
      }
      line(handrail, ink, 1.21);
    }
    const start = bays[0][0] - .07, stop = bays.at(-1)[1] + .07;
    for (const [a, b] of bays) {
      const parts = Math.ceil((b - a) / 2.3);
      for (let i = 0; i < parts; i++) {
        const l = a + i * (b - a) / parts, r = a + (i + 1) * (b - a) / parts;
        const pt = (u, y) => world(l + u, back - .285, .025 + y);
        face([pt(0, 0), pt(r - l, 0), pt(r - l, 1.67), pt(0, 1.67)], '#c8c5b9');
        hatch(r - l - .07, 1.42, (u, y) => world(l + u + .035, back - .30, y + .13),
          .24, -.50, rubbing, .61, world((l+r)/2,back-.30,.86));
        line([pt(0, 0), pt(0, 1.67)], pencil, .88);
      }
      box(a - .07, back - .32, 1.66, b + .07, back, 1.74, '#dedbcc', world, { bottom: true });
    }
    rail(world, start, stop, back - .22, 1.74, .78, short);
  }
  spectatorBank(false);
  spectatorBank(true);

  // A cut through the roof reveals the back gallery. Fine mullions, cast shadows and
  // intermittent reflection strokes keep the window wall light around the central clock.
  const z = -14.97, sill = 1.80, head = 5.28;
  for (const [a, b] of [[-15.20, -2.85], [2.85, 15.20]]) {
    const n = 5, width = (b - a) / n;
    for (let i = 0; i < n; i++) {
      const x = a + i * width;
      const pane = [[x, z, sill], [x + width, z, sill], [x + width, z, head], [x, z, head]];
      face(pane, i % 3 === 1 ? '#86877c' : '#a5a69a', { opacity: .20 });
      const top = head - .09;
      // Narrow, translucent rafter shadows are clipped to the pane, on its own surface.
      face([[x, z + .011, top], [x + width, z + .011, top], [x + width, z + .011, top - .19],
        [x + .22, z + .011, top - .31]], '#8e8a7b', { opacity: .19 });
      // A reflected roof bay crosses the upper panes. Interrupting the value at each mullion
      // keeps this a wash of graphite rather than a single drawn diagonal on the façade.
      const castH = .95 + .50 * Math.sin((x + 3) * .27);
      face([[x+.055,z+.017,top-.16],[x+width-.05,z+.017,top-.12],
        [x+width-.05,z+.017,top-castH-.38],[x+.055,z+.017,top-castH]],
        '#9b9b8d',{opacity:.21});
      for (let k=0; k<8; k++) {
        const dx=.11+k*.27, drop=.18+.19*Math.sin(k*.63+i*1.45);
        line([[x+dx,z+.024,top-.14],[x+dx+.15,z+.024,top-.32-drop]],
          k%3===0?'#a9a79a':'#bcb9ab',.56);
      }
      if (i % 2 === 0) {
        line([[x + width * .22, z + .022, 2.25], [x + width * .67, z + .022, 3.46]], '#bbb8ab', .67);
        line([[x + width * .38, z + .022, 2.34], [x + width * .66, z + .022, 3.09]], '#c9c6b8', .6);
      }
    }
    for (let i = 0; i <= n; i++) {
      const x = a + i * width;
      box(x - .045, z - .045, .012, x + .045, z + .06, head, '#9d9b90');
      line([[x - .045, z + .064, .09], [x - .045, z + .064, head]], '#66665e', .97);
    }
    for (const h of [sill, 3.13, head]) {
      beam([a - .055, z, h], [b + .055, z, h], h === head ? .062 : .026, h === head ? '#99968a' : '#aaa79d');
      line([[a - .06, z + .034, h + .033], [b + .06, z + .034, h + .033]], pencil, h === head ? 1.25 : .76);
    }
    // A short roof cut has a visible thickness and a dark underside.
    box(a - .16, z - .22, head, b + .16, z + .43, head + .12, '#e9e5d8', identity, { bottom: true });
    line([[a - .16, z + .434, head + .005], [b + .16, z + .434, head + .005]], ink, 1.25);
    for (let i=0; i<=n; i++) {
      const x=a+i*width;
      // Short outriggers show the edge of the sliced-away roof and cast a shadow on the glazing.
      box(x-.055,z-.23,head-.045,x+.055,z+.61,head+.072,'#a4a092');
      beam([x,z+.03,head-.47],[x,z+.46,head-.05],.022, '#727167');
    }
  }
  // The stairs finish at the double doors under the suspended scoreboard.
  box(-1.16,z-.02,1.57,1.16,-14.15,1.74,'#cecabd');
  for (const [from,to] of [[-2.82,-1.08],[1.08,2.82]]) {
    const front=z+.143;
    box(from,z-.16,1.72,to,z+.13,3.87,'#d2cfbf');
    const patch=(u,y)=>[from+u,front,1.78+y];
    hatch(to-from-.07,1.98,(u,y)=>patch(u+.035,y),.15,-.36,'#9d998a',.67,
      patch((to-from)/2,1.02));
    line([[from,front,3.87],[to,front,3.87],[to,front,1.73]], '#656359',1.25);
  }
  box(-1.14,z+.02,1.72,1.14,z+.16,3.70,'#89877a');
  box(-1.19,z-.02,3.62,1.19,z+.36,3.77,'#969386',identity,{bottom:true});
  for (const side of [-1,1]) {
    const from=side<0?-1.04:.025, to=side<0?-.025:1.04;
    const front=z+.166;
    face([[from,front,1.77],[to,front,1.77],[to,front,3.58],[from,front,3.58]], '#c8c6ba');
    face([[from+.08,front+.009,2.47],[to-.08,front+.009,2.47],
      [to-.08,front+.009,3.48],[from+.08,front+.009,3.48]], '#9e9f93');
    line([[from,front+.016,1.77],[from,front+.016,3.58],[to,front+.016,3.58]],pencil,1.10);
    line([[side*.11,front+.048,2.41],[side*.11,front+.075,2.60]], ink,1.25);
  }
  for (const x of [-11.9, -5.65, 5.65, 11.9]) {
    line([[x, z + .045, head - .06], [x, z + .33, head - .29], [x, z + .46, head - .29]], pencil, 1.0);
    box(x - .32, z + .38, head - .44, x + .32, z + .54, head - .28, '#65665e');
    line([[x - .26, z + .55, head - .40], [x + .26, z + .55, head - .40]], ivory, .86);
  }
}
