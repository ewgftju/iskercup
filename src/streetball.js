import { byName, byPoints, playerPageSize, playerKitNumber, roster } from './ui.js';
import { localText } from './league.js';
import { primarySample } from './kits.js';
import { jerseyPrint, jerseyFabric } from './jersey-art.js';

const sheets = ['streetball', 'roster-0', 'roster-1', 'moves', 'moves-2'];
// Atlas, crop (x, y, w, h), print relative to the crop (centre, w, h, rotation), optional rear view.
// The print follows the visible fabric between the neckline, arms, ball and waist.
const frames = [
  [0, 22, 73, 294, 239, 140, 92, 34, 37, -7],
  [0, 365, 9, 233, 310, 93, 121, 41, 34, 12],
  [3, 405, 0, 125, 303, 64, 149, 46, 49, 1],
  [0, 957, 62, 255, 250, 117, 88, 34, 36, -11],
  [0, 66, 322, 179, 314, 92, 125, 35, 39, 12],
  [0, 375, 318, 197, 315, 101, 143, 42, 51, 2],
  [0, 658, 390, 264, 236, 126, 85, 38, 32, 20],
  [0, 997, 337, 185, 295, 93, 93, 45, 51, 5],
  [0, 56, 652, 258, 259, 153, 85, 38, 43, 14],
  [3, 647, 331, 257, 293, 104, 107, 44, 45, 3],
  [4, 53, 12, 231, 305, 115, 104, 47, 51, 1],
  [0, 933, 692, 298, 222, 147, 85, 40, 32, 0],
  [3, 60, 631, 237, 304, 125, 143, 33, 43, 18],
  [4, 330, 949, 246, 302, 138, 134, 45, 38, 9],
  [0, 672, 974, 223, 271, 138, 88, 42, 34, 10],
  [0, 1005, 944, 169, 309, 85, 112, 40, 43, 6],
  [4, 26, 628, 278, 283, 150, 139, 44, 45, 10],
  [4, 68, 942, 176, 310, 99, 102, 47, 53, 1],
  [3, 382, 955, 169, 297, 80, 94, 44, 45, 1],
  [3, 359, 340, 232, 283, 140, 95, 35, 36, 27],
  [4, 70, 316, 180, 301, 98, 162, 45, 47, 0],
  [3, 662, 672, 229, 262, 137, 86, 45, 34, 8],
  [1, 639, 342, 274, 287, 114, 111, 42, 51, -12],
  [1, 972, 323, 249, 304, 150, 74, 34, 50, -8, 1],
  [1, 109, 627, 101, 311, 53, 126, 38, 46, 10],
  [4, 675, 679, 218, 253, 108, 103, 39, 39, 2],
  [1, 647, 636, 250, 302, 142, 124, 25, 39, 32],
  [3, 967, 633, 258, 301, 123, 127, 47, 41, 1],
  [1, 55, 944, 203, 298, 118, 93, 46, 45, 6],
  [1, 317, 963, 297, 276, 160, 90, 39, 33, 13],
  [1, 651, 938, 249, 295, 137, 95, 36, 49, 7, 1],
  [1, 963, 951, 269, 293, 125, 99, 43, 41, 10],
  [2, 86, 38, 147, 279, 92, 97, 34, 47, 10],
  [2, 350, 4, 243, 315, 129, 148, 32, 47, 18],
  [3, 947, 373, 291, 232, 148, 86, 37, 31, 2],
  [2, 1026, 4, 153, 312, 113, 143, 43, 45, -9],
  [2, 51, 357, 235, 259, 98, 80, 33, 46, 21, 1],
  [3, 416, 624, 124, 314, 44, 147, 33, 34, 5],
  [4, 652, 316, 199, 345, 133, 150, 38, 37, 18],
  [2, 968, 359, 251, 262, 112, 67, 44, 47, 0, 1],
  [3, 74, 921, 221, 325, 111, 179, 35, 34, 18],
  [4, 1003, 630, 197, 298, 102, 126, 43, 49, 8],
  [3, 654, 13, 257, 306, 127, 162, 43, 43, 9],
  [3, 999, 18, 195, 302, 94, 93, 48, 47, -1],
  [2, 67, 942, 197, 307, 86, 121, 36, 46, -5],
  [4, 945, 350, 280, 281, 145, 114, 40, 32, 14],
  [3, 641, 953, 246, 297, 145, 120, 42, 37, 13],
  [2, 965, 977, 231, 269, 142, 96, 43, 36, 4],
];
const accents = { isker:'#9251bf', pride:'#f3ae08', supros:'#23aab3', egmg:'#32a36d',
  dostyq:'#0cc5bf', kursai:'#169fed', barsy:'#008756' };

// Work from the whole roster in a fixed locale so filters, language and pagination
// cannot reassign a pose. Avoid repeats within a club and among nearby cards.
const byRoster = new WeakMap();
function assign(players) {
  const choices = [14, 1, 6, 9, 4, 10, 15, 8, 0, 5, 3, 12, 7, 13, 2, 11]
    .flatMap(i => [i, 16 + (i + 3) % 16, 32 + (i + 7) % 16]);
  const assigned = new Map(), clubs = new Map();
  // A new result can put players who used to be pages apart next to each other.
  // Reserve their poses in both sort orders before applying any user filters.
  const pages = new Map(players.map(p => [p.id, []]));
  for (const compare of [byName, byPoints]) {
    for (const locale of ['ru', 'kk']) {
      const order = [...players].sort((a, b) => compare(a, b, locale));
      for (let i = 0; i < order.length; i += playerPageSize) {
        const taken = new Set();
        for (const p of order.slice(i, i + playerPageSize)) pages.get(p.id).push(taken);
      }
    }
  }
  const sorted = [...players].sort((a, b) =>
    (a.joined || '').localeCompare(b.joined || '') ||
    localText(a.name, 'ru').localeCompare(localText(b.name, 'ru'), 'ru') || a.id.localeCompare(b.id));
  for (const player of sorted) {
    const used = clubs.get(player.team) || new Set();
    if (used.size === choices.length) used.clear();
    const groups = pages.get(player.id);
    let i = choices.findIndex(pose => !used.has(pose) && groups.every(page => !page.has(pose)));
    if (i < 0) i = choices.findIndex(pose => !used.has(pose));
    const [pose] = choices.splice(i, 1);
    choices.push(pose);
    used.add(pose);
    for (const page of groups) page.add(pose);
    clubs.set(player.team, used);
    assigned.set(player.id, pose);
  }
  byRoster.set(players, assigned);
  return assigned;
}

export function streetballArt(player) {
  if (!player || !roster) return '';
  const pose = (byRoster.get(roster) || assign(roster)).get(player.id);
  if (pose == null) return '';
  return renderPose(pose, player.team, playerKitNumber(player), 'shirt-' + roster.findIndex(p => p.id === player.id));
}

// Use the driving pose in ISKER colours regardless of the order of the roster.
export function directoryArt() {
  return renderPose(14, 'isker', 23, 'directory-shirt');
}

// These windows exclude neighbouring shoes or balls in the tightly packed sheets.
const edges = {
  12: 'M0 0H237V284H115V304H0Z',
  33: 'M0 0H243V302H94V315H0Z',
  40: 'M0 18H16V0H221V325H0Z',
};
const rgb = hex => hex.slice(1).match(/../g).map(c => parseInt(c, 16) / 255);

function renderPose(pose, team, number, id) {
  const [sheet, x, y, w, h, cx, cy, pw, ph, angle, rear] = frames[pose];
  const kit = primarySample(team) || {body:'#465e6b', trim:'#ffffff'};
  const [r, g, b] = rgb(kit.body).map(n => (n * 1.20).toFixed(3));
  const [tr, tg, tb] = rgb(kit.splash ? '#15161b' : kit.trim);
  const bounds = `x="0" y="0" width="${w}" height="${h}"`;
  const filter = `filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB" ${bounds}`;
  const placement = `translate(${cx} ${cy}) rotate(${angle}) scale(${pw / 100} ${ph / 100})`;
  const edge = edges[pose];

  // The blue cloth channel carries folds and shadows. Separate it from the
  // monochrome skin and orange ball before applying the club's fabric.
  return `<span class="street-art" data-pose="${pose}" data-kit="${primarySample(team) ? team : 'other'}" style="--print:${accents[team] || '#6f8793'}" aria-hidden="true">
    <svg class="street-figure" viewBox="0 0 ${w} ${h}" focusable="false">
      <defs>
        <svg id="${id}-source" width="${w}" height="${h}" viewBox="${x} ${y} ${w} ${h}" overflow="hidden">
          <image href="/assets/players/${sheets[sheet]}.webp" width="${sheet ? 1254 : 1246}" height="${sheet ? 1254 : 1263}"/>
        </svg>
        <filter id="${id}-cloth" ${filter}>
          <feColorMatrix values="0 0 ${r} 0 0  0 0 ${g} 0 0  0 0 ${b} 0 0  -5 0 5 0 -.27"/>
          <feComposite in2="SourceGraphic" operator="atop"/>
        </filter>
        <filter id="${id}-blue" ${filter}>
          <feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  -1.7 0 1.7 0 -.13"/>
          <feComposite in2="SourceGraphic" operator="in"/>
        </filter>
        <mask id="${id}-mask" maskUnits="userSpaceOnUse" ${bounds}>
          <use href="#${id}-source" filter="url(#${id}-blue)"/>
        </mask>
        <filter id="${id}-trim" ${filter}>
          <feColorMatrix values="0 0 0 0 ${tr.toFixed(3)}  0 0 0 0 ${tg.toFixed(3)}  0 0 0 0 ${tb.toFixed(3)}  3 3 0 0 -5.03"/>
          <feComposite in2="SourceGraphic" operator="in"/>
        </filter>
        <clipPath id="${id}-upper"><ellipse cx="${cx}" cy="${cy - ph * .4}" rx="${Math.round(pw * 1.25)}" ry="${Math.round(ph * 1.07)}"/></clipPath>
        <mask id="${id}-silhouette" maskUnits="userSpaceOnUse" ${bounds} style="mask-type:alpha">
          <use href="#${id}-source"/>
        </mask>
        ${edge ? `<clipPath id="${id}-edge"><path d="${edge}"/></clipPath>` : ''}
      </defs>
      <g${edge ? ` clip-path="url(#${id}-edge)"` : ''}>
        <use href="#${id}-source" filter="url(#${id}-cloth)"/>
        <g mask="url(#${id}-mask)"><g transform="${placement}">${jerseyFabric(team, id, false, pose)}</g></g>
        <use href="#${id}-source" clip-path="url(#${id}-upper)" filter="url(#${id}-trim)"/>
        <g mask="url(#${id}-silhouette)"><g transform="${placement}">${jerseyPrint(team, number, id, rear)}</g></g>
      </g>
    </svg>
  </span>`;
}
