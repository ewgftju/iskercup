import { E, name, season, t, url } from './ui.js';
import { icon } from './graphics.js';

// Index by club, never by the order of the draw. The accent follows each illustrated kit.
const portraits = new Map([
  ['isker', '#9250c7'],
  ['supros', '#218e8c'],
  ['barsy', '#16864a'],
  ['egmg', '#20aa72'],
  ['kursai', '#128ee5'],
  ['dostyq', '#04cac4'],
  ['pride', '#f1b500'],
]);

const caption = label => `<span class="club-name ${label.includes(' ') ? 'long' : 'short'}">${E(label)}</span>`;

function portrait(team) {
  const label = name(team);
  const club = E(team.id);
  const art = portraits.has(team.id)
    ? `<img src="/assets/lineup/${club}.webp" alt="" draggable="false" decoding="async" loading="lazy">`
    : icon('jersey', 64);
  return `<a class="club-art lineup-club" data-club="${club}"
    style="--club-color:${portraits.get(team.id) || 'var(--accent)'}"
    href="${E(url('teams', { team: team.id }))}"
    aria-label="${E(label)} · ${t('Команда құрамы', 'Состав команды')}">
    <span class="club-figure" aria-hidden="true">${art}</span>
    <span class="lineup-caption">${caption(label)}</span>
  </a>`;
}

export function lineup() {
  const title = t('Лига <em>командалары</em>', 'Команды <em>лиги</em>');
  return `<section class="lineup" aria-labelledby="lineup-title">
    <div class="block-head">
      <h2 id="lineup-title">${title}</h2>
      <div class="lineup-nav" hidden>
        <button type="button" aria-controls="league-lineup" aria-label="${t('Алдыңғы команда', 'Предыдущая команда')}">${icon('chev', 17)}</button>
        <button type="button" aria-controls="league-lineup" aria-label="${t('Келесі команда', 'Следующая команда')}">${icon('chev', 17)}</button>
      </div>
    </div>
    <div id="league-lineup" class="lineup-track">${season.teams.map(team => portrait(team)).join('')}</div>
  </section>`;
}

// Coordinates on the three transparent sheets. Fixtures can move or reverse
// home and away without changing the illustration assigned to that pair.
const duels = new Map([
  ['isker:dostyq', [0,41,73,467,261]], ['barsy:supros', [0,556,4,405,347]],
  ['egmg:kursai', [0,1112,3,355,342]], ['kursai:isker', [0,30,347,477,321]],
  ['pride:egmg', [0,567,351,416,319]], ['dostyq:barsy', [0,1045,380,471,288]],
  ['dostyq:pride', [0,4,715,537,292]], ['isker:barsy', [0,586,674,368,346]],
  ['supros:kursai', [0,990,761,543,210]], ['barsy:pride', [1,64,5,400,345]],
  ['egmg:dostyq', [1,546,81,459,263]], ['supros:isker', [1,1104,3,340,350]],
  ['supros:egmg', [1,17,380,489,272]], ['kursai:dostyq', [1,558,357,463,297]],
  ['pride:isker', [1,1035,379,489,269]], ['dostyq:supros', [1,124,655,306,368]],
  ['kursai:pride', [1,495,712,526,295]], ['barsy:egmg', [1,1071,661,423,363]],
  ['barsy:kursai', [2,15,85,482,257]], ['isker:egmg', [2,594,3,345,347]],
  ['pride:supros', [2,1096,2,341,348]],
]);

export function matchPoster(home, away, kicker, when) {
  if (!home || !away) return '';
  const direct = duels.get(home.id + ':' + away.id);
  const frame = direct || duels.get(away.id + ':' + home.id);
  if (!frame) return '';
  const [sheet, x, y, w, h] = frame;
  // Keep the green trim distinct from Dostyq's turquoise in the jump-ball scene.
  const greenTrim = frame === duels.get('isker:egmg');
  const side = team => `<a class="club-art duel-side" data-club="${E(team.id)}" style="--club-color:${portraits.get(team.id)}" href="${E(url('teams', {team: team.id}))}">${caption(name(team))}</a>`;
  return `<header class="page-title duel">
    <div class="kicker">${E(kicker)}</div>
    <h1>${side(home)}<span class="duel-divider"> — </span>${side(away)}</h1>
    <p>${E(when)}</p>
    <svg class="duel-scene${direct ? '' : ' reverse'}" viewBox="0 0 ${w} ${h}" aria-hidden="true" focusable="false">
      ${greenTrim ? `<defs><filter id="egmg-trim" color-interpolation-filters="sRGB">
        <feColorMatrix values="1 0 0 0 0  0 1 0 0 0  .57 0 .43 0 0  -2 2 0 0 -.1"/>
        <feComposite in2="SourceGraphic" operator="atop"/>
      </filter></defs>` : ''}
      <svg width="${w}" height="${h}" viewBox="${x} ${y} ${w} ${h}" overflow="hidden">
        <image href="/assets/duels/round-${sheet}.webp" width="1536" height="1024"${greenTrim ? ' filter="url(#egmg-trim)"' : ''}/>
      </svg>
    </svg>
  </header>`;
}

export function mountLineup(root, restoreClub) {
  const strip = root.querySelector('.lineup-track');
  const nav = root.querySelector('.lineup-nav');
  const [prev, next] = nav.children;
  const clubs = Array.from(strip.children);

  function update() {
    const max = strip.scrollWidth - strip.clientWidth;
    nav.hidden = max <= 1;
    prev.disabled = strip.scrollLeft <= 1;
    next.disabled = max - strip.scrollLeft <= 1;
  }
  function step(direction) {
    strip.scrollBy({ left: direction * clubs[0].getBoundingClientRect().width });
  }
  prev.onclick = () => step(-1);
  next.onclick = () => step(1);
  strip.onscroll = update;
  strip.onkeydown = event => {
    const i = clubs.indexOf(event.target);
    if (i < 0 || event.altKey || event.metaKey || event.ctrlKey) return;
    const target = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: clubs.length - 1 }[event.key];
    if (target == null) return;
    event.preventDefault();
    clubs[target]?.focus();
  };
  strip.onclick = event => {
    const link = event.target.closest('[data-club]');
    if (link && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey)
      history.replaceState({ ...history.state, lineupClub: link.dataset.club }, '');
  };
  const observer = new ResizeObserver(update);
  observer.observe(strip);
  update();
  const selected = clubs.find(a => a.dataset.club === restoreClub);
  if (selected) {
    selected.focus({ preventScroll: true });
    selected.scrollIntoView({ inline: 'center', block: 'center', behavior: 'instant' });
  }
  return () => observer.disconnect();
}
