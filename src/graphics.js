const icons = {
  calendar:
    '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-13 4h2m4 0h2"/>',
  ticket: '<path d="M3 5h18v5a2 2 0 0 0 0 4v5H3v-5a2 2 0 0 0 0-4z"/><path d="M15 6v2m0 3v2m0 3v2"/>',
  ball: '<circle cx="12" cy="12" r="9"/><path d="M3.4 15.4 20.6 8.6M6.5 4.8c5.5 5 8 10.5 9 15.4M14.3 3.3c-.7 5.1 1.5 9.1 6.5 11M3.3 12.3c4.8-.5 7.1 3.3 7.6 8.6"/>',
  menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
  close: '<path d="m5 5 14 14M19 5 5 19"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>',
  moon: '<path d="M20 15.2A8.8 8.8 0 0 1 8.8 4a8.8 8.8 0 1 0 11.2 11.2z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v6l4 2"/>',
  pin: '<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2"/>',
  play: '<path d="m8 4 12 8-12 8z"/>',
  pause: '<path d="M8 5v14m8-14v14" stroke-width="3.2"/>',
  zoom: '<circle cx="10" cy="10" r="6"/><path d="m15 15 6 6m-14-11h6m-3-3v6"/>',
  jersey: '<path d="m7.5 3-3.4 1.5.9 4.7-1.6 2v8.7q8.6 2.2 17.2 0v-8.7l-1.6-2 .9-4.7L16.5 3q-4.5 6-9 0Z" fill="var(--swatch)" stroke="var(--piping)"/><path d="m8.5 4.2 3.5 4 3.5-4M6.3 13v5m11.4-5v5" stroke="var(--piping)" stroke-width="1.3"/>',
  book: '<path d="M3 5c3-1 6 0 9 2 3-2 6-3 9-2v14c-3-1-6 0-9 2-3-2-6-3-9-2zM12 7v14"/>',
  share:
    '<circle cx="17" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="17" cy="19" r="3"/><path d="m8.5 10.5 6-4m-6 7 6 4"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',
  rotate: '<path d="M19.2 9a8 8 0 1 0 .4 5M20 3v6h-6"/>',
  file: '<path d="M5 2h9l5 5v15H5zM14 2v6h5M8 13h8m-8 4h8"/>',
  trophy:
    '<path d="M7 3h10v5c0 5-2 7-5 8-3-1-5-3-5-8zM7 5H3c0 5 1 7 6 8m8-8h4c0 5-1 7-6 8m-3 3v4m-5 1h10"/>',
  locker: '<rect x="4" y="2" width="16" height="20" rx="1"/><path d="M8 6h8m-8 3h8m-8 5v3"/>',
  volume: '<path d="M4 9h4l5-5v16l-5-5H4z"/>',
  layers: '<path d="m2 8 10-5 10 5-10 5zM3 12l9 5 9-5M3 16l9 5 9-5"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-2c0-6 16-6 16 0v2"/>',
  photo:
    '<rect x="2" y="4" width="20" height="16" rx="2"/><circle cx="8" cy="9" r="2"/><path d="m4 18 5-5 3 3 4-5 5 6"/>',
  chev: '<path d="m8 4 8 8-8 8"/>',
  grid: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>',
  mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m3 6 9 7 9-7"/>',
  court:
    '<rect x="2" y="5" width="20" height="14" rx="1"/><path d="M12 5v14M2 9h4v6H2m20-6h-4v6h4"/>',
};
export const icon = (name, size = 20) =>
  '<svg aria-hidden="true" width="' +
  size +
  '" height="' +
  size +
  '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
  (icons[name] || '') +
  '</svg>';
export const wordmark = () =>
  '<svg class="wordmark" aria-hidden="true" viewBox="0 0 270 190"><use href="/assets/wordmark.svg#wordmark"/></svg>';
