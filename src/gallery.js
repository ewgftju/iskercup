import { E, date, t, league, lang } from './ui.js';
import { icon } from './graphics.js';

const albumLink = id => '#media?tab=photo' + (id ? '&game=' + id : '');

export function gallery(entries, game) {
  const albums = entries.filter(a => a.photos?.length && league.matches.has(a.match)).map(a => {
    const m = league.matches.get(a.match);
    const title = E(league.side(m.home, lang) + ' — ' + league.side(m.away, lang));
    return { ...a, title };
  });
  if (!albums.length) return '';
  const active = albums.find(a => a.match === Number(game));
  const visible = active ? [active] : albums;
  const total = albums.reduce((n, a) => n + a.photos.length, 0);
  function filter(id, label, count) {
    return `<a href="${albumLink(id)}" ${active?.match === id ? 'aria-current="page"' : ''}>${label} <small>${count}</small></a>`;
  }
  function section(album) {
    const folder = '/assets/photos/' + encodeURIComponent(album.folder) + '/';
    return `<section class="photo-set">
      <header><h2>${album.title}</h2><span>${E(date(album.date))}</span>
        <a href="#match/${album.match}" class="mini-link">${t('Матчқа', 'К матчу')} ${icon('chev',14)}</a>
      </header>
      <div class="photo-grid">${album.photos.map((id, i) => {
        const file = encodeURIComponent(id) + '.webp';
        const wide = album.horizontal?.includes(id);
        return `<a class="photo-frame${wide ? ' horizontal' : ''}" href="${folder}${file}" aria-haspopup="dialog">
          <img loading="lazy" decoding="async" src="${folder}thumb/${file}" alt="${album.title} · ${t('Фото', 'Фото')} ${i + 1}">
        </a>`;
      }).join('')}</div></section>`;
  }
  return `<div id="gallery">
    <nav class="photo-filters" aria-label="${t('Матчты таңдау','Выбор матча')}">
      ${filter(undefined, t('Барлық фото', 'Все фото'), total)}
      ${albums.map(a => filter(a.match, a.title, a.photos.length)).join('')}
    </nav>
    ${visible.map(section).join('')}
    <dialog class="photo-viewer" aria-label="${t('Фотоларды қарау', 'Просмотр фотографий')}">
      <div class="photo-tools">
        <span class="photo-title" aria-live="polite"></span>
        <a download aria-label="${t('Жүктеп алу', 'Скачать фото')}">${icon('download')}</a>
        <button type="button" autofocus data-close aria-label="${t('Жабу', 'Закрыть')}">${icon('close')}</button>
      </div>
      <div class="photo-stage"><img alt=""></div>
      <div class="photo-browse">
        <button type="button" data-prev aria-label="${t('Алдыңғы фото', 'Предыдущее фото')}">${icon('chev')}</button>
        <span class="photo-index" aria-live="polite"></span>
        <button type="button" data-next aria-label="${t('Келесі фото', 'Следующее фото')}">${icon('chev')}</button>
      </div>
    </dialog>
  </div>`;
}

export function mountGallery(root) {
  const dialog = root.querySelector('dialog');
  const frames = [...root.querySelectorAll('.photo-frame')];
  const stage = dialog.querySelector('.photo-stage');
  const image = stage.querySelector('img');
  const download = dialog.querySelector('[download]');
  let index = 0, start;
  function show(i) {
    index = (i + frames.length) % frames.length;
    const frame = frames[index];
    const thumb = frame.querySelector('img');
    image.alt = thumb.alt;
    image.src = frame.href;
    dialog.querySelector('.photo-title').textContent = frame.closest('section').querySelector('h2').textContent;
    dialog.querySelector('.photo-index').textContent = `${index + 1} / ${frames.length}`;
    download.href = frame.href;
    download.download = 'ISKER-Cup-' + frame.href.split('/').pop();
    if (!dialog.open) dialog.showModal();
  }
  root.addEventListener('click', e => {
    const frame = e.target.closest('.photo-frame');
    if (!frame || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    show(frames.indexOf(frame));
  });
  dialog.querySelector('[data-close]').onclick = () => dialog.close();
  dialog.querySelector('[data-prev]').onclick = () => show(index - 1);
  dialog.querySelector('[data-next]').onclick = () => show(index + 1);
  dialog.onkeydown = e => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    show(index + (e.key === 'ArrowRight' ? 1 : -1));
  };
  stage.ontouchstart = e => { start = e.touches.length === 1 ? e.touches[0] : null; };
  stage.ontouchend = e => {
    if (!start || e.touches.length) return;
    const dx = e.changedTouches[0].clientX - start.clientX;
    const dy = e.changedTouches[0].clientY - start.clientY;
    start = null;
    if (Math.abs(dx) > Math.max(50, 1.5 * Math.abs(dy))) show(index + (dx < 0 ? 1 : -1));
  };
  return () => dialog.close();
}
