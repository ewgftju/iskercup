import { roster } from './ui.js';
import { localText } from './league.js';

// Pixel bounds of the sixteen independent silhouettes on the transparent sheet.
const frames = [
  [20, 70, 298, 245], [364, 7, 236, 311], [725, 7, 104, 312], [954, 59, 260, 256],
  [64, 320, 183, 318], [373, 319, 202, 316], [655, 388, 269, 240], [994, 335, 191, 300],
  [53, 650, 263, 264], [332, 644, 275, 285], [675, 665, 207, 260], [931, 690, 303, 226],
  [80, 949, 174, 294], [328, 964, 274, 287], [668, 970, 229, 277], [1002, 940, 175, 316],
];

// Ink for the jersey, then the club's accent on the printed card.
const inks = new Map([
  ['isker',  ['#6933ac', '#9251bf']],
  ['pride',  ['#28242b', '#f3ae08']],
  ['supros', ['#067f92', '#23aab3']],
  ['egmg',   ['#168152', '#32a36d']],
  ['dostyq', ['#1b2730', '#0cc5bf']],
  ['kursai', ['#058edc', '#169fed']],
  ['barsy',  ['#0b4132', '#008756']],
]);

// Work from the whole roster in a fixed locale so filters, language and pagination
// cannot reassign a pose. Avoid repeats within a club and among nearby cards.
const byRoster = new WeakMap();
function assign(players) {
  const choices = [14, 1, 6, 9, 4, 10, 15, 8, 0, 5, 3, 12, 7, 13, 2, 11];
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

function renderPose(pose, team, filterId) {
  const [x, y, w, h] = frames[pose];
  const [shirt, accent] = inks.get(team) || ['#465e6b', '#6f8793'];
  // Only the uniform has a strong blue channel. Keep the orange ball, neutral skin
  // and black ink, including the original alpha at the edge of each silhouette.
  const [r, g, b] = shirt.slice(1).match(/../g).map(hex => (parseInt(hex, 16) / 209).toFixed(3));
  return `<span class="street-art" data-pose="${pose}" style="--print:${accent}" aria-hidden="true">
    <svg class="street-figure" viewBox="0 0 ${w} ${h}" focusable="false">
      <defs><filter id="${filterId}" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}">
        <feColorMatrix values="0 0 ${r} 0 0  0 0 ${g} 0 0  0 0 ${b} 0 0  -5 0 5 0 -.3"/>
        <feComposite in2="SourceGraphic" operator="atop"/>
      </filter></defs>
      <g filter="url(#${filterId})">
        <svg width="${w}" height="${h}" viewBox="${x} ${y} ${w} ${h}" overflow="hidden">
          <image href="/assets/players/streetball.webp" width="1246" height="1263"/>
        </svg>
      </g>
    </svg>
  </span>`;
}
