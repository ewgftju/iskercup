const defaultTeams = [
  { id: 'isker', name: 'ISKER', code: 'ISK', color: '#de9160' },
  { id: 'supros', name: 'SUPROS', code: 'SUP', color: '#54b1bf' },
  {
    id: 'barsy',
    name: { kk: 'Атырау Барыстары Фарм', ru: 'Барсы Атырау Фарм' },
    code: 'BAR',
    color: '#62a988',
  },
  { id: 'egmg', name: 'EGMG', code: 'EGM', color: '#80a8dc' },
  { id: 'kursai', name: 'Kursai', code: 'KUR', color: '#bc8d6f' },
  { id: 'dostyq', name: 'Dostyq', code: 'DOS', color: '#b49ac5' },
  { id: 'silleno', name: 'SILLENO', code: 'SIL', color: '#d4bb78' },
  { id: 'wolves', name: 'Western Wolves', code: 'WW', color: '#acbdc8' },
];

const labels = {
  kk: {
    room: 'Командалардың киім ауыстыратын бөлмесі',
    club: 'Команда',
    closed: 'Команданың шкафын ашыңыз',
    open: (name) => name + ' командасының шкафын ашу',
    close: (name) => name + ' командасының шкафын жабу',
    profile: 'Команда парақшасы',
  },
  ru: {
    room: 'Раздевалка команд',
    club: 'Команда',
    closed: 'Откройте шкафчик команды',
    open: (name) => 'Открыть шкафчик команды ' + name,
    close: (name) => 'Закрыть шкафчик команды ' + name,
    profile: 'Профиль команды',
  },
};

let roomSerial = 0;

const wardrobeStyles = `
.ic-lockers {
  --ll-ivory: #f4edda;
  --ll-muted: #acc0c1;
  --ll-dark: #131f26;
  --ll-room-pad: clamp(23px,5%,76px);
  position: relative;
  width: 100%;
  min-width: 0;
  container-type: inline-size;
  color: var(--ll-ivory);
  background: #17242b;
  font: inherit;
  isolation: isolate;
}
.ic-lockers *, .ic-lockers *::before, .ic-lockers *::after { box-sizing: border-box; }
.ic-lockers__defs { position: absolute; overflow: hidden; inset: 0 auto auto 0; width: 0; height: 0; pointer-events: none; }
.ic-lockers__scene {
  position: relative; isolation: isolate; overflow: hidden; padding: clamp(28px,5.1cqw,62px) var(--ll-room-pad) clamp(32px,6.2cqw,71px);
  background:
    radial-gradient(ellipse 68% 66% at 53% 0%, rgba(255,235,195,.19), transparent 82%),
    linear-gradient(180deg,#17262c 0%,#213139 52%,#24353a 82%,#17292c 84%,#172427 100%);
}
.ic-lockers__scene::before {
  content: ''; position: absolute; z-index: -2; inset: 0; pointer-events: none;
  background: repeating-linear-gradient(to bottom,transparent 0 34px,rgba(13,25,29,.22) 34px 35px,rgba(156,179,173,.07) 35px 36px);
}
.ic-lockers__lamp {
  position: absolute; z-index: -1; left: 23%; right: 20%; top: 0; height: clamp(2px,.38cqw,5px); border-radius: 0 0 4px 4px;
  background: #eee7d5; box-shadow: 0 1px 5px #ebe3ce,0 6px 23px 4px rgba(232,225,200,.33),0 17px 49px 12px rgba(223,210,178,.14);
}
.ic-lockers__bank {
  position: relative; width: min(100%,1140px); margin: 0 auto; display: grid;
  grid-template-columns: repeat(8,minmax(0,1fr)); padding: clamp(4px,.6cqw,8px) clamp(3px,.45cqw,6px) clamp(6px,.82cqw,11px);
  background: linear-gradient(90deg,#1c2a30,#526062 2%,#26353a 8%,#29373b 84%,#3d4e50 98%,#17252a);
  border-top: 2px solid #889494; border-bottom: 2px solid #0c1c22;
  box-shadow: 0 -3px 1px #2c383b,0 8px 5px rgba(5,13,17,.39),2px 13px 15px rgba(6,14,18,.4);
}
.ic-lockers__bank::after {
  position: absolute; content: ''; pointer-events: none; z-index: 2; left: 0; right: 0; bottom: 1px; height: 2px;
  background: linear-gradient(90deg,#18262a,#6c7a79 18%,#53676b 65%,#26383d);
}
.ic-lockers__slot {
  min-width: 0; position: relative; display: block; padding: 0 clamp(1px,.16cqw,2px);
  aspect-ratio: 105 / 220; z-index: 0;
}
.ic-lockers__slot.is-open { z-index: 3; }
.ic-lockers__locker {
  width: 100%; height: 100%; padding: 0; margin: 0; display: block; position: relative;
  appearance: none; -webkit-appearance: none; outline-offset: 3px; border: 0; border-radius: 0; color: inherit;
  background: #16242b; touch-action: manipulation; cursor: pointer; text-transform: none;
  perspective: 660px; perspective-origin: 47% 48%;
}
.ic-lockers__locker:focus-visible { outline: 3px solid #ffe2ab; z-index: 5; }
.ic-lockers__well {
  position: absolute; inset: 0; overflow: hidden;
  box-shadow: inset 0 2px 5px rgba(0,0,0,.45); transform: translateZ(0);
}
.ic-lockers__well > svg,.ic-lockers__door svg, .ic-lockers__hinges {
  display: block; width: 100%; height: 100%; pointer-events: none; margin: 0;
}
.ic-lockers__well::after {
  position: absolute; content: ''; inset: 0; pointer-events: none; background: #09141a; opacity: .69;
  transition: opacity .53s ease-in;
}
.ic-lockers__slot.is-open .ic-lockers__well::after { opacity: 0; }
.ic-lockers__door {
  position: absolute; display: block; inset: 0; z-index: 2; transform-style: preserve-3d; transform-origin: 1.2% 50%;
  transform: rotateY(0deg);
  transition: transform .72s cubic-bezier(.28,.73,.2,1);
  pointer-events: none;
}
.ic-lockers__slot.is-open .ic-lockers__door { transform: rotateY(-101deg); }
.ic-lockers__face, .ic-lockers__doorback {
  position: absolute; display: block; inset: 0;
  transition: visibility 0s .045s;
}
.ic-lockers__face { visibility: visible; transform: translateZ(1px); }
.ic-lockers__doorback { visibility: hidden; transform: rotateY(180deg) translateZ(1px); }
.ic-lockers__slot.is-open .ic-lockers__face { visibility: hidden; transition-delay: .36s; }
.ic-lockers__slot.is-open .ic-lockers__doorback { visibility: visible; transition-delay: .36s; }
.ic-lockers__edge { position: absolute; top: 0; bottom: 0; left: 100%; width: 2px; background: linear-gradient(to right,#788484,#26363a); transform: translateZ(1px) rotateY(90deg); transform-origin: left; }
.ic-lockers__hinges { position: absolute; inset: 0; z-index: 3; }
.ic-lockers__floor {
  pointer-events: none; position: absolute; z-index: -1; bottom: 0; left: 0; right: 0; height: clamp(32px,6.2cqw,71px);
  border-top: 2px solid rgba(14,29,31,.75);
  background: repeating-linear-gradient(3deg,rgba(153,157,141,.03) 0 1px,transparent 1px 4px), linear-gradient(175deg,#2b3737,#3f4843 55%,#243332);
}
.ic-lockers__bench {
  pointer-events: none; position: absolute; left: 13%; right: 12%; bottom: 0; height: clamp(24px,4.1cqw,53px);
  filter: drop-shadow(1px 4px 2px #152021);
}
.ic-lockers__bench::before,.ic-lockers__bench::after {
  content: ''; position: absolute; bottom: 0; top: 5px; width: 2.4%;
  background: linear-gradient(90deg,#172629,#65706b 26%,#3d4b49 40%,#1b282a 93%);
}
.ic-lockers__bench::before { left: 8%; transform: skewX(-8deg); }
.ic-lockers__bench::after { right: 8%; transform: skewX(8deg); }
.ic-lockers__seat {
  position: relative; display: block; z-index: 1; height: 36%; width: 100%;
  clip-path: polygon(2% 0,98% 0,100% 73%,99.7% 100%,.3% 100%,0 73%);
  background: linear-gradient(180deg,#9d795a 0 9%,#825e41 10% 38%,#3d352b 39% 45%,#9a7755 47% 51%,#8a674b 52% 70%,#705139 73% 78%,#513e30 79% 99%);
}
.ic-lockers__caption {
  display: flex; align-items: center; gap: clamp(12px,2.1cqw,30px); justify-content: space-between; padding: 15px clamp(16px,3.8cqw,45px);
  background: #15232b; border-top: 1px solid #52605d;
}
.ic-lockers__summary { min-width: 0; display: grid; justify-items: start; color: var(--ll-ivory); }
.ic-lockers__summary small {
  margin: 0 0 3px; color: var(--ll-muted); font: 500 .74rem/1.2 system-ui,sans-serif;
  letter-spacing: .055em; text-transform: uppercase;
}
.ic-lockers__name { font: 650 clamp(1rem,2.4cqw,1.4rem)/1.14 system-ui,sans-serif; overflow-wrap: anywhere; }
.ic-lockers__profile {
  appearance: none; display: inline-flex; align-items: center; flex-shrink: 0; justify-content: center; border: 1px solid #c9c6b6;
  border-radius: 2px; padding: 10px 15px; min-height: 44px; margin: 0; font: 600 .875rem/1.15 system-ui,sans-serif;
  color: #ebeadc; background: transparent; cursor: pointer; text-align: center; touch-action: manipulation;
}
.ic-lockers__profile:hover { color: #142229; background: #ede7d7; border-color: #ede7d7; }
.ic-lockers__profile:focus-visible { outline: 3px solid #ffc394; outline-offset: 3px; }
.ic-lockers [hidden] { display: none !important; }
@media (hover:hover) and (prefers-reduced-motion:no-preference) {
  .ic-lockers__slot:not(.is-open):hover .ic-lockers__door { transform: rotateY(-7deg); }
}
@container (max-width: 620px) {
  .ic-lockers__bank { max-width: 435px; grid-template-columns: repeat(4,minmax(0,1fr)); row-gap: 5px; }
  .ic-lockers__slot { aspect-ratio: 105 / 191; }
  .ic-lockers__caption { padding: 12px 14px; }
}
@container (max-width: 355px) {
  .ic-lockers__caption { gap: 9px; }
  .ic-lockers__profile { padding: 9px; max-width: 49%; }
}
@media(prefers-reduced-motion:reduce) {
  .ic-lockers__door, .ic-lockers__face, .ic-lockers__doorback, .ic-lockers__well::after { transition: none !important; }
}
@media (forced-colors:active) {
  .ic-lockers__locker, .ic-lockers__profile { border: 1px solid ButtonText; }
  .ic-lockers__locker:focus-visible, .ic-lockers__profile:focus-visible { outline: 3px solid Highlight; }
}
`;

function gradient(id, stops, vertical = false) {
  return (
    '<linearGradient id="' +
    id +
    '" ' +
    (vertical ? 'x2="0%" y2="100%"' : 'x2="100%" y2="6%"') +
    '>' +
    stops.map(([at, color]) => '<stop offset="' + at + '%" stop-color="' + color + '"/>').join('') +
    '</linearGradient>'
  );
}

function roomDrawings(id) {
  const fill = (key) => 'url(#' + id + '-' + key + ')';
  const hVent = Array.from({ length: 7 }, (_, i) => {
    const y = i * 4.2;
    return (
      '<path d="M0 ' +
      (y + 1.2) +
      'q.5-1.2 1.8-1.2h47q1.3 0 1.7 1.2v.7h-50.5z" fill="#24383d"/>' +
      '<path d="M1.3 ' +
      (y + 2.1) +
      'h48" stroke="#9ca9a3" stroke-opacity=".6" stroke-width=".55"/>' +
      '<path d="M1.4 ' +
      (y + 0.45) +
      'h47.3" stroke="#142a32" stroke-width=".65"/>'
    );
  }).join('');
  const door = `
    <path d="M.6 .6H104.4V219.4H.6Z" fill="${fill('steel')}" stroke="#16292e" stroke-width="1.2"/>
    <path d="M2 218V1.9h100.3" fill="none" stroke="#c3c8b5" stroke-opacity=".58" stroke-width=".85"/>
    <path d="M4 5.2h96.8v209.1" fill="none" stroke="#476066" stroke-width=".6"/>
    <path d="M4.7 214.6h96.7l1.7 2.7H2.6Z" fill="#263b40" opacity=".66"/>
    <path d="M0 0H105V220H0Z" fill="${fill('grain')}" opacity=".34"/>
    <use href="#${id}-vents" x="26.5" y="18"/>
    <use href="#${id}-vents" x="26.5" y="176"/>
    <path d="M22 69.7H81" stroke="#121f24" stroke-width=".6" opacity=".64"/>
    <path d="M23 69h57" stroke="#adb8ad" stroke-width=".65" opacity=".68"/>
    <rect x="10.6" y="78" width="62.8" height="28" rx="1.1" fill="#0b1b22" opacity=".22"/>
    <rect x="11" y="77" width="62" height="27.5" rx="1.1" fill="${fill('nameplate')}" stroke="#728382" stroke-width=".6"/>
    <path d="M11.8 103.5h60.4" stroke="var(--ll-stripe)" stroke-width="1.65"/>
    <rect x="81.2" y="94" width="10.8" height="39" rx="2.4" fill="#213238" opacity=".5"/>
    <rect x="81.7" y="92.6" width="10.2" height="39" rx="2.3" fill="${fill('handle-rim')}" stroke="#20373d" stroke-width=".75"/>
    <rect x="83.1" y="94" width="7.4" height="35.8" rx="1.6" fill="#23343a"/>
    <rect x="84.1" y="98.8" width="5.3" height="15.1" rx="2.5" fill="#111f25"/>
    <path d="M85.6 96.4q.3-1.5 1.5-1.6 1.4.2 1.5 1.6v12q-.2 1.5-1.6 1.6-1.1-.2-1.4-1.4Z" fill="${fill('hinge')}" stroke="#1a3037" stroke-width=".65"/>
    <circle cx="86.85" cy="123.2" r="2.45" fill="#a3aca2" stroke="#111e24" stroke-width="1"/>
    <path d="M86.8 122v2.4" stroke="#14272c" stroke-width=".8"/>
    <g fill="#344b50" stroke="#a2aca0" stroke-opacity=".65" stroke-width=".55">
      <circle cx="7.3" cy="7.1" r=".95"/><circle cx="98.3" cy="7.1" r=".95"/>
      <circle cx="7.3" cy="211" r=".95"/><circle cx="98.3" cy="211" r=".95"/>
    </g>`;
  const back = `
    <rect x=".5" y=".5" width="104" height="219" fill="${fill('reverse')}" stroke="#1a2c30"/>
    <path d="M6 5h92v206H6zM9 8v198" fill="none" stroke="#85908a" stroke-opacity=".52" stroke-width="1"/>
    <g fill="none" stroke="#21383d" stroke-width="1.5">
      <path d="M18 25h70m-68 4h66m-66 4h66m-66 4h66m-66 4h66"/>
      <path d="M18 181h70m-68 4h66m-66 4h66m-66 4h66m-66 4h66"/>
    </g>
    <path d="M18 67v88M17 107h11" fill="none" stroke="#52676a" stroke-width="3"/>
    <rect x="12" y="101" width="12" height="13" rx="1" fill="#344c50" stroke="#7c8b86" stroke-width="1"/>`;
  const room = `
    <path d="M0 0H105V220H0Z" fill="#0e1b23"/>
    <path d="M7 8h91v201H7z" fill="${fill('well')}"/>
    <path d="M2 2l7 5v201l-7 10z" fill="#32474b"/><path d="M103 2l-6 5v201l6 10z" fill="#172b30"/>
    <path d="M1 1h103l-8 9H9Z" fill="#3c4b49"/>
    <path d="M7 9h90v7H7Z" fill="#15282d" opacity=".82"/>
    <path d="M5 179h95v4H5z" fill="#12252b"/><path d="M6 176.8h92l2.3 3.2H4.8Z" fill="#52605c"/>
    <path d="M8 206h90l5.4 11.6H1.8Z" fill="#52615e"/>
    <path d="M7.8 205.8h90m-95.5 12.2h101" stroke="#152c30" stroke-width="1.5"/>
    <rect x="6.5" y="19.6" width="92" height="4" rx="1.5" fill="${fill('rod')}"/>
    <path d="M49.7 27q-2.1-5.4.9-6.5c3.6-1.3 6.6 3 3.2 5.2l-2.1 1.6v3.3" fill="none" stroke="#c1c1ad" stroke-width="1.35"/>
    <path d="M51.7 30.5L31 42.7q-2.1 1.6.6 2l40.5-.2q2 .1.7-1.6Z" fill="none" stroke="#61625a" stroke-width="2.7" stroke-linejoin="round"/>
    <path d="M51.8 31.4L31 43.4m21.2-12 20.2 12" fill="none" stroke="#ada38c" stroke-width=".8"/>
    <g transform="translate(1.3 1.8)" opacity=".36"><path d="M37 36l-6 4.1-5 23.7-4.2 8.7 3.1 18.3-1.8 67.9q25 5.4 59-.5l-2.1-66.3 2.1-19.4-6.4-12-3.4-20.9-8-4z" fill="#030c11"/></g>
    <path d="M36.3 35.4l-6.8 4.2c-.9 10.4-3.2 21.8-9.1 31.6l5 20.1-2.2 65.5c17.2 4 36.1 4 58.7-1l-2.1-64 4.1-21.1c-5.7-8.8-8.7-22-9.1-31.1l-9.1-4.6c-6.1 5.4-22.6 6.2-29.4.4Z" fill="${fill('jersey')}" stroke="#152d34" stroke-width=".9"/>
    <path d="M35.7 35.6c5.4 10.8 23.5 12.4 30-.6l-2.6-1.2c-4.4 4.8-18.1 6.6-24.5.5Z" fill="var(--ll-stripe)"/>
    <path d="M37.5 35.1c5.1 8.1 19.5 9.2 26.9-.7" fill="none" stroke="#e0dfca" stroke-width="1"/>
    <path d="M30.2 39.1c-.5 12-3.8 23.9-9.1 31.9l1.4 4c5.7-5.5 9.6-20.9 10.2-36.6Z" fill="var(--ll-stripe)"/>
    <path d="M74.4 39.1c.7 12.4 4.1 24 9.2 31.3l-.8 4c-6.7-7.3-10.5-22.8-11-36.3Z" fill="var(--ll-stripe)"/>
    <path d="M30.1 39.9c-1.5 15.7-4.7 24.1-8 30.7m52.6-30.7c1.7 14.3 4.1 22.8 8.1 30.1" fill="none" stroke="#e0dcca" stroke-width=".8"/>
    <path d="M24 156l4-69.3-2.9-14.7 4.5 9.5 2 20.4-1.7 50.9Z" fill="#132b32" opacity=".83"/>
    <path d="M75 152q-1.5-24.7.8-64.5l4.9-15.5-2.9 20.3 2.7 62.2z" fill="#132a30" opacity=".82"/>
    <path d="M35 64.6q4.3 16.4-1.7 40.3 1-27.6-1.7-35.9Zm30.7 8.4q-3.6 26.1-.5 43.8c-4.2-14.3-4.4-30.4.5-43.8Zm-23.2 30.6q-.9 32.4-5.2 48.6c.7-14.9 2.4-34.6 5.2-48.6Zm31.2 8.1c-3.5 12.3-3.2 25.4-1.5 40.9-4.5-15.9-5.2-32.9 1.5-40.9Z" fill="#10262e" opacity=".68"/>
    <path d="M23.8 152c15.8 4.4 38 4.1 57-.8m-56.9 3.6c19.2 3.8 39.9 3.3 57.4-.9" stroke="#839090" stroke-opacity=".57" fill="none" stroke-width=".65"/>
    <path d="M31.2 157.9h9.4v-3.1h-9.4z" fill="#d8d3bb" opacity=".63"/>
    <path d="M12 168.4l15.4-4.8 19.4 2.6-1.6 7.3c-11.4 2-22.6 1.5-33.3.1Z" fill="#83918b"/>
    <path d="M12 168.9q15.8 3.5 33.8-.2m-32.9 2.8c12.3 2.1 21.7 2.1 32 .2" fill="none" stroke="#47595b" stroke-width="1.1"/>
    <path d="M4 3h97v211" fill="none" stroke="#677976" stroke-opacity=".51" stroke-width=".8"/>`;
  return `<svg class="ic-lockers__defs" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg"><defs>
    ${gradient(id + '-steel', [
      [0, '#42595e'],
      [3, '#778885'],
      [7, '#687c7b'],
      [31, '#647979'],
      [63, '#566d6f'],
      [94, '#4b6266'],
      [99, '#31484d'],
      [100, '#778581'],
    ])}
    ${gradient(id + '-reverse', [
      [0, '#42565a'],
      [16, '#7d8981'],
      [68, '#4c6263'],
      [100, '#344a50'],
    ])}
    ${gradient(id + '-well', [
      [0, '#11232b'],
      [18, '#2b4146'],
      [51, '#354d50'],
      [81, '#243b40'],
      [100, '#182b32'],
    ])}
    ${gradient(id + '-nameplate', [
      [0, '#253940'],
      [38, '#253a41'],
      [100, '#1c323a'],
    ])}
    ${gradient(id + '-hinge', [
      [0, '#293b40'],
      [21, '#9cada6'],
      [42, '#b6b8a9'],
      [54, '#687875'],
      [85, '#485c5b'],
      [100, '#263a3d'],
    ])}
    ${gradient(id + '-handle-rim', [
      [0, '#84948c'],
      [49, '#3c5558'],
      [95, '#8c9a90'],
    ])}
    ${gradient(
      id + '-rod',
      [
        [0, '#2d4044'],
        [28, '#9fa99e'],
        [50, '#c1c5b7'],
        [62, '#7e8981'],
        [100, '#33484c'],
      ],
      true
    )}
    ${gradient(id + '-jersey', [
      [0, '#203a46'],
      [13, '#354f5c'],
      [29, '#485f67'],
      [42, '#3c535e'],
      [53, '#4d646e'],
      [75, '#384f5a'],
      [90, '#2d4853'],
      [100, '#223942'],
    ])}
    <pattern id="${id}-grain" patternUnits="userSpaceOnUse" width="8" height="7"><path d="M0 .5h8m-8 3h4m1 2h3" stroke="#a6b2a3" stroke-opacity=".15" stroke-width=".35"/><circle cx="4.4" cy="2" r=".35" fill="#2e444b" opacity=".62"/></pattern>
    <g id="${id}-vents">${hVent}</g>
    <g id="${id}-front">${door}</g><g id="${id}-reverse-door">${back}</g><g id="${id}-room">${room}</g>
    <g id="${id}-hinges" fill="${fill('hinge')}" stroke="#22383e" stroke-width=".48">
      <rect x="-.1" y="43.8" width="3.8" height="12.6" rx="1.05"/><path d="M.2 47.8h3.3m-3.3 3.6h3.3" fill="none"/>
      <rect x="-.1" y="147.5" width="3.8" height="12.6" rx="1.05"/><path d="M.2 151.4h3.3m-3.3 3.7h3.3" fill="none"/>
    </g>
  </defs></svg>`;
}

function lockerMarkup(id) {
  const drawing = (symbol, overlay = '', extra = '') =>
    '<svg ' +
    extra +
    ' viewBox="0 0 105 220" preserveAspectRatio="none" aria-hidden="true" focusable="false"><use href="#' +
    id +
    '-' +
    symbol +
    '"/>' +
    overlay +
    '</svg>';
  const plateText =
    '<text x="42.5" y="90.9" class="ic-lockers__plate-text" text-anchor="middle" dominant-baseline="central" fill="#eee8d6" font-family="system-ui, sans-serif" font-size="15" font-weight="750" letter-spacing="1"></text>';
  const shirtText =
    '<text x="52.2" y="71.6" class="ic-lockers__kit-text" text-anchor="middle" dominant-baseline="central" fill="#e2ddc7" font-family="system-ui,sans-serif" font-weight="750" font-size="11.6" letter-spacing=".6"></text>';
  return (
    '<span class="ic-lockers__well">' +
    drawing('room', shirtText) +
    '</span>' +
    '<span class="ic-lockers__door"><span class="ic-lockers__face">' +
    drawing('front', plateText) +
    '</span><span class="ic-lockers__doorback">' +
    drawing('reverse-door') +
    '</span><span class="ic-lockers__edge"></span></span>' +
    drawing('hinges', '', 'class="ic-lockers__hinges"')
  );
}

function teamName(team, lang) {
  if (typeof team.name === 'string') return team.name;
  return team.name?.[lang] || team.name?.ru || team.name?.kk || team.code || String(team.id);
}

export function mountLockers(root, { lang = 'kk', teams = defaultTeams, onTeam } = {}) {
  const language = lang === 'ru' ? 'ru' : 'kk';
  const copy = labels[language];
  const items = teams.length ? teams : defaultTeams;
  const id = 'isker-kit-room-' + ++roomSerial;
  const section = document.createElement('section');
  section.className = 'ic-lockers';
  section.lang = language;
  section.setAttribute('aria-label', copy.room);
  section.innerHTML =
    '<style>' +
    wardrobeStyles +
    '</style>' +
    roomDrawings(id) +
    '<div class="ic-lockers__scene"><span class="ic-lockers__lamp" aria-hidden="true"></span><div class="ic-lockers__bank"></div>' +
    '<div class="ic-lockers__floor" aria-hidden="true"></div><div class="ic-lockers__bench" aria-hidden="true"><i class="ic-lockers__seat"></i></div></div>' +
    '<div class="ic-lockers__caption"><div class="ic-lockers__summary" aria-live="polite" aria-atomic="true"><small></small><strong class="ic-lockers__name"></strong></div>' +
    '<button class="ic-lockers__profile" type="button"></button></div>';

  const bank = section.querySelector('.ic-lockers__bank');
  const caption = section.querySelector('.ic-lockers__caption');
  const label = caption.querySelector('small');
  const name = caption.querySelector('strong');
  const profile = caption.querySelector('button');
  caption.id = id + '-detail';
  label.textContent = copy.club;
  profile.textContent = copy.profile;

  const slots = items.map((team, i) => {
    const slot = document.createElement('div');
    slot.className = 'ic-lockers__slot';
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'ic-lockers__locker';
    button.dataset.teamId = team.id;
    button.setAttribute('aria-controls', caption.id);
    button.innerHTML = lockerMarkup(id);
    const code = String(team.code || teamName(team, language).slice(0, 4)).toUpperCase();
    const plate = button.querySelector('.ic-lockers__plate-text');
    const kit = button.querySelector('.ic-lockers__kit-text');
    plate.textContent = code;
    kit.textContent = code;
    if (code.length > 4) {
      plate.setAttribute('textLength', '51');
      plate.setAttribute('lengthAdjust', 'spacingAndGlyphs');
    }
    if (code.length > 5) {
      kit.setAttribute('textLength', '41');
      kit.setAttribute('lengthAdjust', 'spacingAndGlyphs');
    }
    const color =
      team.color && CSS.supports('color', team.color)
        ? team.color
        : defaultTeams[i % defaultTeams.length].color;
    slot.style.setProperty('--ll-stripe', color);
    slot.append(button);
    bank.append(slot);
    return { slot, button, team };
  });

  let selected = 0;
  function paint() {
    for (let i = 0; i < slots.length; i++) {
      const { slot, button, team } = slots[i];
      const opened = i === selected;
      slot.classList.toggle('is-open', opened);
      button.setAttribute('aria-expanded', String(opened));
      button.setAttribute('aria-label', (opened ? copy.close : copy.open)(teamName(team, language)));
    }
    const active = slots[selected];
    label.hidden = !active;
    profile.hidden = !active;
    name.textContent = active ? teamName(active.team, language) : copy.closed;
    if (active)
      profile.setAttribute('aria-label', copy.profile + ' · ' + teamName(active.team, language));
  }
  function choose(index) {
    selected = index;
    paint();
  }
  bank.addEventListener('click', (event) => {
    const button = event.target.closest('.ic-lockers__locker');
    if (!button) return;
    const index = slots.findIndex((item) => item.button === button);
    choose(selected === index ? -1 : index);
  });
  bank.addEventListener('keydown', (event) => {
    const index = slots.findIndex((item) => item.button === event.target);
    if (index < 0) return;
    let next;
    const cols = getComputedStyle(bank).gridTemplateColumns.split(' ').length;
    switch (event.key) {
      case 'ArrowRight':
        next = (index + 1) % slots.length;
        break;
      case 'ArrowLeft':
        next = (index + slots.length - 1) % slots.length;
        break;
      case 'ArrowDown':
        next = (index + cols) % slots.length;
        break;
      case 'ArrowUp':
        next = (index + slots.length - cols) % slots.length;
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = slots.length - 1;
        break;
      case 'Escape':
        choose(-1);
        event.preventDefault();
        return;
      default:
        return;
    }
    event.preventDefault();
    slots[next].button.focus();
    choose(next);
  });
  profile.addEventListener('click', () => {
    const active = slots[selected];
    if (!active) return;
    if (typeof onTeam === 'function') onTeam(active.team.id);
    else
      root.dispatchEvent(
        new CustomEvent('isker:team', { detail: { id: active.team.id }, bubbles: true })
      );
  });

  paint();
  root.replaceChildren(section);
  return () => section.remove();
}
