import { primarySample } from './kits.js';

// Varsity cut-outs, including a real zero. Outlines keep the print legible at
// thumbnail size and independent of the fonts loaded on the user's device.
const digits = {
  0: 'M3 0H11L14 3V19L11 22H3L0 19V3ZM4 4V18H10V4Z',
  1: 'M1 4L5 0H10V18H14V22H0V18H5V6L1 8Z',
  2: 'M0 3L3 0H11L14 3V10L11 13H4V18H10V16H14V22H0V12L3 9H10V4H4V7H0Z',
  3: 'M0 3L3 0H11L14 3V9L12 11L14 13V19L11 22H3L0 19V15H4V18H10V13H5V9H10V4H4V7H0Z',
  4: 'M0 0H4V10H9V0H13V10H14V14H13V22H9V14H0Z',
  5: 'M0 0H14V4H4V8H11L14 11V19L11 22H3L0 19V15H4V18H10V12H0Z',
  6: 'M3 0H11L14 3V6H10V4H4V9H11L14 12V19L11 22H3L0 19V3ZM4 13V18H10V13Z',
  7: 'M0 0H14V5L7 18V22H2V17L10 4H4V7H0Z',
  8: 'M3 0H11L14 3V9L12 11L14 13V19L11 22H3L0 19V13L2 11L0 9V3ZM4 4V9H10V4ZM4 13V18H10V13Z',
  9: 'M3 0H11L14 3V19L11 22H3L0 19V16H4V18H10V13H3L0 10V3ZM4 4V9H10V4Z',
  '#': 'M3 0H6L5.6 5H9L9.5 0H12.5L12 5H14V9H11.6L11.2 13H14V17H10.8L10.3 22H7.3L7.8 17H4.4L4 22H1L1.4 17H0V13H1.8L2.2 9H0V5H2.6ZM5.2 9L4.8 13H8.2L8.6 9Z',
};
function numeral(value, top, height, fill, edge, outline, varsity = false) {
  const n = /^\d{1,2}$/.test(value) ? String(value) : '#';
  const step = varsity ? 16 : 17;
  const width = (n.length - 1) * step + 14;
  const glyph = c => varsity && c === '2'
    ? 'M0 3L3 0H11L14 3V9L4 17V18H10V16H14V22H0V15L10 7V4H4V7H0Z'
    : digits[c];
  const shape = [...n].map((c, i) => `<path transform="translate(${step*i} 0)" d="${glyph(c)}"/>`).join('');
  return `<g data-shirt-number="${n}" transform="translate(0 ${top}) scale(${Math.min(84/width, height/22)} ${height/22}) translate(${-width/2} 0)" fill-rule="evenodd" stroke-linejoin="round">
    ${outline ? `<g stroke="${outline}" stroke-width="2.1">${shape}</g>` : ''}
    <g stroke="${edge}" stroke-width="${outline ? 1.05 : .86}" fill="${fill}" paint-order="stroke">${shape}</g>
  </g>`;
}

// All prints use a 100 x 100 chest area. Details smaller than a pixel on
// the action figures are reserved for the full shirt on the flip side.
const label = (word, y, width, size, color = 'white', x = 0) =>
  `<text x="${x}" y="${y}" text-anchor="middle" font-family="Court,Impact,sans-serif" font-size="${size}" font-weight="700" textLength="${width}" lengthAdjust="spacingAndGlyphs" fill="${color}" stroke="${color}" stroke-width="${size * .028}">${word}</text>`;
const badge = (brand, x, y, width, height = width) =>
  `<image href="/assets/brands/${brand}.webp" x="${x}" y="${y}" width="${width}" height="${height}"/>`;
function kursayBadge(id, y, size) {
  // Follow the yellow border of the supplied, square-background crest.
  return `<svg x="${-size/2}" y="${y}" width="${size}" height="${size}" viewBox="0 0 1024 1024">
    <clipPath id="${id}-crest"><path d="M45 514L65 495H197L159 409L173 374H228L213 328L222 312L250 298L267 256L295 258L304 159L327 145L388 138Q511 43 633 137L703 146L719 163L727 255L755 258L769 297L806 312L798 372H851L862 403L818 492H958L974 515L766 837L739 844L680 807L665 818L687 851L672 876L555 877L518 935H493L462 877H350L329 858L355 812L341 797L243 865L222 855Z"/></clipPath>
    <image href="/assets/brands/kursay.jpg" width="1024" height="1024" clip-path="url(#${id}-crest)"/>
  </svg>`;
}
// The print on an action pose occupies roughly 35–45 screen pixels. Take the
// insignia from the same sheet as the full shirt, excluding the sample number.
function detailFromSheet(team, region, x, y, width, height) {
  const { asset, size: [w,h] } = fronts[team][0];
  return `<svg x="${x}" y="${y}" width="${width}" height="${height}" viewBox="${region}" preserveAspectRatio="none" overflow="hidden">
    <image href="/assets/players/kits/${asset}.webp" width="${w}" height="${h}"/>
  </svg>`;
}

function pridePrint(number, rear) {
  const panel = (crop, x, y, w, h) => detailFromSheet('pride', crop, x, y, w, h);
  return rear
    ? panel('710 213 85 50', -13, -49, 26, 15) +
      numeral(number, -28, 54, '#f9b90b', '#080808', '#fff', true) +
      panel('661 553 191 60', -29, 30, 58, 17)
    : panel('127 264 92 96', -49, -49, 27, 27) +
      panel('352 264 87 89', 23, -49, 26, 26) +
      numeral(number, -20, 40, '#f9b90b', '#080808', '#fff', true) +
      panel('169 546 233 49', -35, 23, 70, 14) +
      panel('187 601 198 17', -29, 37, 58, 5);
}

const whiteInk = (id, art) => `<filter id="${id}-white"><feColorMatrix values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 1 0"/></filter><g filter="url(#${id}-white)">${art}</g>`;
export function jerseyPrint(team, number, id, rear = false, detail = false) {
  const num = (top, h, fill = 'white', edge = '#09161e', rim) => numeral(number, top, h, fill, edge, rim);
  if (team === 'pride') return pridePrint(number, rear);
  const teamWord = { isker:'ISKER', supros:'supros', barsy:'ATYRAU', kursai:'KURSAY', egmg:'EGMG', dostyq:'DOSTYQ' }[team];
  if (rear) {
    const ink = team === 'barsy' ? '#129352' : 'white';
    return label(teamWord || '', -26, 81, 23) +
      num(-17, 62, ink, '#10151b', team === 'barsy' ? 'white' : undefined);
  }
  switch (team) {
    case 'isker':
      return (detail ? label('Yeta', -55, 14, 6, 'white', -39) + '<path d="M34 -64H46V-55L40 -51L34 -55Z" fill="#dad5cb"/><path d="M34 -61H46V-57H34Z" fill="#b52948"/>' : '') +
        num(-43, 55, '#fffbea', '#e5bb37') +
        '<path fill="#e72043" d="M-49 19H-38V27H-49Z"/><path fill="white" d="M-47 28H-38L-36 43H-51Z"/>' + label('SKER', 43, 84, 30, 'white', 7);
    case 'supros':
      return whiteInk(id, badge('supros', -50, -44, 100, 22)) + num(-12, 57);
    case 'barsy':
      return (detail ? badge('barsy',-48,-69,17,18) + label('STK',-70,14,6,'white',-40) +
        label('QBF',-61,16,8,'white',40) + label('ANADOLU',-62,26,5) + label('EFES',-53,25,10) : '') +
        label('ATYRAU', -25, 99, 29) + label('BARYSTARY', -9, 75, 15) +
        num(-2, 46, '#138747', '#ffffff', 'white') + (detail ? badge('supros', -31, 51, 62, 14) : '');
    case 'egmg':
      return (detail ? label('STK',-59,15,6,'white',-39) + '<circle cx="40" cy="-61" r="9" stroke="white" stroke-width=".5" fill="#154439"/>' + label('EGMG',-59,15,5,'white',40) : '') +
        label('EGMG', -26, 94, 29) + label('ATYRAU', -5, 85, 23) + num(2, 45);
    case 'dostyq':
      return detailFromSheet('dostyq', '247 147 274 138', -49, -50, 98, 49) +
        numeral(number, 4, 43, 'white', 'none', null, true);
    case 'kursai':
      return detailFromSheet('kursai', '251 275 57 34', 26, -53, 21, 13) +
        kursayBadge(id, -41, 70) + num(28, 29, '#ffffff', '#073564');
    default:
      return num(-30, 60);
  }
}

// The bent and airborne poses have different waist heights and angles relative
// to the chest. [centre of hem, rise across 100 units, fabric half-width].
const waist = {
  34:[63, -4, 121], 17:[57, 0, 83], 6:[63, -12, 91],
  41:[63, -3, 90], 5:[61, 0, 87], 23:[70, 1, 93],
  3:[68, 2, 116], 15:[65, -5, 95], 1:[69, -2, 110],
  8:[66, 0, 113], 38:[69, -10, 104], 24:[61, -2, 94],
  29:[65, -2, 121], 40:[62, 0, 101], 44:[59, 0, 92],
};

function prideFabric(id, pose) {
  const [hem, slope, width] = waist[pose] || [64, 0, 102];
  // The back yoke gives an uninterrupted band of the original ornament.
  // Only the cloth channel in renderPose receives the gold fabric.
  return detailFromSheet('pride', '599 165 306 47', -105, -103, 210, 31) +
    detailFromSheet('pride', '599 165 306 47', -105, -72, 210, 27) +
    `<g transform="translate(0 ${hem}) matrix(1 ${slope/100} 0 1 0 0)">
      <clipPath id="${id}-hem"><path d="M-${width} -44H${width}V-8Q0 8 -${width} -8Z"/></clipPath>
      <g clip-path="url(#${id}-hem)">
        ${detailFromSheet('pride', '97 625 365 220', -width, -37, width*2, 38)}
      </g>
    </g>`;
}

// One fabric definition for the small figures and the large shirt. The main
// motifs are anchored at the shoulders, side seams and waist, respectively.
export function jerseyFabric(team, id, detail = false, pose) {
  const kit = primarySample(team);
  if (!kit) return '';
  const mirror = path => `<g>${path}</g><g transform="scale(-1 1)">${path}</g>`;
  const colour = kit.trim;
  if (kit.scrollwork) return prideFabric(id, pose);
  if (kit.splash) {
    const y = detail ? -120 : -89;
    return `<image href="/assets/players/dostyq-knit.webp" x="${detail ? -62 : -54}" y="${y}" width="${detail ? 136 : 123}" height="${detail ? 229 : 169}" preserveAspectRatio="none"/>`;
  }
  if (kit.chevrons) {
    return mirror(`<path fill="${colour}" d="M52 -27L78 -61V-42L52 -10ZM52 -1L78 -35V-16L52 16ZM52 25L78 -9V10L52 42ZM52 51L78 17V36L52 68ZM52 77L78 43V153H52Z"/>`);
  }
  const step = kit.wideStripes ? 29 : team === 'supros' ? 10 : 16;
  const width = kit.wideStripes ? 8 : team === 'supros' ? 1.1 : 2.2;
  return `<pattern id="${id}-stripe" width="${step}" height="16" patternUnits="userSpaceOnUse">
      <rect x="${(step - width)/2}" width="${width}" height="16" fill="${kit.stripe}"/>
    </pattern>
    <rect x="-210" y="-150" width="420" height="460" fill="url(#${id}-stripe)"/>
    ${kit.wideStripes ? mirror('<path fill="#fff" d="M54 27L81 -32V-9L54 49ZM54 61L81 1V22L54 83Z"/>') : ''}`;
}

// Measurements in the clubs' original artwork, before the card scales to fit.
// Keep the collar, sponsors and seams in the same coordinate system as the print.
// Each number slot is [centre x, top, digit width, digit height, fill, edge, rim].
const fronts = {
  pride: [{
    asset: 'pride', size: [1536, 1024], frame: '45 99 470 793',
    edge: 'M58 376C88 310 104 248 96 166L166 132Q179 110 190 113Q281 148 370 113Q377 111 394 132L465 166C455 252 475 313 501 376L486 419Q479 437 477 485L470 552L471 594L468 616L471 662L470 684L475 727L474 749L482 845C479 865 355 878 280 878C181 878 77 864 76 845L82 772L83 731L87 699L88 662L91 638L91 575L89 552L82 509Q79 453 72 421Z',
    sample: '23', clear: [195, 376, 177, 153, '#080808'],
    number: [284, 387, 70, 130, '#f9b90b', '#080808', '#fff'],
  }],
  dostyq: [{
    asset: 'dostyq', size: [1536, 1024], frame: '169 7 418 605',
    edge: 'M182 245Q213 167 202 70L224 63L286 33L302 19Q381 41 455 19L476 36L535 63L554 70Q544 171 573 246Q557 275 555 339L554 406Q557 481 570 580Q564 598 382 600Q192 598 187 582L202 426L204 352Q203 293 182 245Z',
    sample: '23', clear: [325, 289, 122, 100, '#020202'],
    number: [386, 292, 51, 93, '#fff'],
  }],
  isker: [{
    asset: 'isker', size: [720, 1280], frame: '58 359 254 360',
    edge: 'M66 485C124 481 134 428 117 377L146 368C157 439 214 438 224 368L253 377C237 434 247 479 304 485V711H66Z',
    sample: '23', clear: [154, 453, 63, 52, 125],
    number: [185, 458, 24, 41, '#fffcf2', '#c49938'],
  }, {
    asset: 'isker-gold', size: [720, 1280], frame: '30 321 287 406',
    edge: 'M39 462C103 456 114 405 97 339L130 330C141 412 206 411 218 330L250 339C235 408 244 455 308 462V718H39Z',
    sample: '23', clear: [140, 427, 66, 55, 129],
    number: [173, 431, 26, 46, '#4c3185', '#ede0b1'],
  }],
  supros: [{
    asset: 'supros', size: [1376, 768], frame: '402 54 271 374',
    edge: 'M412 193Q480 172 457 77L490 63Q538 88 586 63L618 77Q596 174 664 193C656 253 656 343 662 419H414C419 350 420 255 412 193Z',
    sample: '10', clear: [497, 244, 81, 74, 83],
    number: [537, 251, 30, 60, '#f9fcfc', '#0b3444'],
  }, {
    asset: 'supros', size: [1376, 768], frame: '68 54 270 374',
    edge: 'M78 192Q144 173 121 77L155 62Q202 85 250 62L285 77Q261 174 329 192C321 255 321 346 325 419H82C87 338 88 248 78 192Z',
    sample: '10', clear: [165, 244, 78, 74, 83],
    number: [203, 251, 30, 60, '#387983', '#e6ebee'],
  }],
  kursai: [{
    asset: 'kursay', size: [800, 1064], frame: '70 175 303 423',
    edge: 'M80 220L101 211L148 198L169 185L274 186L296 197L344 212L364 221Q346 271 348 311L351 383L345 515L345 565L333 574L331 580Q221 599 108 580L103 574L93 564L100 522L91 389Q100 271 80 220Z',
    // The club's sample has only the crest on the front. Keep the number
    // beneath it once assigned. An unassigned number stays on the player card.
    number: [221, 469, 32, 59, '#fff', '#0876ab'],
  }],
};

function clubFront(front, number, id) {
  const [w, h] = front.size;
  const [cx, y, dw, dh, ink, edge, rim] = front.number;
  const n = /^\d{1,2}$/.test(number) ? String(number) : '#';
  const original = n === front.sample || (!front.sample && n === '#');
  let patch = '';
  if (front.clear && !original) {
    const [x, top, width, height, cloth] = front.clear;
    const area = `x="${x}" y="${top}" width="${width}" height="${height}"`;
    // For pinstripes, expose the same columns of fabric lower down the shirt.
    patch = typeof cloth === 'number'
      ? `<clipPath id="${id}-blank"><rect ${area}/></clipPath><g clip-path="url(#${id}-blank)"><use href="#${id}-ref" y="-${cloth}"/></g>`
      : `<rect ${area} fill="${cloth}"/>`;
  }
  const print = original ? '' :
    `<g transform="translate(${cx} ${y}) scale(${dw/14} ${dh/22})">${numeral(n, 0, 22, ink, edge || 'none', rim, true)}</g>`;
  return `<svg viewBox="${front.frame}" focusable="false" aria-hidden="true">
    <defs>
      <clipPath id="${id}-cut"><path d="${front.edge}"/></clipPath>
      <image id="${id}-ref" href="/assets/players/kits/${front.asset}.webp" width="${w}" height="${h}"/>
    </defs>
    <g clip-path="url(#${id}-cut)"><use href="#${id}-ref"${original ? ` data-shirt-number="${n}"` : ''}/>${patch}${print}</g>
  </svg>`;
}


export function playerJersey(team, number, id, variant = 0) {
  const samples = Object.hasOwn(fronts, team) ? fronts[team] : null;
  if (samples) return clubFront(samples[variant === 1 ? 1 : 0] || samples[0], number, id);
  const kit = primarySample(team) || { body:'#465e6b', trim:'#fff' };
  const trim = kit.splash ? '#101014' : kit.trim;
  const collarCurve = ['egmg','kursai','dostyq'].includes(team)
    ? 'Q-30 -92 0 -73Q30 -92 34 -120'
    : 'C-34 -62 34 -62 34 -120';
  const collar = 'M-34 -120' + collarCurve;
  const edges = 'M-66 -114Q-56 -41 -92 -37M66 -114Q56 -41 92 -37';
  const outline = 'M-34 -120L-66 -110Q-56 -44 -86 -34L-84 25L-89 120Q0 129 89 120L84 25L86 -34Q56 -44 66 -110L34 -120Q0 -111 -34 -120Z';
  const front = collar + 'L66 -110Q56 -44 86 -34L84 25L89 120Q0 129 -89 120L-84 25L-86 -34Q-56 -44 -66 -110Z';
  return `<svg viewBox="-103 -133 206 274" focusable="false" aria-hidden="true">
    <defs>
      <clipPath id="${id}-shape"><path d="${front}"/></clipPath>
      <linearGradient id="${id}-drape">
        <stop stop-opacity=".38"/><stop offset=".08" stop-opacity="0"/><stop offset=".15" stop-opacity=".18"/>
        <stop offset=".22" stop-color="white" stop-opacity=".07"/><stop offset=".29" stop-opacity=".09"/>
        <stop offset=".47" stop-color="white" stop-opacity=".04"/><stop offset=".66" stop-opacity="0"/>
        <stop offset=".8" stop-opacity=".17"/><stop offset=".84" stop-color="white" stop-opacity=".08"/>
        <stop offset=".96" stop-opacity=".28"/><stop offset="1" stop-opacity=".06"/>
      </linearGradient>
      <pattern id="${id}-mesh" width="2" height="2" patternUnits="userSpaceOnUse">
        <circle r=".43" cx="1" cy="1" fill="#000" opacity=".18"/>
      </pattern>
    </defs>
    <path d="${outline}" fill="${kit.body}" stroke="#0d1923" stroke-width="1.3"/>
    <path d="M-34 -120Q0 -109 34 -120L24 -70H-24Z" fill="#071320" opacity=".78"/>
    <path d="M-34 -118Q0 -107 34 -118" stroke="${trim}" stroke-width="4" fill="none"/>
    <g clip-path="url(#${id}-shape)">
      <path d="${outline}" fill="${kit.body}"/>
      <g transform="translate(0 11) scale(1.19 1.09)">${jerseyFabric(team, id, true)}</g>
      <path d="${outline}" fill="url(#${id}-mesh)"/>
      <path d="${edges} ${collar}" fill="none" stroke="${team === 'barsy' ? 'white' : kit.body}" stroke-width="19"/>
      <path d="${edges} ${collar}" fill="none" stroke="${trim}" stroke-width="12"/>
      <path d="${edges} ${collar}" fill="none" stroke="${kit.body}" stroke-width="${team === 'isker' || team === 'supros' ? 5 : 1.5}"/>
      <g transform="translate(0 10) scale(1.13 1.05)">${jerseyPrint(team, number, id, false, true)}</g>
      <path d="${outline}" fill="url(#${id}-drape)"/>
      <path d="M-89 114Q0 123 89 114M-89 116Q0 125 89 116" fill="none" stroke="#fff" stroke-opacity=".52" stroke-dasharray="1.5 1.1" stroke-width=".45"/>
      <path fill="#070916" opacity=".15" d="M-90 116L-52 89L-86 101L-68 78L-86 89ZM90 86L67 56L85 73ZM92 116L50 94L82 106L68 85L88 94Z"/>
    </g>
  </svg>`;
}
