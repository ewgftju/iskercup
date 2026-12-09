import { E } from './ui.js';
import { icon } from './graphics.js';

export const kitColors = new Map([
  ['isker', ['#117250', '#f5e8c4']],
  ['supros', ['#16b5ce', '#182d4a']],
  ['barsy', ['#f1ae39', '#173d37']],
  ['egmg', ['#7953b5', '#d4d8df']],
  ['kursai', ['#dc592e', '#faf0d7']],
  ['dostyq', ['#f5edd9', '#157975']],
  ['silleno', ['#2457b5', '#f1efe7']],
  ['wolves', ['#9b2e4b', '#d6dfe4']],
]);
export const kitCopy = {
  ru: {
    room: 'Раздевалка команд',
    open: 'Открыть профиль',
    select: 'Выберите команду',
    concept: 'Концепты игровых маек',
    sample: 'Образец игровой майки',
    views: 'Вид майки',
    uniform: 'Майка',
    locker: 'Шкафчик',
    front: 'Спереди',
    back: 'Сзади',
    inspectLocker: 'Осмотреть шкафчик в 3D',
    left: 'Повернуть влево',
    right: 'Повернуть вправо',
    reset: 'Исходный ракурс',
    lockerAlt: 'Шкафчик команды',
    kitAlt: 'Игровая майка',
    detail: 'Приблизить майку',
    full: 'Показать майку целиком',
    loading: 'Загружаем шкафчик',
    fallback: 'Доступно изображение шкафчика.',
  },
  kk: {
    room: 'Командалардың киім бөлмесі',
    open: 'Команда парақшасын ашу',
    select: 'Команданы таңдаңыз',
    concept: 'Ойын жейделерінің үлгілері',
    sample: 'Ойын жейдесінің үлгісі',
    views: 'Жейде көрінісі',
    uniform: 'Жейде',
    locker: 'Шкаф',
    front: 'Алдынан',
    back: 'Артынан',
    inspectLocker: 'Шкафты 3D форматында көру',
    left: 'Солға бұру',
    right: 'Оңға бұру',
    reset: 'Бастапқы ракурс',
    lockerAlt: 'Команданың шкафы',
    kitAlt: 'Ойын жейдесі',
    detail: 'Жейдені жақындату',
    full: 'Жейдені толық көрсету',
    loading: 'Шкаф жүктелуде',
    fallback: 'Шкафтың суретін көруге болады.',
  },
};
export const kitImage = (view, id) => `/assets/kits/${view}/${encodeURIComponent(id)}.webp`;

// Show the studio photograph before the locker controls mount.
export function kitStage(team, lang, mode, profileLink = false) {
  const copy = kitCopy[lang],
    known = kitColors.has(team.id);
  const alt = `${mode === 'locker' ? copy.lockerAlt : copy.kitAlt} · ${team.name}`;
  const tag = profileLink ? 'a' : 'div';
  const surfaceAttrs = profileLink
    ? `href="#team/${encodeURIComponent(team.id)}" draggable="false" aria-label="${E(copy.open + ' · ' + team.name)}"`
    : `role="group" aria-label="${E(alt)}"`;
  return `<div id="kit-stage" class="kit-stage" data-mode="${mode}" data-selected="${E(team.id)}" data-live="false">
    <${tag} class="kit-photo" data-photo ${surfaceAttrs}>
      <img data-still decoding="async" draggable="false" ${known ? `src="${kitImage(mode === 'locker' ? 'locker' : 'front', team.id)}"` : 'hidden'} alt="${E(alt)}">
      <span data-monogram ${known ? 'hidden' : ''}>${E(team.code || team.name)}</span><canvas data-model aria-hidden="true" hidden></canvas>
    </${tag}>
    <div class="kit-tabs" role="group" aria-label="${E(copy.views)}" hidden>
      <button type="button" data-mode="uniform">${icon('layers', 15)}${E(copy.uniform)}</button>
      <button type="button" data-mode="locker">${icon('locker', 15)}${E(copy.locker)}</button>
    </div>
    <div class="kit-stage-tools" data-locker-tools hidden>
      <button type="button" data-start>${icon('rotate', 16)}<span>${E(copy.inspectLocker)}</span></button>
      <div class="kit-orbit" data-orbit hidden>
        <button type="button" data-move="-1" aria-label="${E(copy.left)}" title="${E(copy.left)}"><span class="kit-mirror">${icon('chev', 15)}</span></button>
        <button type="button" data-move="0" aria-label="${E(copy.reset)}" title="${E(copy.reset)}">360°</button>
        <button type="button" data-move="1" aria-label="${E(copy.right)}" title="${E(copy.right)}">${icon('chev', 15)}</button>
      </div>
      <span class="kit-loading" role="status" data-loading hidden>${E(copy.loading)}</span>
    </div>
    <div class="kit-stage-tools" data-uniform-tools hidden>
      <button type="button" data-flip>${E(copy.back)}</button>
      <button type="button" class="kit-zoom" data-detail aria-pressed="false" aria-label="${E(copy.detail)}" title="${E(copy.detail)}"><span aria-hidden="true">+</span></button>
    </div>
    <span class="sr" aria-live="polite" data-status></span>
  </div>`;
}

export function kitDirectory(teams, lang, selectedId) {
  if (!teams.length) return '';
  const team = teams.find((t) => t.id === selectedId) || teams[0];
  const copy = kitCopy[lang],
    palette = kitColors.get(team.id) || ['#596764', '#b7b7a3'];
  const cards = teams
    .map((t) => {
      const fullName = E(t.name),
        primary = kitColors.get(t.id)?.[0] || '#596764';
      const label =
        t.id === 'barsy'
          ? `<span class="kit-full-name">${fullName}</span><span class="kit-short-name">${lang === 'ru' ? 'Барсы Фарм' : 'Барыстар Фарм'}</span>`
          : fullName;
      return `<a class="kit-choice" data-team="${E(t.id)}" data-preview="${t === team}" href="#team/${encodeURIComponent(t.id)}" aria-label="${fullName}" style="--choice:${primary}">
      <span class="kit-tile-figure" aria-hidden="true">${kitColors.has(t.id) ? `<img src="${kitImage('front', t.id)}" loading="lazy" decoding="async" alt="">` : E(t.code || t.name)}</span>
      <span class="kit-tile-name">${label}</span></a>`;
    })
    .join('');
  return `<section class="kit-room" aria-label="${E(copy.room)}" style="--kit-color:${palette[0]};--kit-trim:${palette[1]}">
    ${kitStage(team, lang, 'locker', true)}
    <div class="kit-rail"><div class="kit-active"><span class="kit-swatches" aria-hidden="true"><i></i><i></i></span><h2 data-name>${E(team.name)}</h2></div>
    <div class="kit-choose"><h3>${E(copy.select)}</h3><nav class="kit-list" aria-label="${E(copy.select)}">${cards}</nav></div>
    <p class="kit-concept">${E(copy.concept)}</p></div></section>`;
}
