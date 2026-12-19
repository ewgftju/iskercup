import { roster } from './ui.js';
import { localText } from './league.js';
import { primarySample } from './kits.js';

// Each sheet has 16 figures. The first sheet also supplies the home tile.
const sheets = [['streetball', 1246, 1263], ['roster-0', 1254, 1254], ['roster-1', 1254, 1254]];
const frames = [
  [20, 70, 298, 245], [364, 7, 236, 311], [725, 7, 104, 312], [954, 59, 260, 256],
  [64, 320, 183, 318], [373, 319, 202, 316], [655, 388, 269, 240], [994, 335, 191, 300],
  [53, 650, 263, 264], [332, 644, 275, 285], [675, 665, 207, 260], [931, 690, 303, 226],
  [80, 949, 174, 294], [328, 964, 274, 287], [668, 970, 229, 277], [1002, 940, 175, 316],
  [56,5,250,318], [350,34,251,286], [679,29,214,289], [948,38,273,280],
  [35,317,196,308], [325,370,291,242], [635,338,282,294], [970,320,255,311],
  [105,627,109,314], [313,656,308,266], [643,632,257,306], [966,632,268,260],
  [51,942,211,304], [313,959,305,284], [647,938,257,299], [959,947,277,300],
  [82,34,155,287], [346,2,252,313], [656,64,255,250], [1022,2,161,318],
  [47,353,243,267], [402,312,159,308], [654,315,234,321], [964,355,259,270],
  [17,656,289,271], [356,623,237,315], [653,671,262,262], [1021,627,155,257],
  [63,939,205,314], [356,939,206,290], [680,933,161,321], [961,973,239,277],
];

// Ink for the jersey, then the club's accent on the printed card.
const inks = new Map([
  ['isker',  ['#6933ac', '#9251bf']],
  ['pride',  ['#28242b', '#f3ae08']],
  ['supros', ['#067f92', '#23aab3']],
  ['egmg',   ['#155440', '#32a36d']],
  ['dostyq', ['#1b2730', '#0cc5bf']],
  ['kursai', ['#058edc', '#169fed']],
  ['barsy',  ['#0b4132', '#008756']],
]);

// Work from the whole roster in a fixed locale so filters, language and pagination
// cannot reassign a pose. Avoid repeats within a club and among nearby cards.
const byRoster = new WeakMap();
function assign(players) {
  const choices = [14, 1, 6, 9, 4, 10, 15, 8, 0, 5, 3, 12, 7, 13, 2, 11]
    .flatMap(i => [i, 16 + (i + 3) % 16, 32 + (i + 7) % 16]);
  const assigned = new Map(), clubs = new Map();
  const sorted = [...players].sort((a, b) =>
    localText(a.name, 'ru').localeCompare(localText(b.name, 'ru'), 'ru') || a.id.localeCompare(b.id));
  for (const player of sorted) {
    const used = clubs.get(player.team) || new Set();
    if (used.size === choices.length) used.clear();
    const i = choices.findIndex(pose => !used.has(pose));
    const [pose] = choices.splice(i, 1);
    choices.push(pose);
    used.add(pose);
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
  return renderPose(pose, player.team, 'shirt-' + roster.findIndex(p => p.id === player.id));
}

// Use the driving pose in ISKER colours regardless of the order of the roster.
export function directoryArt() {
  return renderPose(14, 'isker', 'directory-shirt');
}

// Small uniform details follow the same club samples as the locker.
// Use the blue channel to mask the print so it stays off the ball and skin.
function kitPrint(team, id, h) {
  const kit = primarySample(team);
  if (!kit) return '';
  const ink = kit.stripe || kit.trim;
  const pattern = kit.chevrons ? '<path d="M0 2l8 5 8-5v3l-8 5-8-5z"/>'
    : kit.splash ? '<circle cx="2" cy="4" r="1.1"/><circle cx="11" cy="13" r="1.7"/><path d="M0 14L10 1 5 11z"/>'
    : kit.scrollwork ? '<path fill="none" stroke="currentColor" stroke-width="1.3" d="M0 8Q8 -4 13 5T5 12Q2 7 9 7"/>'
    : `<rect width="${kit.wideStripes ? 6 : 2}" height="16"/>`;
  return `<pattern id="${id}-print" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="scale(${h / 295})">
    <g fill="${ink}" color="${ink}">${pattern}</g></pattern>
    <filter id="${id}-blue" color-interpolation-filters="sRGB" x="0" y="0" width="100%" height="100%">
      <feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  -1.4 0 1.4 0 -.1"/>
    </filter>
    <mask id="${id}-mask"><use href="#${id}-source" filter="url(#${id}-blue)"/></mask>`;
}

function renderPose(pose, team, filterId) {
  const [x, y, w, h] = frames[pose];
  const [sheet, width, height] = sheets[Math.floor(pose / 16)];
  const [shirt, accent] = inks.get(team) || ['#465e6b', '#6f8793'];
  // Only the uniform has a strong blue channel. Keep the orange ball, neutral skin
  // and black ink, including the original alpha at the edge of each silhouette.
  const [r, g, b] = shirt.slice(1).match(/../g).map(hex => (parseInt(hex, 16) / 209).toFixed(3));
  const print = kitPrint(team, filterId, h);
  return `<span class="street-art" data-pose="${pose}" data-kit="${inks.has(team) ? team : 'other'}" style="--print:${accent}" aria-hidden="true">
    <svg class="street-figure" viewBox="0 0 ${w} ${h}" focusable="false">
      <defs><filter id="${filterId}" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}">
        <feColorMatrix values="0 0 ${r} 0 0  0 0 ${g} 0 0  0 0 ${b} 0 0  -5 0 5 0 -.3"/>
        <feComposite in2="SourceGraphic" operator="atop"/>
      </filter>
        <svg id="${filterId}-source" width="${w}" height="${h}" viewBox="${x} ${y} ${w} ${h}" overflow="hidden">
          <image href="/assets/players/${sheet}.webp" width="${width}" height="${height}"/>
        </svg>
        ${print}
        ${pose === 20 ? `<clipPath id="${filterId}-edge"><path d="M0 14H136V0H196V308H0Z"/></clipPath>` : ''}
        ${pose === 33 ? `<clipPath id="${filterId}-edge"><path d="M0 0H252V301H81V313H0Z"/></clipPath>` : ''}
      </defs>
      <g${pose === 20 || pose === 33 ? ` clip-path="url(#${filterId}-edge)"` : ''}>
        <use href="#${filterId}-source" filter="url(#${filterId})"/>
        ${print ? `<rect width="100%" height="100%" opacity=".62" fill="url(#${filterId}-print)" mask="url(#${filterId}-mask)"/>` : ''}
      </g>
    </svg>
  </span>`;
}
