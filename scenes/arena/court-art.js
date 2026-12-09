/* Court coordinates use metres. The positive z sideline is closest to the spectator. */
export const COURT_SPOTS = {
  home: [-8.15, -8.86, 0.82],
  desk: [0, -8.49, 0.92],
  away: [8.15, -8.86, 0.82],
};

const width = 1000;
const height = 530;
const viewBox = '0 0 1000 530';
const footprint = [
  [-16.78, -13.62],
  [-15.68, -14.72],
  [17.99, -14.72],
  [19.23, -13.48],
  [19.23, 8.18],
  [18.0, 9.41],
  [-15.48, 9.41],
  [-16.78, 8.11],
];
const format = (n) => String(Math.round(n * 100) / 100);
const pair = ([x, y]) => format(x) + ',' + format(y);

function camera(offset) {
  const yaw = ((20 + Math.min(15, Math.max(-15, Number(offset) || 0))) * Math.PI) / 180;
  const elevation = (34 * Math.PI) / 180;
  const cs = Math.cos(yaw),
    sn = Math.sin(yaw);
  const up = Math.sin(elevation),
    rise = Math.cos(elevation);
  const local = (x, z, h) => [x * cs + z * sn, up * (z * cs - x * sn) - rise * h];
  const bounds = [
    ...footprint.map(([x, z]) => local(x, z, -1.25)),
    local(2.3, -14.37, 5.46),
    ...[
      [-15.55, -14.1],
      [17.8, -14.1],
      [18.75, 7.65],
    ].map(([x, z]) => local(x, z, 4.0)),
  ];
  const xs = bounds.map((p) => p[0]),
    ys = bounds.map((p) => p[1]);
  const left = Math.min(...xs),
    right = Math.max(...xs);
  const top = Math.min(...ys),
    bottom = Math.max(...ys);
  const scale = Math.min((width - 46) / (right - left), (height - 45) / (bottom - top));
  const cx = width / 2 - ((right + left) * scale) / 2;
  const cy = (height - 4) / 2 - ((bottom + top) * scale) / 2;
  return (x, z, h = 0) => {
    const [a, b] = local(x, z, h);
    return [cx + scale * a, cy + scale * b];
  };
}

function timber() {
  // Short staggered court boards, three varied end grains and fine figure on each veneer.
  let panels = '';
  const shades = [
    '#855127',
    '#f9d594',
    '#d18f47',
    '#ffe3ab',
    '#995b2d',
    '#edb772',
    '#ac6e32',
    '#ffe7b7',
  ];
  for (let row = 0; row < 14; row++) {
    const y = row * 0.265;
    const first = (row * 1.93 + 0.81) % 4.8;
    panels +=
      '<rect x="0" y="' +
      y +
      '" width="9.6" height=".264" fill="' +
      shades[(row * 3) % shades.length] +
      '" opacity=".095"/>';
    for (const x of [first, first + 4.8]) {
      panels +=
        '<path d="M' + x + ' ' + y + 'v.26" stroke="#704125" opacity=".38" stroke-width=".021"/>';
    }
    panels +=
      '<path d="M0 ' + (y + 0.26) + 'h9.6" stroke="#784825" opacity=".27" stroke-width=".016"/>';
    const n = (row * 1.7) % 5.7;
    panels +=
      '<path d="M' +
      n +
      ' ' +
      (y + 0.11) +
      'q.7-.083 1.5-.034t2.15.018m.38-.034q.62.02 1.15-.025" fill="none" stroke="#815129" opacity=".25" stroke-width=".016"/>';
  }
  return (
    '<pattern id="ica-parquet" patternUnits="userSpaceOnUse" width="9.6" height="3.71">' +
    panels +
    '</pattern>'
  );
}

function floor() {
  const key =
    '<path d="M0-2.45h5.8v4.9H0z" fill="#214c4b"/>' +
    '<path d="M0-2.45h5.8v4.9H0z" fill="url(#ica-parquet)" opacity=".34"/>' +
    '<g fill="none" stroke="#faf0d0" stroke-width=".083" stroke-linejoin="round">' +
    '<path d="M0-6.6h2.99a6.75 6.75 0 0 1 0 13.2H0"/>' +
    '<path d="M0-2.45h5.8v4.9H0"/><path d="M5.8-1.8a1.8 1.8 0 0 1 0 3.6"/>' +
    '<path d="M5.8 1.8a1.8 1.8 0 0 1 0-3.6" stroke-dasharray=".27 .25" opacity=".76"/>' +
    '<path d="M1.15-1.25h.425a1.25 1.25 0 1 1 0 2.5H1.15"/>' +
    '<path d="M1.75-2.45v-.18m1.0.18v-.18m.95.18v-.18m1.0.18v-.18M1.75 2.45v.18m1-.18v.18m.95-.18v.18m1-.18v.18"/>' +
    '</g>';
  return (
    '<rect x="-15.93" y="-8.24" width="31.87" height="16.66" rx=".12" fill="#163e40"/>' +
    '<rect x="-15.74" y="-8.11" width="31.5" height="16.43" rx=".08" fill="none" stroke="#5c8c84" stroke-width=".044"/>' +
    '<rect x="-14" y="-7.5" width="28" height="15" fill="url(#ica-maple)"/>' +
    '<rect x="-14" y="-7.5" width="28" height="15" fill="url(#ica-parquet)"/>' +
    '<rect x="-14" y="-7.5" width="28" height="15" fill="url(#ica-wash)"/><rect x="-14" y="-7.5" width="28" height="15" fill="url(#ica-lamp)"/>' +
    '<g transform="translate(-14 0)">' +
    key +
    '</g><g transform="translate(14 0) scale(-1 -1)">' +
    key +
    '</g>' +
    '<path d="M-14-7.5h28v15h-28zM0-7.5v15" fill="none" stroke="#fff3d9" stroke-width=".088"/>' +
    '<circle r="1.8" fill="#e0af72" stroke="#faf0d0" stroke-width=".083"/>' +
    '<circle r="1.51" fill="none" stroke="#a37140" stroke-width=".048"/>' +
    '<g fill="#213d40" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-weight="900">' +
    '<g transform="skewX(-9)"><path d="M-1.79-.66h3.07l.35.2h-3.7zM-1.65.37h3.50l-.29.18h-3.4z" fill="#f3dcad"/>' +
    '<text y=".22" font-size="1.12" letter-spacing="-.07" textLength="3.54" lengthAdjust="spacingAndGlyphs">ISKER</text></g>' +
    '<text y=".97" font-size=".55" letter-spacing=".10" textLength="1.28" lengthAdjust="spacingAndGlyphs">CUP</text></g>' +
    '<g fill="#e7dfbd" font-family="Arial,Helvetica,sans-serif" font-weight="700" text-anchor="middle">' +
    '<text x="0" y="8.12" font-size=".37" letter-spacing=".21">A T Y R A U</text>' +
    '<text transform="translate(-14.66 0) rotate(-90)" y=".22" font-size=".67" letter-spacing=".10" textLength="5.65" lengthAdjust="spacingAndGlyphs">ISKER CUP</text>' +
    '<text transform="translate(14.66 0) rotate(90)" y=".22" font-size=".67" letter-spacing=".10" textLength="5.65" lengthAdjust="spacingAndGlyphs">ISKER CUP</text></g>' +
    '<path d="M-14-7.85h4.1m19.8 0H14M-14 7.92h7.45m13.1 0H14" stroke="#c3ae7d" stroke-width=".045" opacity=".85"/>'
  );
}

/** A projected, layered architectural model. Adjust the yaw in degrees relative to the home view. */
export function createCourtArt(yaw = 0) {
  const project = camera(yaw);
  const origin = project(0, 0);
  const p = (x, z, h = 0) => pair(project(x, z, h));
  const pointList = (vertices) => vertices.map((v) => p(...v)).join(' ');
  const poly = (verts, fill, attr = '') =>
    '<polygon points="' + pointList(verts) + '" fill="' + fill + '" ' + attr + '/>';
  const line = (verts, color, weight = 1, attr = '') =>
    '<polyline points="' +
    pointList(verts) +
    '" fill="none" stroke="' +
    color +
    '" stroke-width="' +
    format(weight) +
    '" stroke-linecap="round" stroke-linejoin="round" ' +
    attr +
    '/>';
  const rect = (x0, z0, x1, z1, h, fill, attr = '') =>
    poly(
      [
        [x0, z0, h],
        [x1, z0, h],
        [x1, z1, h],
        [x0, z1, h],
      ],
      fill,
      attr
    );
  // Face winding matches the front-left camera quadrant for the full orbit range.
  function box(x0, z0, x1, z1, lo, hi, top, front, left) {
    return (
      poly(
        [
          [x0, z0, lo],
          [x0, z1, lo],
          [x0, z1, hi],
          [x0, z0, hi],
        ],
        left
      ) +
      poly(
        [
          [x0, z1, lo],
          [x1, z1, lo],
          [x1, z1, hi],
          [x0, z1, hi],
        ],
        front
      ) +
      rect(x0, z0, x1, z1, hi, top)
    );
  }
  function matrix(a, b, c) {
    const [x, y] = project(...a);
    const [xx, xy] = project(...b),
      [zx, zy] = project(...c);
    return (
      'matrix(' +
      [xx - x, xy - y, zx - x, zy - y, x, y].map((n) => Math.round(n * 10000) / 10000).join(' ') +
      ')'
    );
  }
  const floorTransform = matrix([0, 0, 0], [1, 0, 0], [0, 1, 0]);
  const convert = (end, u, v, h) => (end ? [-v, u, h] : [u, v, h]);
  function chairSymbol(name, end) {
    const pt = (u, v, h) => {
      const [x, y] = project(...convert(end, u, v, h));
      return pair([x - origin[0], y - origin[1]]);
    };
    const shape = (commands, fill, attributes = '') => {
      const path = [];
      for (let i = 0; i < commands.length; i++) {
        const [key, ...coords] = commands[i];
        let part = key + (coords.length ? pt(...coords) : '');
        if (key === 'Q') part += ' ' + pt(...commands[++i].slice(1));
        path.push(part);
      }
      return '<path d="' + path.join(' ') + '" fill="' + fill + '" ' + attributes + '/>';
    };
    const outline = 'stroke="#122932" stroke-width=".72" stroke-linejoin="round"';
    const seat = [
      ['M', -0.23, -0.17, 0.73],
      ['Q', -0.01, -0.22, 0.81],
      ['L', 0.21, -0.17, 0.73],
      ['Q', 0.26, -0.12, 0.7],
      ['L', 0.24, -0.11, 0.63],
      ['L', 0.2, -0.045, 0.39],
      ['Q', 0.1, -0.0, 0.34],
      ['L', -0.16, -0.0, 0.34],
      ['L', -0.24, -0.11, 0.64],
      ['Z'],
    ];
    const pan = [
      ['M', -0.21, -0.04, 0.39],
      ['L', 0.21, -0.04, 0.39],
      ['L', 0.242, 0.19, 0.39],
      ['Q', 0.253, 0.25, 0.35],
      ['L', 0.13, 0.26, 0.34],
      ['L', -0.16, 0.26, 0.34],
      ['Q', -0.246, 0.24, 0.36],
      ['L', -0.245, 0.19, 0.39],
      ['Z'],
    ];
    return (
      '<g id="' +
      name +
      '">' +
      shape(
        [
          ['M', -0.14, 0.015, 0.04],
          ['L', -0.14, 0.08, 0.34],
          ['M', 0.15, 0.02, 0.04],
          ['L', 0.15, 0.075, 0.34],
        ],
        'none',
        'stroke="#444e4c" stroke-width="1.2"'
      ) +
      shape(seat, 'currentColor', outline) +
      shape(
        [
          ['M', -0.194, -0.174, 0.703],
          ['Q', 0, -0.193, 0.759],
          ['L', 0.18, -0.169, 0.704],
        ],
        'none',
        'stroke="#d6e5d6" stroke-opacity=".58" stroke-width=".73"'
      ) +
      shape(pan, 'currentColor', outline) +
      shape(
        [
          ['M', -0.19, 0.185, 0.396],
          ['Q', 0, 0.21, 0.403],
          ['L', 0.18, 0.186, 0.396],
        ],
        'none',
        'stroke="#d3dfca" stroke-opacity=".56" stroke-width=".68"'
      ) +
      '</g>'
    );
  }
  function chair(name, x, z, h, color) {
    const [sx, sy] = project(x, z, h);
    return (
      '<use href="#' +
      name +
      '" x="' +
      format(sx) +
      '" y="' +
      format(sy) +
      '" style="color:' +
      color +
      '"/>'
    );
  }
  function shadow(x, z, sx, sz, opacity = '.36') {
    return (
      '<ellipse transform="' +
      floorTransform +
      '" cx="' +
      x +
      '" cy="' +
      z +
      '" rx="' +
      sx +
      '" ry="' +
      sz +
      '" fill="#142827" opacity="' +
      opacity +
      '"/>'
    );
  }

  const colors = ['#214958', '#325f6e', '#3a7080', '#294a60', '#31586b'];
  const defs =
    '<defs>' +
    '<linearGradient id="ica-maple" x1="0" x2=".86" y1=".82" y2=".12" gradientUnits="objectBoundingBox"><stop stop-color="#d9a569"/><stop offset=".46" stop-color="#e9c895"/><stop offset=".74" stop-color="#efcea0"/><stop offset="1" stop-color="#d5a56d"/></linearGradient>' +
    '<linearGradient id="ica-wash" x1="0" x2="1" y1=".8" y2=".35"><stop stop-color="#d48340" stop-opacity=".095"/><stop offset=".38" stop-color="#ffe9c7" stop-opacity=".035"/><stop offset=".53" stop-color="#ffefcb" stop-opacity=".175"/><stop offset=".63" stop-color="#fff0cb" stop-opacity=".09"/><stop offset="1" stop-color="#75472b" stop-opacity=".09"/></linearGradient>' +
    '<radialGradient id="ica-lamp" cx=".51" cy=".41" r=".73"><stop offset=".20" stop-color="#ffead5" stop-opacity=".065"/><stop offset=".65" stop-color="#b47741" stop-opacity="0"/><stop offset="1" stop-color="#644427" stop-opacity=".27"/></radialGradient>' +
    '<linearGradient id="ica-ledge" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#526666"/><stop offset=".23" stop-color="#334c4e"/><stop offset="1" stop-color="#162f33"/></linearGradient>' +
    '<linearGradient id="ica-fascia" x1="0" x2="1" y1="0" y2=".4"><stop stop-color="#2b4244"/><stop offset=".47" stop-color="#415757"/><stop offset="1" stop-color="#293f43"/></linearGradient>' +
    '<linearGradient id="ica-glass" x1="0" x2="1" y1="0" y2=".85"><stop stop-color="#d1eee9" stop-opacity=".52"/><stop offset=".5" stop-color="#94c7c6" stop-opacity=".22"/><stop offset="1" stop-color="#f4ffff" stop-opacity=".56"/></linearGradient>' +
    '<filter id="ica-shadow" x="-15%" y="-25%" width="135%" height="160%"><feGaussianBlur stdDeviation="8"/></filter>' +
    timber() +
    chairSymbol('ica-sideseat', false) +
    chairSymbol('ica-endseat', true) +
    '</defs>';

  const layers = [defs];
  layers.push(
    poly(
      footprint.map(([x, z]) => [x + 0.28, z + 0.46, -1.34]),
      '#050f12',
      'opacity=".65" filter="url(#ica-shadow)"'
    )
  );
  // Stacked plinth with chamfered corners and a small brass reveal along the exposed edge.
  for (let i = 0; i < footprint.length; i++) {
    const a = footprint[i],
      b = footprint[(i + 1) % footprint.length];
    const slab = (lo, hi, fill) =>
      poly(
        [
          [...a, lo],
          [...b, lo],
          [...b, hi],
          [...a, hi],
        ],
        fill
      );
    layers.push(
      slab(-1.22, -0.94, '#14292e'),
      slab(-0.94, -0.31, i === 5 ? 'url(#ica-fascia)' : i === 6 ? '#314b4b' : '#284045'),
      slab(-0.34, -0.293, '#b5ac82'),
      slab(-0.286, -0.075, '#2d474a'),
      slab(-0.075, 0.015, '#789390')
    );
  }
  layers.push(
    poly(
      footprint.map(([x, z]) => [x, z, 0.018]),
      '#446361'
    )
  );
  layers.push(
    poly(
      footprint.map(([x, z]) => [x * 0.993, z * 0.99, 0.023]),
      '#2f4a4e'
    )
  );
  // Front apron expansion joints, cut edges and air grilles.
  for (let x = -14.6; x < 17.9; x += 2.15) {
    layers.push(
      line(
        [
          [x, 9.411, -0.88],
          [x, 9.411, -0.4],
        ],
        '#253d40',
        0.78
      )
    );
    layers.push(
      line(
        [
          [x, 8.5, 0.032],
          [x, 9.33, 0.032],
        ],
        '#60807a',
        0.52
      )
    );
  }
  for (const x of [-12, -5.6, 5.25, 12.9]) {
    for (let n = 0; n < 7; n++)
      layers.push(
        line(
          [
            [x + n * 0.114, 9.418, -0.8],
            [x + n * 0.114, 9.418, -0.53],
          ],
          '#152e32',
          0.8
        )
      );
  }
  layers.push('<g transform="' + floorTransform + '">' + floor() + '</g>');
  // Contact shadows place the grandstands against the floor; light falls from the open end.
  layers.push(rect(-15.2, -10.5, 15.5, -10.17, 0.036, '#1b3339', 'opacity=".58"'));
  layers.push(
    poly(
      [
        [15.45, -8.3, 0.037],
        [16.75, -8.3, 0.037],
        [16.75, 7.62, 0.037],
        [15.95, 7.63, 0.037],
      ],
      '#102d34',
      'opacity=".33"'
    )
  );
  for (let i = 0; i < 4; i++) {
    const x = -16.2 + i * 0.225;
    layers.push(
      line(
        [
          [x, -7.0, 0.038],
          [x, 6.13, 0.038],
        ],
        '#526864',
        0.58
      )
    );
  }

  // The seating bowl is open on the near side. Backrest and pan are drawn into reusable symbols.
  function bank(end) {
    const sections = end
      ? [
          [-8.08, -1.14],
          [1.14, 7.5],
        ]
      : [
          [-14.85, -8.9],
          [-7.7, -1.0],
          [1.02, 7.75],
          [8.97, 15.16],
        ];
    const back = end ? -18.82 : -14.16;
    const depth = end ? 0.82 : 0.83;
    const rows = 4;
    const geometry = (u0, v0, u1, v1, lo, hi, top, front, left) => {
      if (end) return box(-v1, u0, -v0, u1, lo, hi, top, front, left);
      return box(u0, v0, u1, v1, lo, hi, top, front, left);
    };
    const dots = (u, v, h) => convert(end, u, v, h);
    const low = sections[0][0] - 0.32,
      high = sections.at(-1)[1] + 0.32;
    let out = '';
    // Rear service walkway and continuous alloy guard rail, with lit handrails at the aisle breaks.
    out += geometry(low, back - 0.32, high, back + 0.37, 0, 2.79, '#637c79', '#3c5056', '#2b4148');
    for (let u = low + 0.05; u < high; u += 2.32)
      out += line([dots(u, back - 0.22, 2.79), dots(u, back - 0.22, 3.77)], '#8ba6a1', 1.2);
    out += line([dots(low, back - 0.22, 3.16), dots(high, back - 0.22, 3.16)], '#718b8c', 0.73);
    out += line([dots(low, back - 0.22, 3.74), dots(high, back - 0.22, 3.74)], '#b1c3b8', 1.63);
    for (let r = 0; r < rows; r++) {
      const v = back + 0.39 + r * depth;
      const h = 2.52 - r * 0.52;
      out += geometry(
        low,
        v - 0.04,
        high,
        v + depth,
        0,
        h,
        r === 0 ? '#526b69' : '#486061',
        '#2a3e47',
        '#293e45'
      );
      out += line(
        [dots(low, v + depth - 0.022, h + 0.008), dots(high, v + depth - 0.022, h + 0.008)],
        '#7b9187',
        0.76
      );
      for (const [s, e] of sections) {
        const count = Math.floor((e - s) / 0.598);
        const pitch = (e - s) / count;
        for (let j = count - 1; j >= 0; j--) {
          const u = s + (j + 0.5) * pitch;
          const tone = end
            ? colors[(r + 1 + Math.floor(j / 4)) % colors.length]
            : colors[(r + (s < 0 ? 1 : 3) + Math.floor(j / 4)) % colors.length];
          out += chair(end ? 'ica-endseat' : 'ica-sideseat', ...dots(u, v + 0.4, h + 0.01), tone);
        }
      }
      for (let j = 0; j < sections.length - 1; j++) {
        const a = sections[j][1] + 0.1,
          b = sections[j + 1][0] - 0.1,
          mid = (a + b) / 2;
        out += geometry(a, v + 0.42, b, v + depth, h, h + 0.235, '#8a9180', '#736e60', '#555f58');
        out += line(
          [dots(a, v + depth, h + 0.245), dots(b, v + depth, h + 0.245)],
          '#e3c18a',
          1.24
        );
        if (r === 0 || r === 2) {
          out += line(
            [
              dots(mid, v + 0.23, h + 0.02),
              dots(mid, v + 0.23, h + 0.75),
              dots(mid, v + 0.4, h + 0.75),
              dots(mid, v + depth + 0.72, h + 0.18),
            ],
            '#b2c4b4',
            1.3
          );
        }
      }
    }
    // Vent louvres and a concealed strip break up the front skirt of each stand.
    const vFront = back + 0.39 + rows * depth + 0.007;
    for (const [start, stop] of sections) {
      for (const level of [0.27, 0.37, 0.47]) {
        out += line(
          [dots(start + 0.3, vFront, level), dots(stop - 0.3, vFront, level)],
          '#172d36',
          0.86
        );
      }
      out += line(
        [dots(start + 0.22, vFront, 0.72), dots(stop - 0.22, vFront, 0.72)],
        '#7c9a8d',
        0.63
      );
    }
    return out;
  }
  layers.push(bank(true), bank(false));

  function scoreboard() {
    const z = -14.26;
    let out = '';
    for (const x of [-1.5, 1.5]) {
      out += box(
        x - 0.055,
        z - 0.085,
        x + 0.055,
        z + 0.075,
        2.8,
        4.61,
        '#849b93',
        '#6d8683',
        '#38535a'
      );
    }
    out += box(-2.29, z - 0.16, 2.29, z + 0.17, 4.06, 5.4, '#9caaa0', '#283f47', '#486264');
    out += poly(
      [
        [-2.17, z + 0.176, 4.15],
        [2.17, z + 0.176, 4.15],
        [2.17, z + 0.176, 5.3],
        [-2.17, z + 0.176, 5.3],
      ],
      '#101f25'
    );
    out += line(
      [
        [-2.04, z + 0.185, 5.17],
        [-1.32, z + 0.185, 5.17],
      ],
      '#d59565',
      1.24
    );
    out += line(
      [
        [1.32, z + 0.185, 5.17],
        [2.04, z + 0.185, 5.17],
      ],
      '#90bdb6',
      1.24
    );
    const panel = matrix([0, z + 0.19, 4.41], [1, z + 0.19, 4.41], [0, z + 0.19, 3.41]);
    out +=
      '<g transform="' +
      panel +
      '"><text data-court-board="" x="0" y="0" text-anchor="middle" font-family="monospace" font-weight="700" font-size=".77" letter-spacing=".08" fill="#f0c785">5×5</text></g>';
    out += line(
      [
        [-2.29, z + 0.183, 4.08],
        [2.29, z + 0.183, 4.08],
      ],
      '#738f8c',
      0.85
    );
    return out;
  }
  layers.push('<g data-terminal>' + scoreboard() + '</g>');

  function bench(center, color, opposite) {
    const x0 = center - 2.98,
      x1 = center + 2.98;
    let out = shadow(center + 0.21, -8.62, 3.2, 0.45, '.21');
    out += box(x0, -9.31, x1, -8.4, 0, 0.13, '#354447', '#22363b', '#1e3739');
    out += line(
      [
        [x0, -8.393, 0.14],
        [x1, -8.393, 0.14],
      ],
      color,
      1.7
    );
    out += box(x0 + 0.13, -9.12, x1 - 0.13, -8.82, 0.33, 0.41, '#acb8a2', '#798b85', '#4d6364');
    for (let j = 8; j >= 0; j--)
      out += chair('ica-sideseat', center + (j - 4) * 0.596, -8.9, 0.145, color);
    const t = center + (opposite ? -1.8 : 1.2);
    out += poly(
      [
        [t - 0.12, -9.084, 0.87],
        [t + 0.13, -9.071, 0.875],
        [t + 0.17, -8.994, 0.69],
        [t + 0.08, -8.98, 0.54],
        [t - 0.1, -8.991, 0.57],
      ],
      '#d4d9be'
    );
    out += line(
      [
        [t - 0.025, -9.071, 0.858],
        [t + 0.012, -8.992, 0.56],
      ],
      '#a4b8a9',
      0.66
    );
    const cart = center + (opposite ? -3.39 : 3.38);
    out += box(cart - 0.21, -9.08, cart + 0.21, -8.68, 0.09, 0.46, '#bac5b0', '#c68a4b', '#98653d');
    out += box(cart - 0.23, -9.1, cart + 0.23, -8.67, 0.46, 0.49, '#dae0c9', '#b4c4b2', '#869e93');
    return out;
  }

  // Painted bench aprons and the actual scorer's table on the far sideline.
  layers.push(bench(8.15, 'var(--arena-away, #80a9a9)', true));
  function desk() {
    const x0 = -2.38,
      x1 = 2.38,
      z0 = -9.3,
      z1 = -8.51;
    let out = shadow(0.22, -8.5, 2.8, 0.42, '.25');
    for (const cx of [-1.46, 0, 1.46]) out += chair('ica-sideseat', cx, -9.55, 0.01, '#546f78');
    out += box(x0, z0, x1, z1, 0.06, 0.86, '#a8baad', '#172c35', '#31484d');
    out += box(
      x0 - 0.045,
      z0 - 0.05,
      x1 + 0.045,
      z1 + 0.045,
      0.86,
      0.92,
      '#cad2bc',
      '#9dafaa',
      '#748989'
    );
    out += line(
      [
        [x0 + 0.07, z1 + 0.006, 0.74],
        [x1 - 0.07, z1 + 0.006, 0.74],
      ],
      '#d99f67',
      1.0
    );
    out += line(
      [
        [x0 + 0.07, z1 + 0.006, 0.2],
        [x1 - 0.07, z1 + 0.006, 0.2],
      ],
      '#4c7272',
      0.76
    );
    const panelText = matrix([0, z1 + 0.015, 0.32], [1, z1 + 0.015, 0.32], [0, z1 + 0.015, -0.68]);
    out +=
      '<g transform="' +
      panelText +
      '"><text data-court-readout="" x="0" y="0" text-anchor="middle" fill="#e5bf82" font-family="monospace" font-weight="700" font-size=".42" letter-spacing=".05">ISKER CUP</text></g>';
    for (const cx of [-1.51, 0.72]) {
      // Open scorer notebooks and compact courtside monitors.
      out += box(cx - 0.17, -9.0, cx + 0.17, -8.75, 0.928, 0.947, '#edf2d7', '#787f76', '#778980');
      out += poly(
        [
          [cx - 0.2, -9.025, 0.94],
          [cx + 0.2, -9.025, 0.94],
          [cx + 0.2, -9.09, 1.18],
          [cx - 0.2, -9.09, 1.18],
        ],
        '#293e43',
        'stroke="#9eae9c" stroke-width=".59"'
      );
    }
    return out;
  }
  layers.push(desk(), bench(-8.15, 'var(--arena-home, #bd795c)', false));

  function hoop(sign) {
    // All local x dimensions increase outwards towards the stanchion.
    const pos = (x, z, h) => [sign * x, z, h];
    const pipe = (coords, tone, w, attr = '') =>
      line(
        coords.map(([x, z, h]) => pos(x, z, h)),
        tone,
        w,
        attr
      );
    const sheet = (coords, tone, attr = '') =>
      poly(
        coords.map(([x, z, h]) => pos(x, z, h)),
        tone,
        attr
      );
    const casing = (xa, za, xb, zb, lo, hi, top, front, left) =>
      box(
        Math.min(sign * xa, sign * xb),
        za,
        Math.max(sign * xa, sign * xb),
        zb,
        lo,
        hi,
        top,
        front,
        left
      );
    let out = '';
    const shadeLine = (coords, w) => {
      const v = coords.map(([x, z, h]) => [sign * x + 0.26 * h, z + 0.52 * h, 0.035]);
      out += line(v, '#283831', w, 'opacity=".20"');
    };
    shadeLine(
      [
        [15.35, 0, 0.3],
        [14.52, 0, 2.82],
        [12.8, 0, 3.39],
      ],
      4.7
    );
    shadeLine(
      [
        [12.8, -0.9, 3.97],
        [12.8, 0.9, 3.97],
        [12.8, 0.9, 2.92],
        [12.8, -0.9, 2.92],
        [12.8, -0.9, 3.97],
      ],
      1.7
    );
    out += shadow(sign * 15.33 + 0.14, 0.18, 1.0, 0.65, '.34');
    for (const bx of [14.76, 15.82])
      out += casing(bx - 0.1, 0.32, bx + 0.1, 0.58, 0.025, 0.16, '#647472', '#192f32', '#223a3a');
    out += casing(14.54, -0.58, 16.0, 0.58, 0.15, 0.66, '#67817d', '#2a4c4d', '#3c6561');
    out += casing(14.7, -0.48, 15.78, 0.48, 0.66, 0.83, '#85968b', '#486763', '#375956');
    out += pipe(
      [
        [15.49, -0.3, 0.78],
        [14.65, -0.3, 2.69],
        [12.81, -0.3, 3.39],
      ],
      '#283f44',
      5.5
    );
    out += pipe(
      [
        [15.58, 0.31, 0.74],
        [14.73, 0.31, 2.69],
        [12.81, 0.31, 3.42],
      ],
      '#5e7b79',
      5.8
    );
    out += pipe(
      [
        [15.58, 0.31, 0.77],
        [14.73, 0.31, 2.7],
        [12.82, 0.31, 3.42],
      ],
      '#bac8b8',
      2.18
    );
    out += pipe(
      [
        [15.73, -0.18, 0.86],
        [14.45, -0.18, 3.2],
        [12.81, -0.18, 3.47],
      ],
      '#bdc8b8',
      2.8
    );
    out += pipe(
      [
        [14.44, -0.19, 3.2],
        [14.73, 0.305, 2.71],
      ],
      '#799692',
      2.25
    );
    out += sheet(
      [
        [14.64, -0.3, 0.73],
        [14.44, -0.3, 1.36],
        [14.88, -0.3, 1.59],
        [15.18, -0.3, 0.74],
      ],
      '#456967'
    );
    out += sheet(
      [
        [14.44, -0.3, 1.36],
        [14.44, 0.31, 1.36],
        [14.88, 0.31, 1.59],
        [14.88, -0.3, 1.59],
      ],
      '#7c9387'
    );
    out += sheet(
      [
        [14.44, 0.31, 1.36],
        [14.64, 0.31, 0.73],
        [15.18, 0.31, 0.74],
        [14.88, 0.31, 1.59],
      ],
      '#355b5c'
    );
    out += pipe(
      [
        [14.66, 0.317, 0.79],
        [15.1, 0.317, 0.79],
      ],
      '#e2af6f',
      1.15
    );
    const board = [
      [12.8, -0.91, 2.9],
      [12.8, 0.91, 2.9],
      [12.8, 0.91, 3.96],
      [12.8, -0.91, 3.96],
    ];
    out += sheet(board, 'url(#ica-glass)');
    out += pipe([...board, board[0]], '#9ebbb2', 2.52);
    out += pipe([...board, board[0]], '#f4efce', 1.03);
    out += pipe(
      [
        [12.792, -0.3, 3.05],
        [12.792, -0.3, 3.51],
        [12.792, 0.3, 3.51],
        [12.792, 0.3, 3.05],
      ],
      '#fcf6df',
      1.24
    );
    out += pipe(
      [
        [12.78, -0.9, 2.9],
        [12.78, 0.9, 2.9],
      ],
      '#314f53',
      2.25
    );
    out += pipe(
      [
        [12.77, 0, 3.05],
        [12.62, 0, 3.05],
      ],
      '#d16b38',
      2.1
    );
    const rim = (a, rad, h) => [12.425 + Math.cos(a) * rad, Math.sin(a) * rad, h];
    const hoopLoop = (n, r, h) =>
      Array.from({ length: n + 1 }, (_, i) => rim((2 * Math.PI * i) / n, r, h));
    for (let i = 0; i < 9; i++) {
      const a = (i * Math.PI * 2) / 9;
      out += pipe(
        [rim(a, 0.225, 3.04), rim(a + 0.34, 0.17, 2.88), rim(a + 0.6, 0.108, 2.68)],
        '#fcf2d2',
        0.73
      );
      out += pipe(
        [rim(a, 0.225, 3.04), rim(a - 0.34, 0.17, 2.88), rim(a - 0.6, 0.108, 2.68)],
        '#c6d6c5',
        0.64
      );
    }
    out += pipe(hoopLoop(18, 0.11, 2.68), '#dbe1c9', 0.68);
    out += pipe(hoopLoop(24, 0.225, 3.055), '#b84b29', 2.34);
    out += pipe(hoopLoop(24, 0.225, 3.074), '#fc9253', 1.34);
    return out;
  }
  layers.push(hoop(1), hoop(-1));

  return { markup: layers.join(''), project, viewBox };
}
