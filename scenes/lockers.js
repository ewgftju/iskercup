import { lockerCopy, lockerPhoto } from '../src/kits.js';

export function mountLockerDirectory(room, { onOpen }) {
  const bank = room.querySelector('.locker-bank');
  const lockers = [...bank.querySelectorAll('.locker-choice')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const controller = new AbortController();
  let pending = null;

  function cancelOpening() {
    pending?.cancel();
    pending = null;
  }

  function choose(event) {
    const link = event.target.closest('.locker-choice');
    if (!link || event.defaultPrevented || event.button !== 0 ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (pending?.link === link) {
      event.preventDefault();
      return;
    }
    cancelOpening();
    const wasOpen = link.dataset.open === 'true';
    for (const item of lockers) item.dataset.open = String(item === link);
    const photo = link.querySelector('img');
    if (photo) photo.loading = 'eager';

    if (wasOpen || reduced.matches) {
      onOpen(link.dataset.team);
      return; // Keep native link navigation, including keyboard activation.
    }
    event.preventDefault();
    const from = location.hash;
    const door = link.querySelector('.locker-door');
    function enter() {
      cancelOpening();
      if (location.hash !== from || !link.isConnected) return;
      onOpen(link.dataset.team);
      location.hash = link.hash;
    }
    function opened(event) {
      if (event.target === door && event.propertyName === 'transform') enter();
    }
    const timer = setTimeout(enter, 780);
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
    controller.abort();
  };
}

export function mountLockerProfile(figure, { lang }) {
  const copy = lockerCopy[lang], id = figure.dataset.team;
  const bay = figure.querySelector('.locker-bay');
  const inside = bay.querySelector('.locker-interior');
  const photo = inside.querySelector('img');
  const door = bay.querySelector('[data-switch-door]');
  const doorLabel = door.querySelector('[data-door-label]');
  const views = figure.querySelector('.locker-views');
  const side = views.querySelector('[data-side]');
  const zoom = views.querySelector('[data-zoom]');
  let open = true, back = false, detail = false;

  function refresh() {
    bay.dataset.open = String(open);
    bay.dataset.detail = String(detail);
    doorLabel.textContent = open ? copy.close : copy.open;
    door.setAttribute('aria-expanded', String(open));
    inside.setAttribute('aria-hidden', String(!open));
    views.hidden = !open || !photo;
    if (!photo) return;
    const path = lockerPhoto(id, back);
    if (photo.getAttribute('src') !== path) photo.src = path;
    photo.alt = copy.jersey + ' · ' + figure.dataset.name + ' · ' + (back ? copy.back : copy.front);
    side.textContent = back ? copy.front : copy.back;
    zoom.setAttribute('aria-pressed', String(detail));
    zoom.setAttribute('aria-label', detail ? copy.full : copy.zoom);
    zoom.title = detail ? copy.full : copy.zoom;
    zoom.firstElementChild.textContent = detail ? '−' : '+';
  }

  function act(event) {
    const button = event.target.closest('button');
    if (button === door) {
      open = !open;
      detail = false;
    } else if (open && button === side) back = !back;
    else if (open && button === zoom) detail = !detail;
    else return;
    refresh();
  }
  door.hidden = false;
  refresh();
  figure.addEventListener('click', act);
  return () => figure.removeEventListener('click', act);
}
