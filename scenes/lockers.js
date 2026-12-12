import { jerseyDescription, lockerCopy, lockerPhoto } from '../src/kits.js';
import { mountTeamRoster } from '../src/players.js';

export function mountLockerDirectory(room, { lang, renderProfile }) {
  const bank = room.querySelector('.locker-bank');
  if (!bank) return () => {};
  const lockers = [...bank.querySelectorAll('.locker-choice')];
  const panel = room.querySelector('#locker-team-info');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const controller = new AbortController();
  let pending = null;
  let disposeProfile;

  function bindProfile() {
    const figure = panel.querySelector('#locker-profile');
    disposeProfile = figure ? mountLockerProfile(figure, { lang }) : null;
  }
  bindProfile();

  function cancelOpening() {
    pending?.cancel();
    pending = null;
  }

  function scrollToElement(element, block, behavior) {
    element.focus({ preventScroll: true });
    element.scrollIntoView({ block, behavior: reduced.matches ? 'instant' : behavior });
  }

  function choose(event) {
    if (event.defaultPrevented || event.button !== 0 ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (event.target.closest('#locker-team-info > .back')) {
      event.preventDefault();
      cancelOpening();
      scrollToElement(bank.querySelector('[data-open="true"]'), 'center', 'instant');
      return;
    }
    const link = event.target.closest('.locker-choice');
    if (!link) return;
    event.preventDefault();
    if (pending?.link === link) return;
    cancelOpening();
    const wasOpen = link.dataset.open === 'true';
    for (const item of lockers) {
      item.dataset.open = String(item === link);
      if (item === link) item.setAttribute('aria-current', 'true');
      else item.removeAttribute('aria-current');
    }
    const photo = link.querySelector('img');
    if (photo) photo.loading = 'eager';
    const id = link.dataset.team;
    if (panel.dataset.team !== id || panel.hidden) {
      disposeProfile?.();
      panel.innerHTML = renderProfile(id);
      panel.dataset.team = id;
      panel.hidden = false;
      bindProfile();
    }
    if (location.hash !== link.hash) history.pushState(history.state, '', link.hash);

    function showDetails() {
      cancelOpening();
      if (location.hash === link.hash && link.isConnected) scrollToElement(panel, 'start', 'smooth');
    }
    if (wasOpen || reduced.matches) return showDetails();
    const door = link.querySelector('.locker-door');
    function opened(event) {
      if (event.target === door && event.propertyName === 'transform') showDetails();
    }
    const timer = setTimeout(showDetails, 780);
    door.addEventListener('transitionend', opened);
    pending = { link, cancel() {
      clearTimeout(timer);
      door.removeEventListener('transitionend', opened);
    } };
  }

  function moveFocus(event) {
    const link = event.target.closest('.locker-choice');
    if (!link) return;
    const i = lockers.indexOf(link), n = lockers.length;
    const columns = getComputedStyle(bank).gridTemplateColumns.trim().split(/\s+/).length;
    const next = { ArrowLeft: i - 1, ArrowRight: i + 1, ArrowUp: i - columns,
      ArrowDown: i + columns, Home: 0, End: n - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    lockers[((next % n) + n) % n].focus();
  }
  room.addEventListener('click', choose, { signal: controller.signal });
  room.addEventListener('keydown', moveFocus, { signal: controller.signal });
  return () => {
    cancelOpening();
    disposeProfile?.();
    controller.abort();
  };
}

export function mountLockerProfile(figure, { lang }) {
  const copy = lockerCopy[lang], id = figure.dataset.team;
  mountTeamRoster(figure.closest('.club-overview')?.querySelector('.club-roster'), id);
  const bay = figure.querySelector('.locker-bay');
  const inside = bay.querySelector('.locker-interior');
  const photo = inside.querySelector('img');
  const door = bay.querySelector('[data-switch-door]');
  const doorLabel = door.querySelector('[data-door-label]');
  const views = figure.querySelector('.locker-views');
  const side = views.querySelector('[data-side]');
  const zoom = views.querySelector('[data-zoom]');
  const colours = [...views.querySelectorAll('[data-kit-colour]')];
  let open = true, back = false, detail = false;
  let colour = 'white';

  function refresh() {
    bay.dataset.open = String(open);
    bay.dataset.detail = String(detail);
    doorLabel.textContent = open ? copy.close : copy.open;
    door.setAttribute('aria-expanded', String(open));
    inside.setAttribute('aria-hidden', String(!open));
    views.hidden = !open || !photo;
    if (!photo) return;
    const path = lockerPhoto(id, back, colour);
    if (photo.getAttribute('src') !== path) photo.src = path;
    photo.alt = jerseyDescription(id, figure.dataset.name, copy, back, colour);
    for (const button of colours) button.setAttribute('aria-pressed', String(button.dataset.kitColour === colour));
    side.textContent = back ? copy.front : copy.back;
    zoom.setAttribute('aria-pressed', String(detail));
    zoom.setAttribute('aria-label', detail ? copy.full : copy.zoom);
    zoom.title = detail ? copy.full : copy.zoom;
    zoom.firstElementChild.textContent = detail ? '−' : '+';
  }

  function act(event) {
    const button = event.target.closest('button');
    if (!button) return;
    if (button === door) {
      open = !open;
      detail = false;
    } else if (open && button.hasAttribute('data-kit-colour')) colour = button.dataset.kitColour;
    else if (open && button === side) back = !back;
    else if (open && button === zoom) detail = !detail;
    else return;
    refresh();
  }
  door.hidden = false;
  refresh();
  figure.addEventListener('click', act);
  return () => figure.removeEventListener('click', act);
}
