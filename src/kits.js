import { E, url } from './ui.js';
import { icon } from './graphics.js';

export const kitColors = new Map([
  ['isker', '#137451'],
  ['supros', '#1cbad1'],
  ['barsy', '#eda627'],
  ['egmg', '#8d69bf'],
  ['kursai', '#db602d'],
  ['dostyq', '#ede6d0'],
  ['silleno', '#356ad7'],
  ['wolves', '#a53d56'],
]);

export const lockerCopy = {
  ru: {
    room: 'Раздевалка команд', open: 'Открыть шкафчик', close: 'Закрыть шкафчик',
    jersey: 'Баскетбольная майка', front: 'Спереди', back: 'Сзади',
    zoom: 'Приблизить майку', full: 'Показать целиком',
    concept: 'Концепт игровой формы', pending: 'Форма ожидается',
  },
  kk: {
    room: 'Командалардың киім бөлмесі', open: 'Шкафты ашу', close: 'Шкафты жабу',
    jersey: 'Баскетбол жейдесі', front: 'Алдынан', back: 'Артынан',
    zoom: 'Жейдені жақындату', full: 'Толық көрсету',
    concept: 'Ойын жейдесінің үлгісі', pending: 'Жейде үлгісі күтілуде',
  },
};

export const lockerPhoto = (id, back = false) =>
  '/assets/locker-room/' + (back ? 'back/' : '') + encodeURIComponent(id) + '.webp';

function nameplate(team) {
  return `<span class="locker-nameplate"><span>${E(team.name)}</span></span>`;
}

function inside(team, copy, eager, profile) {
  const description = profile ? copy.jersey + ' · ' + team.name + ' · ' + copy.front : '';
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
    return `<a class="locker-bay locker-choice" href="${E(url('teams', { team: team.id }))}" data-team="${E(team.id)}" data-open="${open}" aria-controls="locker-team-info"${team.id === selectedId ? ' aria-current="true"' : ''} aria-label="${E(team.name)}" style="--club-color:${kitColors.get(team.id) || '#8e9186'}">
      ${nameplate(team)}
      <span class="locker-well">${inside(team, copy, open, false)}</span>
    </a>`;
  }).join('');
  return `<nav class="locker-room" id="locker-directory" aria-label="${E(copy.room)}"><div class="locker-bank">${lockers}</div></nav>`;
}

export function lockerProfile(team, lang) {
  const copy = lockerCopy[lang];
  return `<figure class="club-locker" id="locker-profile" data-team="${E(team.id)}" data-name="${E(team.name)}" style="--club-color:${kitColors.get(team.id) || '#8e9186'}">
    <div class="locker-bay" data-open="true">${nameplate(team)}
      <div class="locker-well">${inside(team, copy, true, true)}
        <button type="button" class="locker-switch" data-switch-door aria-expanded="true" aria-controls="team-locker-interior" hidden><span>${icon('locker', 15)}<span data-door-label>${E(copy.close)}</span></span></button>
      </div>
    </div>
    <figcaption class="locker-caption"><span>${E(copy.concept)}</span>
      <span class="locker-views" hidden>
        <button type="button" data-side>${E(copy.back)}</button>
        <button type="button" data-zoom aria-pressed="false" aria-label="${E(copy.zoom)}" title="${E(copy.zoom)}"><span aria-hidden="true">+</span></button>
      </span>
    </figcaption>
  </figure>`;
}
