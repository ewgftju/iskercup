import { E, url } from './ui.js';
import { jerseyNumber } from './league.js';
import { icon } from './graphics.js';

const suprosKits = {
  white: { body: '#f1f3f2', trim: '#277d90', stripe: '#a1b0bb' },
  teal: { body: '#277d90', trim: '#f1f3f2', stripe: '#77aab6' },
};

const barsyKits = {
  white: { body: '#f7f8f6', trim: '#13894c', stripe: '#268a56', ink: '#065c33' },
  dark: { body: '#0b1b1c', trim: '#149452', stripe: '#075035', ink: '#ffffff' },
};
const lockerVariants = new Map([['supros', suprosKits], ['barsy', barsyKits]]);

const iskerKit = { body: '#49317f', trim: '#edca38', stripe: '#332345', ink: '#fff8e8' };
const egmgKit = {
  body: '#143f34', stripe: '#299b79', trim: '#ffffff', ink: '#ffffff', wideStripes: true,
};
const prideKit = { body: '#151516', trim: '#f6bd0d', scrollwork: true };
const kursayKit = { body: '#078bc5', trim: '#ffe329', ink: '#ffffff', chevrons: true };
const dostyqKit = { body: '#090a0e', trim: '#00edf0', ink: '#ffffff', splash: true };
const clubSamples = new Map([
  ['isker', [iskerKit]], ['supros', [suprosKits.teal, suprosKits.white]],
  ['barsy', [barsyKits.dark, barsyKits.white]],
  ['egmg', [egmgKit]], ['kursai', [kursayKit]],
  ['dostyq', [dostyqKit]], ['pride', [prideKit]],
]);
export const primarySample = id => clubSamples.get(id)?.[0];

export const kitColors = new Map(
  Array.from(clubSamples, ([club, [primary]]) => [club, primary.body])
);

const demoKits = [
  { body: '#076d67', trim: '#fff0bb', numbers: [4, 11, 23, 8, 34] },
  { body: '#fff1d3', trim: '#973d33', numbers: [6, 14, 9, 22, 31] },
];
const channels = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
function colourDistance(a, b) {
  const other = channels(b);
  return Math.hypot(...channels(a).map((n, i) => n - other[i]));
}
const alternate = (color) => colourDistance(color, '#fff1d3') > 210 ? '#fff1d3' : '#173e46';

export function courtUniforms(teams, lineups = [[], []]) {
  const uniforms = teams.map((team, side) => {
    const demo = demoKits[side];
    const body = [team?.kitColor, kitColors.get(team?.id), team?.color]
      .find((value) => /^#[0-9a-f]{6}$/i.test(value)) || demo.body;
    const sample = clubSamples.get(team?.id)?.find(kit => kit.body === body.toLowerCase());
    const colours = sample || { body, trim: team ? alternate(body) : demo.trim };
    // Use demo numbers only for anonymous players, never for a missing registration number.
    const numbers = demo.numbers.map((n, i) => {
      const player = lineups[side]?.[i];
      return player ? jerseyNumber(player) : n;
    });
    return { ...colours, numbers };
  });
  // Use Barsy's white alternate against dark kits, including ISKER purple.
  const minimumDistance = uniforms.some(kit => kit.body === barsyKits.dark.body) ? 135 : 86;
  if (colourDistance(uniforms[0].body, uniforms[1].body) >= minimumDistance) return uniforms;
  // Large contrasting prints distinguish two dark strips even when their base cloth matches.
  if (uniforms.every(kit => kit.splash || kit.scrollwork || kit.wideStripes) &&
      colourDistance(uniforms[0].trim, uniforms[1].trim) >= 160) return uniforms;
  // Prefer a submitted alternate; an explicit custom kit still takes precedence.
  if (teams.every(Boolean)) {
    for (const [side, team] of teams.entries()) {
      const samples = clubSamples.get(team.id);
      if (!samples?.some(kit => kit.body === uniforms[side].body)) continue;
      const other = samples.find(kit => colourDistance(kit.body, uniforms[1 - side].body) >= minimumDistance);
      if (other) {
        uniforms[side] = { ...other, numbers: uniforms[side].numbers };
        return uniforms;
      }
    }
  }
  // Change the placeholder or concept first so a club can wear its submitted strip.
  const change = !teams[0] || (!clubSamples.has(teams[0].id) && clubSamples.has(teams[1]?.id)) ? 0 : 1;
  const { body: trim, numbers } = uniforms[change];
  uniforms[change] = { body: alternate(uniforms[1 - change].body), trim, numbers };
  return uniforms;
}

export const lockerCopy = {
  ru: {
    room: 'Раздевалка команд', open: 'Открыть шкафчик', close: 'Закрыть шкафчик',
    jersey: 'Баскетбольная майка', front: 'Спереди', back: 'Сзади',
    zoom: 'Приблизить майку', full: 'Показать целиком',
    concept: 'Концепт игровой формы', pending: 'Форма ожидается',
    uniform: 'Игровая форма', colour: 'Цвет майки', white: 'Белая', teal: 'Бирюзовая', dark: 'Тёмная',
    sample: 'Образец команды',
    designs: { isker: 'Фиолетовая в полоску', egmg: 'Тёмно-зелёная в полоску с белой окантовкой', kursai: 'Голубая с жёлтой окантовкой и косыми полосами по бокам', pride: 'Чёрно-жёлтая с орнаментом', dostyq: 'Чёрная с бирюзовыми брызгами' },
  },
  kk: {
    room: 'Командалардың киім бөлмесі', open: 'Шкафты ашу', close: 'Шкафты жабу',
    jersey: 'Баскетбол жейдесі', front: 'Алдынан', back: 'Артынан',
    zoom: 'Жейдені жақындату', full: 'Толық көрсету',
    concept: 'Ойын жейдесінің үлгісі', pending: 'Жейде үлгісі күтілуде',
    uniform: 'Ойын формасы', colour: 'Жейденің түсі', white: 'Ақ', teal: 'Көкшіл жасыл', dark: 'Қара',
    sample: 'Команда ұсынған үлгі',
    designs: { isker: 'Күлгін, тік жолақты', egmg: 'Ақ жиекті, тік жолақты қою жасыл жейде', kursai: 'Сары жиекті, бүйірінде қиғаш жолақтары бар көгілдір жейде', pride: 'Қара-сары, оюлы', dostyq: 'Көгілдір шашыраңқы өрнегі бар қара жейде' },
  },
};

export function lockerPhoto(id, back = false, colour = 'white') {
  const variants = lockerVariants.get(id);
  if (colour !== 'white' && variants && Object.hasOwn(variants, colour)) {
    return '/assets/locker-room/' + id + '/' + colour + '-' + (back ? 'back' : 'front') + '.webp';
  }
  return '/assets/locker-room/' + (back ? 'back/' : '') + encodeURIComponent(id) + '.webp';
}

export function jerseyDescription(id, name, copy, back = false, colour = 'white') {
  const design = lockerVariants.has(id) ? copy[colour] : copy.designs[id];
  return [copy.jersey, name, design, back ? copy.back : copy.front].filter(Boolean).join(' · ');
}

function lockerColours(id) {
  return `--club-color:${kitColors.get(id) || '#8e9186'};--club-edge:${primarySample(id)?.trim || 'var(--club-color)'}`;
}

function nameplate(team) {
  return `<span class="locker-nameplate"><span>${E(team.name)}</span></span>`;
}

function inside(team, copy, eager, profile) {
  const description = profile ? jerseyDescription(team.id, team.name, copy) : '';
  const image = kitColors.has(team.id)
    ? `<img class="locker-photo" src="${lockerPhoto(team.id)}" width="768" height="1024" alt="${E(description)}" loading="${eager ? 'eager' : 'lazy'}" decoding="async" draggable="false">`
    : `<span class="locker-pending">${E(copy.pending)}</span>`;
  return `<span class="locker-interior"${profile ? ' id="team-locker-interior"' : ''}>${image}</span>
    <span class="locker-shade" aria-hidden="true"></span><span class="locker-door" aria-hidden="true"></span>`;
}

export function kitDirectory(teams, lang, selectedId) {
  if (!teams.length) return '';
  const copy = lockerCopy[lang];
  const selected = teams.find((team) => team.id === selectedId) || teams[0];
  const lockers = teams.map((team) => {
    const open = team === selected;
    return `<a class="locker-bay locker-choice" href="${E(url('teams', { team: team.id }))}" data-team="${E(team.id)}" data-open="${open}" aria-controls="locker-team-info"${team.id === selectedId ? ' aria-current="true"' : ''} aria-label="${E(team.name)}" style="${lockerColours(team.id)}">
      ${nameplate(team)}
      <span class="locker-well">${inside(team, copy, open, false)}</span>
    </a>`;
  }).join('');
  return `<nav class="locker-room" id="locker-directory" aria-label="${E(copy.room)}"><div class="locker-bank">${lockers}</div></nav>`;
}

export function lockerProfile(team, lang) {
  const copy = lockerCopy[lang];
  const variants = lockerVariants.get(team.id);
  const caption = variants ? copy.uniform : clubSamples.has(team.id) ? copy.sample : copy.concept;
  const colours = variants ? `<span class="locker-colours" role="group" aria-label="${E(copy.colour)}">
    ${Object.entries(variants).map(([id, kit]) => `<button type="button" data-kit-colour="${id}" aria-pressed="${id === 'white'}"><i aria-hidden="true" style="--swatch:${kit.body}"></i>${E(copy[id])}</button>`).join('')}
  </span>` : '';
  return `<figure class="club-locker" id="locker-profile" data-team="${E(team.id)}" data-name="${E(team.name)}" style="${lockerColours(team.id)}">
    <div class="locker-bay" data-open="true">${nameplate(team)}
      <div class="locker-well">${inside(team, copy, true, true)}
        <button type="button" class="locker-switch" data-switch-door aria-expanded="true" aria-controls="team-locker-interior" hidden><span>${icon('locker', 15)}<span data-door-label>${E(copy.close)}</span></span></button>
      </div>
    </div>
    <figcaption class="locker-caption${variants ? ' locker-caption-variants' : ''}"><span>${E(caption)}</span>
      <span class="locker-views" hidden>
        ${colours}
        <button type="button" data-side>${E(copy.back)}</button>
        <button type="button" data-zoom aria-pressed="false" aria-label="${E(copy.zoom)}" title="${E(copy.zoom)}"><span aria-hidden="true">+</span></button>
      </span>
    </figcaption>
  </figure>`;
}
