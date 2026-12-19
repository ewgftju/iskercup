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

export function matchPoster(home, away, kicker, when) {
  if (!home || !away || home.id === away.id || !portraits.has(home.id) || !portraits.has(away.id)) return '';
  // Keep jersey lettering readable when the same clubs switch sides in the playoffs.
  const pair = [home.id, away.id].sort().join('-');
  const side = team => `<a class="club-art duel-side" data-club="${E(team.id)}" style="--club-color:${portraits.get(team.id)}" href="${E(url('teams', {team: team.id}))}">${caption(name(team))}</a>`;
  return `<header class="page-title duel">
    <div class="kicker">${E(kicker)}</div>
    <h1>${side(home)}<span class="duel-divider"> — </span>${side(away)}</h1>
    <p>${E(when)}</p>
    <img class="duel-scene" src="/assets/duels/${pair}.webp" alt="" draggable="false">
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
