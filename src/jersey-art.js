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
function numeral(value, top, height, fill, edge, outline) {
  const n = /^\d{1,2}$/.test(value) ? String(value) : '#';
  const width = n.length * 17 - 3;
  const shape = [...n].map((c, i) => `<path transform="translate(${17*i} 0)" d="${digits[c]}"/>`).join('');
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
const flag = '<path fill="#00adcc" d="M-10 -68H10V-58H-10Z"/><path stroke="#ffd455" d="M-8 -67v8"/><circle r="2.6" cy="-63" fill="#ffd455"/>';
const whiteInk = (id, art) => `<filter id="${id}-white"><feColorMatrix values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 1 0"/></filter><g filter="url(#${id}-white)">${art}</g>`;
export function jerseyPrint(team, number, id, rear = false, detail = false) {
  const num = (top, h, fill = 'white', edge = '#09161e', rim) => numeral(number, top, h, fill, edge, rim);
  const teamWord = { isker:'ISKER', supros:'supros', barsy:'ATYRAU', kursai:'KURSAY', pride:'PRIDE', egmg:'EGMG', dostyq:'DOSTYQ' }[team];
  if (rear) {
    const ink = team === 'pride' ? '#ffc10c' : team === 'barsy' ? '#129352' : 'white';
    return label(teamWord || '', -26, 81, 23) +
      num(-17, 62, ink, '#10151b', team === 'pride' || team === 'barsy' ? 'white' : undefined);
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
      return (detail ? '<circle cx="-43" cy="-61" r="6" fill="#f68b27"/>' + label('primechs',-59,32,8,'white',-19) + label('HOOPS',-59,20,7,'white',38) : '') +
        whiteInk(id, '<image href="/assets/brands/dostyq.svg" x="-49" y="-48" width="98" height="33"/>') + num(-9, 56);
    case 'kursai':
      return (detail ? '<g transform="translate(36 2)">' + flag + '</g>' + label('espello', -58, 17, 5, 'white', -39) : '') +
        (detail ? kursayBadge(id, -54, 74) : kursayBadge(id, -53, 43) + label('KURSAY', 3, 77, 17)) +
        num(detail ? 25 : 7, detail ? 47 : 41, '#ffffff', '#073564');
    case 'pride':
      return badge('pride',-49,-47,detail ? 24 : 22) +
        (detail ? '<circle cx="38" cy="-40" r="7" fill="#071526" stroke="#149ee3" stroke-width="1.6"/><path d="M34 -40q2 -3 4 0t4 0m-8 3q2 -3 4 0t4 0" stroke="white" fill="none"/>' + label('KMG Water',-27,20,5,'white',38) + label('Industry',-22,17,5,'white',38)
          : label('PRIDE', -32, 47, 16, '#ffca18', 17)) +
        num(-21, 49, '#ffc10c', '#09090f', 'white') + label('EL CLÁSICO', 46, 81, 16) +
        (detail ? label('PLAYSTATION CLUB',55,72,6,'#ffd25b') : '');
    default:
      return num(-30, 60);
  }
}

// One fabric definition for the small figures and the large shirt. The main
// motifs are anchored at the shoulders, side seams and waist, respectively.
export function jerseyFabric(team, id, detail = false) {
  const kit = primarySample(team);
  if (!kit) return '';
  const mirror = path => `<g>${path}</g><g transform="scale(-1 1)">${path}</g>`;
  const colour = kit.trim;
  if (kit.scrollwork) {
    return `<defs>
      <pattern id="${id}-scroll" width="39" height="26" patternUnits="userSpaceOnUse">
        <path d="M0 8Q6 -1 15 9T33 9Q38 0 27 3T26 10 M0 8Q-7 24 9 21T11 13 M19 12Q12 19 19 26Q26 19 19 12" stroke="#ce8a16" stroke-width="4" fill="none"/>
      </pattern>
      <linearGradient id="${id}-gold" x2="0" y2="1">
        <stop stop-color="#ffa900" stop-opacity="0"/><stop offset=".74" stop-color="#ffa900"/><stop offset="1" stop-color="#ffd009"/>
      </linearGradient>
    </defs>
    <path fill="url(#${id}-scroll)" d="M-170 -150H170V-30L77 -18L30 -51H-30L-77 -18L-170 -30Z"/>
    <rect x="-240" y="${detail ? 57 : 33}" width="480" height="${detail ? 57 : 45}" fill="url(#${id}-gold)"/>
    <rect x="-240" y="${detail ? 114 : 78}" width="480" height="10" fill="#ffca0c"/>`;
  }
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

export function playerJersey(team, number, id) {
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
