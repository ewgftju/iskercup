const lexicon = {
  ru: {
    ticket: 'Билет игрового вечера',
    evening: 'Игровой вечер',
    results: 'Итоги вечера',
    city: 'Атырау',
    zone: 'Время Атырау · UTC+5',
    league: 'Любительская баскетбольная лига 5×5',
    flip: 'Показать афишу',
    back: 'Показать билет',
    add: 'В календарь',
    share: 'Поделиться',
    save: 'Скачать афишу PNG',
    wait: 'Готовим афишу…',
    ready: 'Афиша готова.',
    error: 'Не удалось выполнить действие. Попробуйте ещё раз.',
    scheduled: 'Начало',
    final: 'Итог',
    live: 'Идёт игра',
    awaiting: 'Счёт уточняется',
    match: 'Открыть матч',
    noGames: 'На этот вечер матчи пока не назначены.',
    link: 'Ссылка на игровой вечер',
    copied: 'Ссылка скопирована.',
    home: 'Хозяева',
    away: 'Гости',
    pending: 'Соперник уточняется',
  },
  kk: {
    ticket: 'Ойын кешінің билеті',
    evening: 'Ойын кеші',
    results: 'Кештің қорытындысы',
    city: 'Атырау',
    zone: 'Атырау уақыты · UTC+5',
    league: 'Әуесқой баскетбол лигасы 5×5',
    flip: 'Афишаны көрсету',
    back: 'Билетті көрсету',
    add: 'Күнтізбеге қосу',
    share: 'Бөлісу',
    save: 'PNG афишаны жүктеу',
    wait: 'Афиша дайындалып жатыр…',
    ready: 'Афиша дайын.',
    error: 'Әрекет орындалмады. Қайталап көріңіз.',
    scheduled: 'Басталуы',
    final: 'Қорытынды есеп',
    live: 'Ойын жүріп жатыр',
    awaiting: 'Есеп нақтылануда',
    match: 'Матчты ашу',
    noGames: 'Бұл кешке матчтар әзірге жоспарланбаған.',
    link: 'Ойын кешінің сілтемесі',
    copied: 'Сілтеме көшірілді.',
    home: 'Алаң иелері',
    away: 'Қонақтар',
    pending: 'Қарсылас нақтылануда',
  },
};

const sheet = `
  :host{display:block;min-width:0;font-family:inherit;--tk-paper:#f8f1db;--tk-ink:#192a40;--tk-accent:#ef7947;--tk-line:#aaab9b;}
  *,*::after,*::before{box-sizing:border-box} .ticket-module{width:100%;container-type:inline-size;isolation:isolate;}
  button,a,input{font:inherit}button,a{touch-action:manipulation}button:focus-visible,a:focus-visible,input:focus-visible{outline:3px solid #de6a33;outline-offset:2px}
  [hidden]{display:none!important}.surfaces{perspective:1000px}.surface{transform-origin:50% 50%;backface-visibility:hidden;min-width:0;}
  .ticket{--division:25%;position:relative;display:grid;grid-template-columns:minmax(0,var(--division)) minmax(0,1fr);color:var(--tk-ink);min-width:0;border-radius:5px;overflow:hidden;background:var(--tk-paper);
  -webkit-mask-image:radial-gradient(circle at var(--division) top,transparent 6px,#000 7px),radial-gradient(circle at var(--division) bottom,transparent 6px,#000 7px);-webkit-mask-composite:source-in;mask-image:radial-gradient(circle at var(--division) top,transparent 6px,#000 7px),radial-gradient(circle at var(--division) bottom,transparent 6px,#000 7px);mask-composite:intersect;}
  .stub{position:relative;display:flex;flex-direction:column;justify-content:space-between;min-width:0;isolation:isolate;overflow:hidden;padding:clamp(14px,3cqi,26px) clamp(12px,2.5cqi,22px);border-right:2px dashed #bbb49d;background:#1d3046;color:var(--tk-paper);}
  .stub-wordmark{display:block;width:min(100%,118px);height:auto;aspect-ratio:270/190;flex:none;fill:currentColor;position:relative;z-index:2}
  .stub svg.art{position:absolute;z-index:-1;width:147%;max-width:none;height:70%;right:-77%;bottom:-4%;transform:rotate(17deg);overflow:visible;}
  .stub-code{display:block;margin-top:20px;font:700 clamp(.74rem,2.1cqi,.96rem)/1.22 ui-monospace,monospace;letter-spacing:.06em;}
  .program{min-width:0;display:flex;flex-direction:column;padding:clamp(16px,3.4cqi,30px);border:1px solid #c4c1ab;border-left:0;}
  .pretitle{font-size:.82rem;font-weight:700;line-height:1.2;color:#8a3c25;letter-spacing:.07em;text-transform:uppercase;}
  .date{margin:5px 0 14px;overflow-wrap:anywhere;font-weight:800;font-size:clamp(1.15rem,3.8cqi,2.2rem);line-height:1.08;letter-spacing:-.03em;}
  .games{display:grid;min-width:0;}
  .game{display:grid;grid-template-columns:max-content minmax(0,1fr) max-content;align-items:center;gap:clamp(8px,2.2cqi,19px);min-width:0;padding:clamp(10px,1.7cqi,15px) 0;border:0;border-top:1px solid #acae9e;line-height:1.2;background:none;text-align:start;color:var(--tk-ink);width:100%;border-radius:0;}
  button.game{cursor:pointer}button.game:hover .opponents,button.game:focus-visible .opponents{text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:3px;color:#8e3c25;}
  .slot{align-self:start;min-width:0;padding-top:2px;font:bold clamp(.88rem,2.4cqi,1.18rem)/1.14 ui-monospace,monospace;color:#8d3e24;font-variant-numeric:tabular-nums;}
  .teams{display:grid;gap:4px;min-width:0;}.stage{font-size:.75rem;color:#485965;line-height:1.2;overflow-wrap:anywhere;}
  .opponents{display:grid;gap:2px;font-weight:720;overflow-wrap:anywhere;font-size:clamp(.91rem,2.5cqi,1.12rem);}
  .end{align-self:end;font:700 clamp(.82rem,2cqi,1.05rem)/1.3 ui-monospace,monospace;font-variant-numeric:tabular-nums;white-space:nowrap;}
  .stamp{margin-top:9px;font-family:inherit;font-size:.78rem;font-weight:600;line-height:1.3;color:#4d5b60;}
  .back{display:grid;grid-template-columns:minmax(0,1fr);justify-items:center;align-content:start;background:radial-gradient(ellipse at 50% 45%,#394657,#1d2a3c 78%);border-radius:5px;padding:clamp(12px,2cqi,20px);}
  .back canvas{display:block;width:min(100%,355px);height:auto;aspect-ratio:4/5;box-shadow:0 5px 15px #0e172a8a;}
  .actions{margin-top:12px;display:flex;flex-wrap:wrap;align-items:center;gap:8px;}
  .act{display:inline-flex;align-items:center;justify-content:center;gap:7px;min-height:44px;padding:7px 12px;border:1px solid var(--ticket-action-border,#969f99);border-radius:3px;background:var(--ticket-action-bg,#f8f3e4);color:var(--tk-ink);font-size:.875rem;line-height:1.16;font-weight:680;text-decoration:none;text-align:center;cursor:pointer;}
  .act.flip{background:#1f3044;border-color:#1f3044;color:#fff5df;}.act:hover{filter:brightness(.94);}.act:disabled{cursor:wait;opacity:.68}
  .act svg{flex:0 0 16px;width:16px;height:16px;stroke:currentColor;stroke-width:1.7;fill:none;stroke-linecap:round;stroke-linejoin:round;}
  .status{font:inherit;font-size:.87rem;line-height:1.3;margin:8px 0 0;color:inherit;}.status:empty{display:none;}.copy{margin-top:9px;display:grid;gap:4px;font-size:.85rem;font-weight:650;}.copy input{display:block;width:100%;min-height:42px;padding:5px 8px;}
  .empty{margin:8px 0 13px;font-size:.93rem;line-height:1.4;}
  @container(max-width:480px){.ticket{--division:21%}.stub{padding:15px 8px;}.program{padding:14px 11px;}.slot{font-size:.83rem;}.game{gap:7px;}.actions{gap:6px;}.act{padding:6px 9px;}.stub-code{font-size:.72rem;writing-mode:vertical-rl;transform:rotate(180deg);align-self:flex-start;}.date{margin-bottom:10px;}}
  @container(max-width:339px){.ticket{--division:19%}.program{padding-inline:9px;}.game{grid-template-columns:max-content minmax(0,1fr);column-gap:6px;}.end{grid-column:2;justify-self:start;}.end:empty{display:none;}.act{flex:1 1 calc(50% - 6px);}.act svg{flex-basis:14px;width:14px;height:14px;}.stub{padding-inline:5px;}}
  @media(prefers-reduced-motion:reduce){.surface{animation:none!important;transition:none!important}}
  @media(forced-colors:active){.ticket,.stub,.program,.act{border:1px solid CanvasText}}
  @media print{.actions,.status,.copy{display:none}.ticket-module{print-color-adjust:exact}}
`;

const landmarks = {
  flip: '<path d="M20 7v5h-5M4 17v-5h5"/><path d="M6.2 8a7 7 0 0 1 11.5-2L20 9M4 15l2.3 3A7 7 0 0 0 18 16"/>',
  calendar:
    '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-13 4h2m4 0h2"/>',
  share:
    '<circle cx="17" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="17" cy="19" r="3"/><path d="m8.5 10.5 6-4m-6 7 6 4"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',
};
const resources = new WeakMap();
const marks = new WeakMap();
const cssFont = (size, display = false) =>
  `700 ${size}px "${display ? 'IskerTicketDisplay' : 'IskerTicketBold'}",Arial,sans-serif`;

function actualScore(game) {
  return game?.status === 'final' &&
    Array.isArray(game.score) &&
    game.score.length === 2 &&
    game.score.every((n) => Number.isSafeInteger(n) && n >= 0)
    ? game.score
    : null;
}

function stateLabel(game, words) {
  if (game.status === 'final') return actualScore(game) ? words.final : words.awaiting;
  return game.status === 'live' ? words.live : '';
}

function loadMark(doc) {
  if (marks.has(doc)) return marks.get(doc);
  const win = doc.defaultView;
  const request = (async () => {
    const response = await win.fetch(new URL('/assets/wordmark.svg', doc.baseURI));
    if (!response.ok) return null;
    const svg = new win.DOMParser().parseFromString(await response.text(), 'image/svg+xml');
    const group = svg.querySelector('symbol#wordmark g');
    if (!group) return null;
    return {
      transform: group.getAttribute('transform') || '',
      shapes: [...group.querySelectorAll('path')].map((p) => p.getAttribute('d')),
    };
  })().catch(() => null);
  marks.set(doc, request);
  return request;
}

async function posterResources(doc) {
  if (resources.has(doc)) return resources.get(doc);
  const result = (async () => {
    const win = doc.defaultView;
    const fonts = async (family, path) => {
      if (!win.FontFace || !doc.fonts) return;
      const face = new win.FontFace(family, `url("${new URL(path, doc.baseURI).href}")`, {
        weight: '700',
      });
      doc.fonts.add(await face.load());
    };
    const [, , wordmark] = await Promise.allSettled([
      fonts('IskerTicketDisplay', '/assets/fonts/display.woff'),
      fonts('IskerTicketBold', '/assets/fonts/bold.woff'),
      loadMark(doc),
    ]);
    return wordmark.status === 'fulfilled' && wordmark.value && win.Path2D
      ? wordmark.value.shapes.map((shape) => new win.Path2D(shape))
      : [];
  })();
  resources.set(doc, result);
  return result;
}

function wrapped(ctx, text, width) {
  const lines = [];
  let row = '';
  for (const word of String(text).trim().split(/\s+/)) {
    const next = row ? `${row} ${word}` : word;
    if (ctx.measureText(next).width <= width) {
      row = next;
      continue;
    }
    if (row) {
      lines.push(row);
      row = '';
    }
    for (const char of word) {
      if (row && ctx.measureText(row + char).width > width) {
        lines.push(row);
        row = '';
      }
      row += char;
    }
  }
  if (row) lines.push(row);
  return lines;
}

function fitText(
  ctx,
  text,
  x,
  y,
  w,
  h,
  maxSize,
  { display = false, align = 'left', color = '#192a40', minimum = 17 } = {}
) {
  if (!text || w <= 0 || h <= 0) return;
  let size = Math.max(minimum, Math.min(maxSize, Math.floor(h * 0.95))),
    lines;
  while (size >= minimum) {
    ctx.font = cssFont(size, display);
    lines = wrapped(ctx, text, w);
    if (lines.length * size * 1.12 <= h) break;
    size -= 1;
  }
  if (size < minimum) {
    size = minimum;
    ctx.font = cssFont(size, display);
    lines = [String(text)];
  }
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  const spacing = size * 1.12,
    start = y + h / 2 - ((lines.length - 1) * spacing) / 2;
  const left = align === 'right' ? x + w : align === 'center' ? x + w / 2 : x;
  lines.forEach((line, i) => ctx.fillText(line, left, start + i * spacing, w));
}

function headerBall(ctx) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, 1080, 360);
  ctx.clip();
  ctx.strokeStyle = '#506172';
  ctx.lineWidth = 2;
  for (let y = 42; y < 500; y += 55) {
    ctx.beginPath();
    ctx.moveTo(480, y + 110);
    ctx.lineTo(1170, y - 94);
    ctx.stroke();
  }
  ctx.translate(931, 80);
  ctx.rotate(-0.26);
  ctx.beginPath();
  ctx.arc(0, 0, 264, 0, Math.PI * 2);
  ctx.fillStyle = '#ee7c49';
  ctx.fill();
  ctx.clip();
  ctx.lineWidth = 12;
  ctx.strokeStyle = '#2c3540';
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.ellipse(-175, -10, 198, 350, -0.21, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(215, 25, 228, 343, 0.1, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-262, 50);
  ctx.bezierCurveTo(-80, 40, 92, -33, 270, -85);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-75, -278);
  ctx.bezierCurveTo(-34, -104, 52, 78, 155, 238);
  ctx.stroke();
  ctx.strokeStyle = '#f6a272';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 257, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function paintPoster(canvas, info, mark) {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw Error('Canvas unavailable');
  const { words, dateText, date, games, locale } = info;
  const cream = '#f7f1dd',
    navy = '#192a40',
    rust = '#934225';
  canvas.width = 1080;
  canvas.height = 1350;
  ctx.fillStyle = cream;
  ctx.fillRect(0, 0, 1080, 1350);
  ctx.fillStyle = navy;
  ctx.fillRect(0, 0, 1080, 360);
  headerBall(ctx);
  if (mark.length) {
    ctx.save();
    ctx.translate(62, 43);
    ctx.scale(1.01, 1.01);
    ctx.transform(1, 0, -Math.tan((5 * Math.PI) / 180), 1, 6, 2);
    ctx.fillStyle = cream;
    for (const p of mark) ctx.fill(p, 'evenodd');
    ctx.restore();
  } else {
    fitText(ctx, 'ISKER', 62, 40, 275, 88, 86, { display: true, color: cream });
    fitText(ctx, 'CUP', 62, 121, 260, 88, 86, { display: true, color: cream });
  }
  fitText(ctx, `${words.city.toLocaleUpperCase(locale)}   /   5×5`, 67, 271, 425, 54, 34, {
    color: cream,
  });
  ctx.fillStyle = '#e57843';
  ctx.fillRect(0, 356, 1080, 8);
  const allFinal = games.length > 0 && games.every(actualScore);
  fitText(
    ctx,
    (allFinal ? words.results : words.evening).toLocaleUpperCase(locale),
    62,
    412,
    957,
    99,
    81,
    { display: true }
  );
  fitText(ctx, dateText || date, 66, 528, 949, 73, 54, { color: rust });
  const start = 650,
    bottom = 1200,
    rowHeight = (bottom - start) / Math.max(games.length, 1);
  if (!games.length) fitText(ctx, words.noGames, 67, start, 940, 150, 45);
  for (let i = 0; i < games.length; i++) {
    const g = games[i],
      y = start + i * rowHeight,
      points = actualScore(g),
      flag = stateLabel(g, words);
    ctx.strokeStyle = '#87928f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(64, y);
    ctx.lineTo(1016, y);
    ctx.stroke();
    const h = rowHeight - 12,
      meta = Math.min(53, h * 0.26),
      stripe = Math.min(19, h * 0.06),
      teamH = (h - meta - stripe) / 2;
    const left = 68,
      scoreW = points ? 165 : 0;
    const detail = [g.time, g.stage].filter(Boolean).join('   /   ');
    fitText(ctx, detail, left, y + 7, flag ? 660 : 940, meta, 31, { color: rust });
    if (flag) fitText(ctx, flag, 738, y + 7, 275, meta, 25, { align: 'right', color: rust });
    for (const [j, name] of [g.home || words.pending, g.away || words.pending].entries()) {
      const ty = y + meta + stripe + teamH * j;
      fitText(ctx, name, left, ty, 946 - scoreW, teamH, 65, { display: true });
      if (points)
        fitText(ctx, String(points[j]), 857, ty, 156, teamH, 65, { align: 'right', display: true });
    }
  }
  ctx.fillStyle = '#192a40';
  ctx.fillRect(64, 1224, 952, 3);
  fitText(ctx, words.league, 65, 1252, 526, 57, 29);
  fitText(ctx, words.zone, 606, 1252, 408, 57, 27, { align: 'right' });
}

function shortDate(date) {
  const iso = String(date || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return iso ? `${iso[3]}.${iso[2]}.${iso[1]}` : String(date || '');
}

/** An evening programme, shareable poster and digital ticket. */
export function mountTicket(
  root,
  { lang = 'kk', date = '', dateText = '', games = [], onCalendar, onShare, onMatch } = {}
) {
  const doc = root.ownerDocument,
    win = doc.defaultView,
    locale = /^ru/i.test(lang) ? 'ru' : 'kk',
    words = lexicon[locale];
  const info = {
    words,
    date,
    dateText: dateText || shortDate(date),
    games: Array.isArray(games) ? games : [],
    locale,
  };
  const el = (name, cls, txt) => {
    const n = doc.createElement(name);
    if (cls) n.className = cls;
    if (txt !== undefined) n.textContent = txt;
    return n;
  };
  const S = 'http://www.w3.org/2000/svg';
  function vector(name, attrs = {}) {
    const object = doc.createElementNS(S, name);
    for (const [k, v] of Object.entries(attrs)) object.setAttribute(k, v);
    return object;
  }
  function activeButton(key, text, tag = 'button') {
    const button = el(tag, 'act ' + key);
    if (tag === 'button') button.type = 'button';
    const ico = vector('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' });
    ico.innerHTML = landmarks[key];
    button.append(ico, el('span', '', text));
    return button;
  }
  const host = el('div'),
    shadow = host.attachShadow({ mode: 'open' }),
    section = el('section', 'ticket-module');
  root.append(host);
  section.lang = locale;
  section.setAttribute('aria-label', words.ticket);
  shadow.append(el('style', '', sheet), section);
  const surfaces = el('div', 'surfaces'),
    front = el('div', 'surface ticket'),
    back = el('div', 'surface back');
  back.hidden = true;
  const stub = el('div', 'stub');
  const logo = vector('svg', {
    class: 'stub-wordmark',
    viewBox: '0 0 270 190',
    role: 'img',
    'aria-label': 'ISKER Cup',
  });
  for (const [i, line] of ['ISKER', 'CUP'].entries()) {
    const letters = vector('text', {
      x: '5',
      y: String(76 + i * 91),
      'font-family': 'Arial, sans-serif',
      'font-weight': '900',
      'font-style': 'italic',
      'font-size': '78',
      fill: 'currentColor',
    });
    letters.textContent = line;
    logo.append(letters);
  }
  loadMark(doc).then((mark) => {
    if (!mark || !root.contains(host)) return;
    const group = vector('g', {
      transform: mark.transform,
      fill: 'currentColor',
      'fill-rule': 'evenodd',
    });
    for (const path of mark.shapes) group.append(vector('path', { d: path }));
    logo.replaceChildren(group);
  });
  const art = vector('svg', { class: 'art', viewBox: '0 0 110 110', 'aria-hidden': 'true' });
  art.append(
    vector('circle', {
      cx: '55',
      cy: '55',
      r: '51',
      fill: '#e97947',
      stroke: '#f09b6e',
      'stroke-width': '1',
    }),
    vector('path', {
      d: 'M8 71 102 37M26 12c26 31 38 57 48 90M71 6c-4 27 8 48 32 56M5 56c28-2 45 16 46 50',
      stroke: '#243546',
      fill: 'none',
      'stroke-width': '2.5',
    })
  );
  stub.append(art, logo, el('span', 'stub-code', 'АТЫРАУ / 5×5'));
  const program = el('div', 'program');
  program.append(el('span', 'pretitle', words.ticket), el('p', 'date', info.dateText));
  const list = el('div', 'games');
  for (const g of info.games) {
    const row = el(onMatch ? 'button' : 'div', 'game');
    if (onMatch) {
      row.type = 'button';
      row.addEventListener('click', () => onMatch(g.id));
    }
    const teams = el('span', 'teams'),
      names = el('span', 'opponents');
    names.append(el('span', '', g.home || words.pending), el('span', '', g.away || words.pending));
    const flag = stateLabel(g, words);
    const caption = [g.stage, flag].filter(Boolean).join(' · ');
    if (caption) teams.append(el('span', 'stage', caption));
    teams.append(names);
    const points = actualScore(g),
      score = points ? points.join(' : ') : '';
    if (onMatch)
      row.setAttribute(
        'aria-label',
        `${words.match}. ${g.home || words.pending} — ${g.away || words.pending}. ${g.time || ''}. ${caption}${score ? `, ${score}` : ''}`
      );
    row.append(el('time', 'slot', g.time || '—'), teams, el('span', 'end', score));
    list.append(row);
  }
  if (!info.games.length) list.append(el('p', 'empty', words.noGames));
  program.append(list, el('span', 'stamp', words.zone));
  front.append(stub, program);
  const canvas = el('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute(
    'aria-label',
    [
      words.evening,
      info.dateText,
      ...info.games.map((g) =>
        [g.time, g.home, g.away, actualScore(g)?.join(' : ')].filter(Boolean).join(', ')
      ),
      words.zone,
    ].join('. ')
  );
  back.append(canvas);
  surfaces.append(front, back);
  const actions = el('div', 'actions'),
    flip = activeButton('flip', words.flip),
    save = activeButton('download', words.save, 'a');
  const status = el('p', 'status');
  status.setAttribute('role', 'status');
  const name = `isker-cup-${String(date || 'matchday').replace(/[^\w-]/g, '')}-${locale}.png`;
  save.href = '#';
  save.download = name;
  actions.append(flip);
  const copyLink = el('label', 'copy', words.link),
    copyInput = el('input');
  copyInput.type = 'text';
  copyInput.readOnly = true;
  copyLink.append(copyInput);
  copyLink.hidden = true;
  const showError = (err) => {
    if (err?.name !== 'AbortError') status.textContent = words.error;
  };
  if (typeof onCalendar === 'function' && info.games.length) {
    const add = activeButton('calendar', words.add);
    add.addEventListener('click', () => Promise.resolve().then(onCalendar).catch(showError));
    actions.append(add);
  }
  const share = activeButton('share', words.share);
  async function shareTicket() {
    try {
      if (typeof onShare === 'function') {
        await onShare();
        return;
      }
      if (win.navigator.share) {
        await win.navigator.share({ title: `ISKER Cup · ${info.dateText}`, url: doc.location.href });
        return;
      }
      if (win.navigator.clipboard) {
        await win.navigator.clipboard.writeText(doc.location.href);
        status.textContent = words.copied;
        return;
      }
      copyInput.value = doc.location.href;
      copyLink.hidden = false;
      copyInput.focus();
      copyInput.select();
    } catch (err) {
      showError(err);
    }
  }
  share.addEventListener('click', shareTicket);
  actions.append(share, save);
  section.append(surfaces, actions, status, copyLink);

  let reversed = false,
    turning = false,
    removed = false,
    downloadUrl = '',
    prepared = null,
    preparingDownload = false;
  function prepare() {
    if (!prepared) {
      prepared = posterResources(doc)
        .then((mark) => {
          if (!removed) paintPoster(canvas, info, mark);
        })
        .catch((err) => {
          prepared = null;
          throw err;
        });
    }
    return prepared;
  }
  async function move(node, from, to) {
    if (!node.animate || win.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const animation = node.animate(
      [
        { transform: `rotateY(${from}deg)`, opacity: from === 0 ? 1 : 0.72 },
        { transform: `rotateY(${to}deg)`, opacity: to === 0 ? 1 : 0.72 },
      ],
      { duration: 140, easing: 'ease-in-out', fill: 'forwards' }
    );
    try {
      await animation.finished;
    } catch {
    } finally {
      animation.cancel();
    }
  }
  flip.addEventListener('click', async () => {
    if (turning) return;
    turning = true;
    flip.setAttribute('aria-busy', 'true');
    const show = reversed ? front : back,
      hide = reversed ? back : front;
    try {
      if (!reversed) await prepare();
      if (removed) return;
      await move(hide, 0, reversed ? 84 : -84);
      if (removed) return;
      hide.hidden = true;
      show.hidden = false;
      reversed = !reversed;
      flip.querySelector('span').textContent = reversed ? words.back : words.flip;
      flip.setAttribute('aria-expanded', String(reversed));
      await move(show, reversed ? 84 : -84, 0);
    } catch (err) {
      showError(err);
    } finally {
      turning = false;
      flip.removeAttribute('aria-busy');
    }
  });
  back.id = 'evening-poster';
  flip.setAttribute('aria-controls', back.id);
  flip.setAttribute('aria-expanded', 'false');
  save.addEventListener('click', async (e) => {
    if (downloadUrl) return;
    e.preventDefault();
    if (preparingDownload) return;
    preparingDownload = true;
    save.setAttribute('aria-busy', 'true');
    save.querySelector('span').textContent = words.wait;
    try {
      await prepare();
      if (removed) return;
      const blob = await new Promise((ok, fail) =>
        canvas.toBlob((b) => (b ? ok(b) : fail(Error('PNG unavailable'))), 'image/png')
      );
      if (removed) return;
      downloadUrl = win.URL.createObjectURL(blob);
      save.href = downloadUrl;
      status.textContent = words.ready;
      save.click();
    } catch (err) {
      showError(err);
    } finally {
      save.removeAttribute('aria-busy');
      save.querySelector('span').textContent = words.save;
      preparingDownload = false;
    }
  });
  return () => {
    removed = true;
    host.remove();
    if (downloadUrl) win.setTimeout(() => win.URL.revokeObjectURL(downloadUrl), 1000);
  };
}
