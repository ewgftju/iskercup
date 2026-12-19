import { jerseyNumber } from '../src/league.js';
import { streetballArt } from '../src/streetball.js';

let nextCard = 0;

const words = {
  ru: {
    section: 'О профессии и баскетболе',
    sample: 'Образец карточки',
    card: 'Карточка игрока',
    day: 'Вне площадки',
    sport: 'На паркете',
    profession: 'Профессия',
    team: 'Команда',
    number: 'Игровой номер',
    unset: 'Не указан',
    position: 'Позиция',
    height: 'Рост',
    role: 'Роль в команде',
    hometown: 'Родной город',
    individual: 'Личная статистика',
    flipToSport: 'Перевернуть на спортивную сторону',
    flipToDay: 'Перевернуть на сторону «Вне площадки»',
    action: 'Перевернуть карточку',
    showJersey: 'Показать майку',
    showPlayer: 'Показать игрока',
    jersey: 'Игровая майка',
    sides: ['Вне площадки', 'Баскетбол'],
    stats: {
      pts: 'Очки',
      reb: 'Подборы',
      ast: 'Передачи',
      stl: 'Перехваты',
      blk: 'Блок-шоты',
      eff: 'Эффективность',
    },
  },
  kk: {
    section: 'Кәсіп пен баскетбол туралы',
    sample: 'Карточка үлгісі',
    card: 'Ойыншы карточкасы',
    day: 'Алаңнан тыс',
    sport: 'Алаңда',
    profession: 'Мамандығы',
    team: 'Команда',
    number: 'Ойын нөмірі',
    unset: 'Көрсетілмеген',
    position: 'Позициясы',
    height: 'Бойы',
    role: 'Командадағы рөлі',
    hometown: 'Туған жері',
    individual: 'Жеке статистика',
    flipToSport: 'Ойыншының спорттық жағын ашу',
    flipToDay: '«Алаңнан тыс» жағын ашу',
    action: 'Карточканы аудару',
    showJersey: 'Жейдені көрсету',
    showPlayer: 'Ойыншыны көрсету',
    jersey: 'Ойын жейдесі',
    sides: ['Алаңнан тыс', 'Баскетбол'],
    stats: {
      pts: 'Ұпай',
      reb: 'Доп алу',
      ast: 'Нәтижелі пас',
      stl: 'Допты қағып алу',
      blk: 'Блок-шот',
      eff: 'Тиімділік',
    },
  },
};

const css = `
.ic-player {
  --pc-paper: #f3ead7;
  --pc-ink: #16252d;
  position: relative; width: 100%; min-width: 0; container-type: inline-size;
  background: #e9e5d8; color: var(--pc-ink); font: inherit;
}
.ic-player *, .ic-player *::before, .ic-player *::after { box-sizing: border-box; }
.ic-player [hidden] { display:none !important; }
.ic-player__grid {
  display: grid; grid-template-columns: minmax(180px,.86fr) minmax(0,1.14fr);
  gap: clamp(18px,5cqw,70px); align-items: center; padding: clamp(20px,4.25cqw,54px);
  background: linear-gradient(110deg,#d6d7c9,#e7e4d7 41%,#f1ebdd 71%);
}
.ic-player__stage { display: grid; justify-items: center; }
.ic-player__flip {
  width: min(100%,282px); display: grid; justify-items: center; gap: 10px; margin:0;
  padding: 0; border: 0; border-radius: 0; background: transparent; color: var(--pc-ink);
  font: inherit; cursor: pointer; touch-action: manipulation; perspective: 970px;
}
.ic-player__flip:focus-visible { outline: 3px solid #a3411a; outline-offset: 7px; }
div.ic-player__flip { cursor:default; }
.ic-player__object {
  width: 100%; display: block; position: relative; aspect-ratio: 228 / 300;
  transform-style: preserve-3d; transform: rotateY(0deg); transition: transform .64s cubic-bezier(.48,.02,.48,.98);
}
.ic-player__flip[data-side="sport"] .ic-player__object { transform: rotateY(180deg); }
.ic-player__face, .ic-player__image {
  display: block; position: absolute; inset: 0; width: 100%; height: 100%; margin: 0;
}
.ic-player__face {
  overflow: hidden; border-radius: 6px; outline: 1px solid #697166; outline-offset:-1px;
  box-shadow: 2px 7px 12px rgba(21,32,33,.22),0 1px 3px rgba(21,32,33,.3);
  transition: visibility 0s .32s;
}
.ic-player__day { transform: translateZ(.8px); visibility: visible; background: #b8c4b7; }
.ic-player__sport { transform: rotateY(180deg) translateZ(.8px); visibility: hidden; background: #273a42; }
.ic-player__flip[data-side="sport"] .ic-player__day { visibility: hidden; }
.ic-player__flip[data-side="sport"] .ic-player__sport { visibility: visible; }
.ic-player__image { object-fit: cover; object-position: center 35%; }
.ic-player__action {
  background:var(--fibre),color-mix(in srgb, var(--pc-kit) 10%, var(--card));
  display:grid; grid-template-rows:auto 1fr auto;
}
.ic-player__action .street-art { position:relative; inset:auto; grid-row:2; }
.ic-player__action .street-art::before, .ic-player__action .street-art::after { position:absolute; }
.ic-player__action .ic-player__credit { position:relative; grid-row:3; }
.ic-player__action .street-art::before, .ic-player__action .street-art::after { width:85%; }
.ic-player__action .street-figure { width:94%; height:96%; }
.ic-player__stamp {
  grid-row:1; margin:0 5%; padding:3.5% 0; display:flex; justify-content:space-between;
  align-items:center; gap:5px; border-bottom:1px solid var(--rule); color:var(--ink);
  font:700 clamp(.9rem,2.6cqw,1.08rem)/1 Court,Impact,sans-serif;
  letter-spacing:.04em; text-transform:uppercase; text-align:left;
}
.ic-player__stamp b { white-space:nowrap; }
.ic-player__action .ic-player__credit {
  background:color-mix(in srgb, var(--pc-kit) 74%, #10141c);
  color:white; border-top:3px solid var(--pc-trim);
}
.ic-player__face > svg { display:block; position:absolute; inset:0; width:100%; height:100%; }
.ic-player__credit {
  position: absolute; bottom: 0; left: 0; right: 0; display: flex; align-items: center; justify-content: space-between;
  gap:6px; padding: 8px 10px; font: 650 clamp(.7rem,1.3cqw,.78rem)/1.15 system-ui,sans-serif; text-transform: uppercase; letter-spacing:.035em;
  color:#efe7d5; background:#23343b; text-align:left;
}
.ic-player__sport .ic-player__credit { color:#1a2931; background:#eea36a; }
.ic-player__fabric {
  position:absolute; inset:0; display:grid; align-content:center; justify-items:center; gap:6px;
  padding:12% 5% 18%;
  color:#fff1d6;
  background:linear-gradient(150deg,#0c141f08,#0c141f44),url('/assets/players/jersey-knit.webp') center/cover,var(--pc-kit,#486c68);
  background-blend-mode:normal,multiply,normal;
}
.ic-player[data-kit-print="stripe"] .ic-player__fabric {
  background-image:repeating-linear-gradient(90deg,transparent 0 7.8%,var(--pc-stripe) 7.8% 8.35%),url('/assets/players/jersey-knit.webp');
}
.ic-player[data-kit-print="wide"] .ic-player__fabric {
  color: var(--pc-number);
  background-image:linear-gradient(90deg,transparent 0 18%,var(--pc-stripe) 18% 22%,transparent 22% 38%,
    var(--pc-stripe) 38% 42%,transparent 42% 58%,var(--pc-stripe) 58% 62%,transparent 62% 78%,
    var(--pc-stripe) 78% 82%,transparent 82%),url('/assets/players/jersey-knit.webp');
}
.ic-player[data-kit-print="wide"] .ic-player__insignia::after {
  content:'ATYRAU'; display:block; font-size:.77em; margin-top:3px;
}
.ic-player[data-kit-print="scrollwork"] .ic-player__fabric {
  background-image:linear-gradient(to top,var(--pc-trim) 2%,transparent 34%),url('/assets/players/jersey-knit.webp');
}
.ic-player[data-kit-print="splash"] .ic-player__fabric {
  color: var(--pc-number);
  background: var(--pc-kit) url('/assets/players/dostyq-knit.webp') center/cover;
}
.ic-player[data-kit-print="chevrons"] .ic-player__fabric {
  color:var(--pc-number);
  border-top:6px solid var(--pc-trim);
}
.ic-player[data-kit-print="chevrons"] .ic-player__fabric::before,
.ic-player[data-kit-print="chevrons"] .ic-player__fabric::after {
  content:""; position:absolute; top:0; left:0; bottom:0; width:6%;
  background:linear-gradient(var(--pc-trim),var(--pc-trim)) top/100% 33% no-repeat,
    linear-gradient(var(--pc-trim),var(--pc-trim)) bottom/100% 36% no-repeat,
    repeating-linear-gradient(53deg,transparent 0 10px,var(--pc-trim) 10px 21px);
}
.ic-player[data-kit-print="chevrons"] .ic-player__fabric::after {
  left:auto; right:0; transform:scaleX(-1);
}
.ic-player__insignia, .ic-player__digits {
  width:100%; text-align:center; font-family:Court,Impact,sans-serif; font-weight:700; line-height:.96;
  text-shadow:0 1px 2px #07171d,1px 2px 0 #1c2b2e;
}
.ic-player__insignia { font-size:clamp(1.15rem,3cqw,1.85rem); text-transform:uppercase; letter-spacing:.06em; }
.ic-player__digits { font-size:clamp(5rem,16cqw,9rem); color:var(--pc-number,inherit); -webkit-text-stroke:1px #243134; }
.ic-player__fabric + .ic-player__credit { background:#17282a; color:#fff2dd; border-top:3px solid var(--pc-trim,var(--pc-kit)); }
.ic-player__credit span:last-child { white-space:nowrap; }
.ic-player__turn {
  display: inline-flex; align-items:center; gap: 8px; min-height:27px;
  font:600 .875rem/1.2 system-ui,sans-serif; color:#26363a;
}
.ic-player__turn svg { flex:none; height:21px; width:21px; }
.ic-player__detail { min-width:0; align-self:center; }
.ic-player__kicker { display:block; color:#586359; font:650 .76rem/1.25 system-ui,sans-serif; letter-spacing:.055em; text-transform:uppercase; }
.ic-player__heading {
  display:block; color:var(--pc-ink); margin:6px 0 clamp(14px,2.4cqw,26px); overflow-wrap:anywhere;
  font:750 clamp(1.5rem,3.9cqw,3rem)/1.03 system-ui,sans-serif; letter-spacing:-.052em;
}
.ic-player__facts,.ic-player__numbers { display:grid; width:100%; margin:0; column-gap: 15px; }
.ic-player__facts { grid-template-columns: repeat(2,minmax(0,1fr)); }
.ic-player__facts div,.ic-player__numbers div { min-width:0; border-top:1px solid #9da59a; padding:6px 0 8px; }
.ic-player__detail dt { margin:0; color:#4d5a57; font:500 .84rem/1.2 system-ui,sans-serif; overflow-wrap:anywhere; }
.ic-player__detail dd { margin:4px 0 0; color:#25373d; overflow-wrap:anywhere; font:650 1rem/1.2 system-ui,sans-serif; }
.ic-player__stat-title { display:block; margin: 12px 0 7px; color:#293a3e; font:650 .89rem/1.2 system-ui,sans-serif; }
.ic-player__numbers { grid-template-columns:repeat(3,minmax(0,1fr)); }
.ic-player__numbers dd { font-variant-numeric:tabular-nums; }
.ic-player__announce {
  position:absolute; margin:-1px; width:1px; height:1px; padding:0; overflow:hidden; clip:rect(0,0,0,0); white-space:nowrap;
}
@container(max-width: 610px) {
  .ic-player__grid { gap:18px; padding:16px; }
  .ic-player__flip { max-width:214px; }
  .ic-player__heading { font-size:clamp(1.3rem,4.7cqw,1.7rem); }
  .ic-player__facts,.ic-player__numbers { column-gap:8px; }
  .ic-player__numbers { grid-template-columns: repeat(2,minmax(0,1fr)); }
}
@container(max-width: 470px) {
  .ic-player__grid { grid-template-columns:1fr; gap:17px; }
  .ic-player__flip { max-width:196px; }
  .ic-player__heading { margin-bottom:12px; }
  .ic-player__numbers { grid-template-columns: repeat(3,minmax(0,1fr)); }
}
@media(prefers-reduced-motion:reduce) {
  .ic-player__object, .ic-player__face { transition:none !important; }
}
@media(forced-colors:active) {
  .ic-player__flip:focus-visible { outline:3px solid Highlight; }
  .ic-player__face { outline:1px solid CanvasText; }
}
`;

function workplaceDrawing(id) {
  return `<svg viewBox="0 0 228 300" aria-hidden="true" focusable="false"><defs>
    <linearGradient id="${id}-stock" x2="96%" y2="100%"><stop stop-color="#9baea5"/><stop offset=".55" stop-color="#d9d6bf"/><stop offset="1" stop-color="#b5b9a7"/></linearGradient>
    <linearGradient id="${id}-strap" x2="94%" y2="40%"><stop stop-color="#ca623f"/><stop offset=".27" stop-color="#ed8a55"/><stop offset=".68" stop-color="#c66440"/><stop offset="1" stop-color="#91482e"/></linearGradient>
    <linearGradient id="${id}-nickel" x2="70%" y2="100%"><stop stop-color="#5a6a69"/><stop offset=".2" stop-color="#e1e1c9"/><stop offset=".42" stop-color="#74817b"/><stop offset=".61" stop-color="#f4e6c6"/><stop offset="1" stop-color="#69766e"/></linearGradient>
    <linearGradient id="${id}-idstock" x2="68%" y2="100%"><stop stop-color="#f5ecd6"/><stop offset="1" stop-color="#c3c4b7"/></linearGradient>
    <pattern id="${id}-daygrain" width="6" height="4" patternUnits="userSpaceOnUse"><path d="M0 .7h6m-5.6 2.3h2.4" stroke="#556b65" stroke-opacity=".14" stroke-width=".25"/><circle cx="3.5" cy="2.6" r=".45" fill="#f4ecd6" opacity=".32"/></pattern>
  </defs>
  <rect width="228" height="300" fill="url(#${id}-stock)"/>
  <g fill="none" stroke="#eff0dc" stroke-opacity=".5" stroke-width="1.1"><circle cx="198" cy="176" r="106"/><circle cx="198" cy="176" r="96"/><path d="M197 0v278M0 176h228"/></g>
  <rect width="228" height="300" fill="url(#${id}-daygrain)"/>
  <g transform="translate(2.4 3.7)" opacity=".2" fill="#27372f"><path d="M49-11l37-3 39 106-19 6z"/><path d="M162-6l36 1-70 101-17-9z"/><rect x="49" y="110" width="133" height="140" rx="9" transform="rotate(-9 116 110)"/></g>
  <path d="M38-11l32-2 51 105-15 8Z" fill="url(#${id}-strap)" stroke="#824c35" stroke-width=".8"/>
  <path d="M45-9l64.8 105m-44-107 49.3 104" fill="none" stroke="#f5b383" stroke-opacity=".72" stroke-width=".85" stroke-dasharray="1.6 1.3"/>
  <path d="M159-7l32 2-65.9 102-17.5-8.1Z" fill="url(#${id}-strap)" stroke="#824c35" stroke-width=".8"/>
  <path d="M165-7l-52.6 97.7m71.5-95.5-60.3 99" fill="none" stroke="#f6b07c" stroke-width=".8" stroke-dasharray="1.5 1.5"/>
  <path d="M106.7 83.9l20.8 8.8-5.4 12.3-19.9-9.4z" fill="#293a3d" stroke="#5c6d69" stroke-width="1.4"/>
  <path d="M113.5 99l4.6 1.8-5.3 10.7-3.2-1.5z" fill="url(#${id}-nickel)" stroke="#5c6a63" stroke-width=".65"/>
  <g transform="rotate(-9 112 114)">
    <rect x="45" y="106" width="134" height="148" rx="7" fill="#74847d" stroke="#697c75" stroke-width=".9"/>
    <rect x="45" y="104" width="134" height="148" rx="7" fill="url(#${id}-idstock)" stroke="#eee9d2" stroke-width="1.4"/>
    <rect x="50" y="109" width="124" height="138" rx="4.5" fill="none" stroke="#82958b" stroke-width=".7"/>
    <rect x="96" y="111" width="31" height="5" rx="2.5" fill="#5b6c63" stroke="#efe8cd" stroke-width="1"/>
    <path d="M107 103l4-5 5.4 2.5 2.2 11.4c.9 3.8-1.5 5.6-4.5 4.9l-4.6-1.2 1.4-3.1 4.3 1.2.7-1.9-2.5-8.9-2.1-.5-2.7 3.2z" fill="url(#${id}-nickel)" stroke="#65746c" stroke-width=".6"/>
    <path d="M59 127h106v76H59z" fill="#344952"/>
    <g fill="none" stroke="#bdc7b4" stroke-width="1.1"><path d="M61.7 130.9h100.6v67.7H61.7z"/><circle cx="112" cy="165" r="15"/><path d="M112 131v67.8m51.1-54h-16.4v41h16.4M62 145h15.8v40.7H62"/><path d="M62 136.4c29.3 2.8 38.1 52 0 56.5m100.7-57.6c-32.5 4.6-38.4 51.2 0 57.7"/></g>
    <path d="M59 207h106" stroke="#bc714e" stroke-width="3"/>
    <text x="58.8" y="226" fill="#23363b" font-family="system-ui,sans-serif" font-size="12.7" font-weight="800" letter-spacing="1.2">ISKER CUP</text>
    <text x="163.5" y="225.8" fill="#455652" font-family="system-ui,sans-serif" font-size="10" font-weight="650" text-anchor="end">5×5</text>
    <path d="M60 234h42m4 0h13m4 0h42" fill="none" stroke="#89998e" stroke-width=".8"/>
  </g></svg>`;
}

function kitDrawing(id) {
  return `<svg viewBox="0 0 228 300" aria-hidden="true" focusable="false"><defs>
   <radialGradient id="${id}-night" cx="35%" cy="16%" r="100%"><stop stop-color="#617878"/><stop offset=".53" stop-color="#364e54"/><stop offset="1" stop-color="#162a32"/></radialGradient>
   <linearGradient id="${id}-knit" x2="90%" y2="48%"><stop stop-color="#263d48"/><stop offset=".19" stop-color="#48626c"/><stop offset=".42" stop-color="#314852"/><stop offset=".65" stop-color="#455e67"/><stop offset=".91" stop-color="#344b54"/><stop offset="1" stop-color="#223741"/></linearGradient>
   <pattern id="${id}-mesh" patternUnits="userSpaceOnUse" width="3.8" height="3.8"><path d="M1 .5l.6.6-.6.9-.6-.9z" fill="#0e2630" opacity=".46"/><path d="M1 2.2l.7-.7" stroke="#acc1b6" stroke-opacity=".28" stroke-width=".4"/></pattern>
   <path id="${id}-fabric" d="M75.8 38.3l-13.3 5.4c1.3 21.2-3.2 37.7-18.4 63.1l9.4 26.9-4.7 99.2c36.5 9.8 88.8 11.8 128.6 1.8l-3.6-100.4 9.4-30.2c-14.1-20-19.2-42.4-20.1-60l-17.9-7.6c-13.3 13.2-49.6 17.3-69.4 1.8Z"/>
  </defs>
  <rect width="228" height="300" fill="url(#${id}-night)"/>
  <g fill="none" stroke="#a3b7af" stroke-opacity=".4" stroke-width=".9"><path d="M0 232.8L228 77.6M0 235.3L228 80.1"/><circle cx="202" cy="165" r="89"/><circle cx="202" cy="165" r="94"/></g>
  <g transform="rotate(3 118 135)">
    <use href="#${id}-fabric" transform="translate(3.7 6.2)" fill="#101e25" opacity=".5"/>
    <use href="#${id}-fabric" fill="url(#${id}-knit)" stroke="#20353d" stroke-width="1.3"/>
    <use href="#${id}-fabric" fill="url(#${id}-mesh)"/>
    <path d="M75.6 38.1c10.1 14 37.2 24.1 54.1 14.1 9-3.9 15.5-11.5 16.9-15.8l-5.1-2.1c-16.6 14.5-45.4 16.5-60.5 1.8Z" fill="#dd9b68"/>
    <path d="M78.6 37.2c14.2 17.8 44.5 23 64.7-1.4" fill="none" stroke="#f1e2bd" stroke-width="2"/>
    <path d="M62.6 43.8c1.5 19.3-5.8 42.6-18.7 63.1l2.9 8.7c17.5-23.8 24.2-52.7 22.9-75.2Z" fill="#dc9866"/>
    <path d="M63.6 43.7c1.1 18.5-5.4 44.3-18.4 64.5" fill="none" stroke="#f1e2bd" stroke-width="1.9"/>
    <path d="M162.8 44.4c.9 21.9 6.9 42.8 20.9 60.1l-2.8 9.7c-14-17.5-23.8-46-25.4-72.7Z" fill="#dc9866"/>
    <path d="M162 44.3c1.9 22.2 6.9 42.6 20.3 61.5" fill="none" stroke="#efdfbb" stroke-width="1.9"/>
    <path d="M46.5 112.5l9.6 15.2c3.2 35 .6 74.8-1.2 101.6l-5.7 3.5 4.2-99.2Z" fill="#223b44"/>
    <path d="M180.7 113.8l-11.6 15.5 1.7 99.1 6.7 6.3-3.8-100.1Z" fill="#1e373f"/>
    <path d="M62.1 108.5q12.7 23.4 1.7 76c2.5-31 3.8-54.7-1.7-76zm26.4 44.1c1.1 30.8-3.9 56.3-12.5 74.2 3.7-23.8 8.4-47.5 12.5-74.2zm58.7 3.8c-4.4 19.5-2.5 50.6 5.3 70.1-3.7-29-5.2-49.5-5.3-70.1zm12-74.3c-5.4 16.6-5.1 34.4.2 52.4-1.8-18.5.8-34.3-.2-52.4z" fill="#1a3039" opacity=".55"/>
    <path d="M50.3 227.1c44.3 10.9 88.4 10.6 125.5 1.4m-126 2.1c43.3 10.8 88.9 10.7 126.4 1.6" fill="none" stroke="#a7b4ad" stroke-opacity=".58" stroke-width=".85"/>
    <path d="M61.7 231.9h18.6v-6.4H61.7Z" fill="#d6d5bf"/><path d="M63.5 228.1h10m-10 1.6h6" stroke="#687a77" stroke-width=".75"/>
    <text x="114" y="94" fill="#e6ddc2" font-family="system-ui,sans-serif" font-size="13" font-weight="700" letter-spacing="1.2" text-anchor="middle">ISKER CUP</text>
    <text data-shirt-number x="114" y="153" fill="#f2e8cc" stroke="#ebba86" stroke-width=".55" font-family="Impact,system-ui,sans-serif" font-weight="850" font-size="56" letter-spacing="-2" text-anchor="middle"></text>
  </g></svg>`;
}

function translated(value, language) {
  if (value == null) return '';
  if (typeof value === 'object')
    return translated(value[language] ?? value.ru ?? value.kk ?? value.en, language);
  return String(value).trim();
}

function optionalPhoto(face, raw, language) {
  const value = translated(raw, language);
  if (!value) return;
  let url;
  try {
    url = new URL(value, document.baseURI);
  } catch {
    return;
  }
  const rasterData = /^data:image\/(png|jpeg|webp|avif|gif);base64,/i.test(value);
  if (!['https:', 'http:', 'blob:'].includes(url.protocol) && !rasterData) return;
  const image = document.createElement('img');
  image.className = 'ic-player__image';
  image.alt = '';
  image.hidden = true;
  image.decoding = 'async';
  image.addEventListener(
    'load',
    () => {
      image.hidden = false;
    },
    { once: true }
  );
  image.addEventListener('error', () => image.remove(), { once: true });
  face.querySelector('.ic-player__credit').before(image);
  image.src = url.href;
}

function entry(list, title, value) {
  const row = document.createElement('div');
  const label = document.createElement('dt');
  const data = document.createElement('dd');
  label.textContent = title;
  data.textContent = value || '—';
  row.append(label, data);
  list.append(row);
}

const flipIcon =
  '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M8.4 6.2c-2 .4-4.3 1.5-5.2 3.3m-.5 3.6c.8 2.8 6.4 4.3 12.3 3.4 4.4-.7 6.6-2.5 6.3-4.1-.2-1.3-1.9-2.4-4.2-2.8M4.3 7.4 3.2 9.9l2.7-.1" stroke-width="1.5"/><path d="m9.3 4.5 5.1-1.3.7 10.7-5.1 1.3z" stroke-width="1.1"/></g></svg>';

export function mountPlayer(root, { lang = 'kk', player = null, inProfile = false, teamName = '', teamColor = '', kit } = {}) {
  const language = lang === 'ru' ? 'ru' : 'kk';
  const copy = words[language];
  const id = 'isker-identity-' + ++nextCard;
  const firstName = translated(player?.name, language);
  const active = player && typeof player === 'object';
  const hasDay = !active || [player.portrait, player.profession, player.hometown].some(value => translated(value, language));
  const illustration = !hasDay && !player.photo ? streetballArt(player) : '';
  const canFlip = hasDay || Boolean(illustration);
  const number = active ? String(jerseyNumber(player)) : '';
  const team = translated(teamName, language);
  const section = document.createElement('section');
  section.lang = language;
  section.className = 'ic-player';
  if (teamColor) section.style.setProperty('--pc-kit', teamColor);
  if (kit) {
    section.dataset.kitPrint = kit.chevrons ? 'chevrons' : kit.splash ? 'splash' : kit.scrollwork ? 'scrollwork' : kit.wideStripes ? 'wide' : 'stripe';
    section.style.setProperty('--pc-trim', kit.trim);
    section.style.setProperty('--pc-number', kit.ink || kit.trim);
    if (kit.stripe) section.style.setProperty('--pc-stripe', kit.stripe);
  }
  section.setAttribute('aria-label', hasDay ? copy.section : copy.card);
  section.innerHTML =
    '<style>' +
    css +
    '</style><div class="ic-player__grid"><div class="ic-player__stage">' +
    (canFlip ? '<button type="button" class="ic-player__flip" data-side="day">' : '<div class="ic-player__flip" data-side="sport">') +
    '<span class="ic-player__object" aria-hidden="true"><span class="ic-player__face ic-player__day' +
    (illustration ? ' ic-player__action">' + illustration + '<span class="ic-player__stamp"><span></span><b></b></span>'
      : '">' + workplaceDrawing(id)) +
    '<span class="ic-player__credit"><span></span><span>5×5</span></span></span>' +
    '<span class="ic-player__face ic-player__sport">' +
    (active
      ? '<span class="ic-player__fabric"><span class="ic-player__insignia"></span><b class="ic-player__digits"></b></span>'
      : kitDrawing(id)) +
    '<span class="ic-player__credit"><span></span><span>5×5</span></span></span></span>' +
    (canFlip ? '<span class="ic-player__turn">' + flipIcon + '<span></span></span></button>' : '</div>') +
    '</div>' +
    '<div class="ic-player__detail"><span class="ic-player__kicker"></span><strong class="ic-player__heading"></strong><dl class="ic-player__facts"></dl>' +
    '<div class="ic-player__stat"><strong class="ic-player__stat-title"></strong><dl class="ic-player__numbers"></dl></div></div></div>' +
    '<span class="ic-player__announce" role="status"></span>';

  const query = (selector) => section.querySelector(selector);
  const flip = query('.ic-player__flip');
  const work = query('.ic-player__day');
  const court = query('.ic-player__sport');
  const heading = query('.ic-player__heading');
  const facts = query('.ic-player__facts');
  const statArea = query('.ic-player__stat');
  const numbers = query('.ic-player__numbers');
  const note = query('.ic-player__announce');
  const numberText = query(active ? '.ic-player__digits' : '[data-shirt-number]');
  if (active) query('.ic-player__insignia').textContent = team;
  const spoken = query('.ic-player__kicker');
  const faceLabel = (index) => firstName || copy.sides[index];

  if (illustration) {
    query('.ic-player__stamp span').textContent = team;
    query('.ic-player__stamp b').textContent = number === '#' ? number : '№ ' + number;
  }
  numberText.textContent = number;
  if (active && (number === '#' || number.length > 2)) numberText.style.fontSize = 'clamp(2.8rem, 8cqw, 4.5rem)';
  if (!active && number.length > 2) {
    numberText.setAttribute('textLength', '69');
    numberText.setAttribute('lengthAdjust', 'spacingAndGlyphs');
  }
  work.querySelector('.ic-player__credit span').textContent = faceLabel(0);
  court.querySelector('.ic-player__credit span').textContent = faceLabel(1);
  if (canFlip) query('.ic-player__turn span').textContent = copy.action;
  query('.ic-player__stat-title').textContent = copy.individual;
  optionalPhoto(work, player?.portrait, language);
  optionalPhoto(court, player?.photo, language);
  const formatter = new Intl.NumberFormat(language === 'kk' ? 'kk-KZ' : 'ru-KZ', {
    maximumFractionDigits: 2,
  });
  for (const [key, label] of Object.entries(copy.stats)) {
    const value = player?.stats?.[key];
    const stat =
      typeof value === 'number'
        ? Number.isFinite(value)
          ? formatter.format(value)
          : ''
        : translated(value, language);
    if (stat || !active) entry(numbers, label, stat);
  }

  let onCourt = Boolean(active && !illustration);
  function render(announce = false) {
    flip.dataset.side = onCourt ? 'sport' : 'day';
    if (illustration) {
      const action = onCourt ? copy.showPlayer : copy.showJersey;
      flip.setAttribute('aria-label', action);
      query('.ic-player__turn span').textContent = action;
    } else if (canFlip) {
      flip.setAttribute('aria-label', onCourt ? copy.flipToDay : copy.flipToSport);
    }
    const showFacts = onCourt || Boolean(illustration);
    heading.textContent = showFacts ? (firstName || copy.card) : copy.day;
    spoken.textContent = active ? (inProfile && showFacts ? '' : team) : copy.sample;
    if (inProfile && showFacts) heading.textContent = team;
    facts.replaceChildren();
    function fact(label, value) {
      if (value || !active) entry(facts, label, value);
    }
    if (showFacts) {
      fact(copy.number, number === '#' ? copy.unset : number);
      if (player?.role) fact(copy.role, player.role);
      fact(copy.position, translated(player?.position, language));
      if (Number.isFinite(player?.heightCm)) fact(copy.height, player.heightCm + ' см');
    } else {
      fact(copy.profession, translated(player?.profession, language));
      if (player?.hometown) fact(copy.hometown, translated(player.hometown, language));
    }
    statArea.hidden = !showFacts || numbers.childElementCount === 0;
    if (announce) note.textContent = illustration
      ? (onCourt ? copy.jersey : copy.card)
      : (onCourt ? copy.sport : copy.day);
  }
  if (canFlip) {
    flip.addEventListener('click', () => {
      onCourt = !onCourt;
      render(true);
    });
    flip.addEventListener('keydown', (event) => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      onCourt = event.key === 'ArrowRight';
      render(true);
    });
  }
  render();
  root.replaceChildren(section);
  return () => section.remove();
}
