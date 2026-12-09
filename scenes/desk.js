const labels = {
  ru: {
    desk: 'Судейский столик',
    home: 'Хозяева',
    away: 'Гости',
    start: 'Начало матча',
    live: 'Идёт игра',
    final: 'Матч окончен',
    result: 'ИТОГ',
    score: 'Счёт',
    protocol: 'Протокол матча',
    open: 'Открыть протокол',
    close: 'Свернуть протокол',
    periods: 'Счёт по четвертям',
    period: 'Период',
    quarter: (n) => `${n}-я четверть`,
    ot: (n) => `Овертайм ${n}`,
    periodWait: 'Счёт по четвертям появится в протоколе матча.',
    teamStats: 'Командная статистика',
    metric: 'Показатель',
    statsWait: 'Показатели команд пока не опубликованы.',
    pts: 'Очки',
    reb: 'Подборы',
    ast: 'Передачи',
    stl: 'Перехваты',
    blk: 'Блок-шоты',
    ending: 'Последние две минуты',
    before: 'Моменты концовки появятся после записи событий в протокол.',
    noEnding: 'В протоколе пока нет событий последних двух минут.',
    event: 'Момент матча',
    left: 'До сирены',
    earlier: 'Раньше',
    later: 'Позже',
    scoreboard: 'Табло матча',
    unknown: 'Нет данных',
    noTeam: 'Участник уточняется',
  },
  kk: {
    desk: 'Төрешілер үстелі',
    home: 'Алаң иелері',
    away: 'Қонақтар',
    start: 'Матчтың басталуы',
    live: 'Ойын жүріп жатыр',
    final: 'Матч аяқталды',
    result: 'ЕСЕП',
    score: 'Есеп',
    protocol: 'Матч хаттамасы',
    open: 'Хаттаманы ашу',
    close: 'Хаттаманы жабу',
    periods: 'Ширектер бойынша есеп',
    period: 'Кезең',
    quarter: (n) => `${n}-ширек`,
    ot: (n) => `${n}-овертайм`,
    periodWait: 'Ширектердің есебі матч хаттамасында көрсетіледі.',
    teamStats: 'Командалар статистикасы',
    metric: 'Көрсеткіш',
    statsWait: 'Командалардың көрсеткіштері әлі жарияланған жоқ.',
    pts: 'Ұпай',
    reb: 'Қалқаннан қайтқан доп',
    ast: 'Нәтижелі пас',
    stl: 'Допты қағып әкету',
    blk: 'Блок-шот',
    ending: 'Соңғы екі минут',
    before: 'Ойынның соңғы сәттері хаттамаға енгізілгеннен кейін көрсетіледі.',
    noEnding: 'Хаттамада соңғы екі минуттың оқиғалары әзірге жоқ.',
    event: 'Ойын сәті',
    left: 'Сиренаға дейін',
    earlier: 'Алдыңғы',
    later: 'Келесі',
    scoreboard: 'Матч таблосы',
    unknown: 'Дерек жоқ',
    noTeam: 'Қатысушы нақтылануда',
  },
};

const styles = `
  :host { display:block; min-width:0; color:#101b28; font-family:inherit; --paper:#f5f1e6; --blue:#122031; --ember:#ff884d; }
  *, *::before, *::after { box-sizing:border-box; }
  .desk { container-type:inline-size; width:100%; min-width:0; }
  .sr { position:absolute; width:1px; height:1px; padding:0; clip-path:inset(50%); white-space:nowrap; overflow:hidden; }
  .stage { position:relative; isolation:isolate; padding:clamp(24px,5cqi,46px) 6% clamp(22px,4.6cqi,42px); overflow:hidden; border-radius:4px 4px 0 0;
    background: radial-gradient(ellipse at 29% -25%,#4b5660 0,transparent 58%), linear-gradient(155deg,#202c38 2%,#101a25 65%,#182532); }
  .stage::before { position:absolute; z-index:-2; content:''; inset:59% -9% -22%; transform:skewY(-2deg);
    background:repeating-linear-gradient(0deg,transparent 0 22px,#ffffff09 23px,transparent 24px),linear-gradient(109deg,#6c5946,#463d33 57%,#332e29);
    border-top:1px solid #a2927a; }
  .stage::after { content:''; position:absolute; z-index:-1; left:8%; right:6%; bottom:9%; height:15%; border-radius:50%; background:#06090bd4; filter:blur(7px); }
  .board { position:relative; isolation:isolate; max-width:750px; margin:auto; transform:perspective(880px) rotateX(6deg) rotateY(-4deg) rotateZ(-.8deg);
    padding:clamp(9px,2.3cqi,20px) clamp(9px,2.25cqi,19px) clamp(10px,2.1cqi,18px);
    border:1px solid #58616b; border-radius:7px; color:#eee9da; background:linear-gradient(155deg,#36414b 0%,#222d38 19%,#15202c 75%,#18222e);
    box-shadow:inset 0 2px 0 #79858a76,inset 0 -2px 1px #02070daa,1px 5px 0 #1b232b,2px 7px 0 #080e16,5px 10px 9px #090b0d80; }
  .board::before,.board::after { content:''; position:absolute; width:5px; height:5px; top:5px; border-radius:50%; background:linear-gradient(135deg,#8a9190 35%,#30383d 40% 60%,#6c797b 65%); box-shadow:0 1px 1px #000; }
  .board::before { left:5px; } .board::after { right:5px; }
  .layout { display:grid; grid-template-columns:minmax(0,1fr) minmax(65px,.78fr) minmax(0,1fr); gap:clamp(5px,2.3cqi,22px); align-items:start; }
  .team { min-width:0; display:grid; justify-items:center; align-content:start; }
  .team-name { width:100%; display:grid; place-items:center; min-height:2.35em; margin:0 0 clamp(8px,1.8cqi,15px); text-align:center; line-height:1.1; font-size:clamp(.73rem,2.4cqi,1.12rem); font-weight:720; overflow-wrap:anywhere; }
  .digits { display:flex; justify-content:center; align-items:stretch; gap:clamp(2px,.65cqi,6px); width:100%; perspective:380px; }
  .digit { position:relative; flex:1 1 0; max-width:82px; height:clamp(44px,12.6cqi,99px); min-width:0; border-radius:3px; box-shadow:0 2px 0 #78776d,0 4px 0 #b6b3a5,0 6px 5px #080d13;
    background:linear-gradient(170deg,#fbf7e8,#d9d5c5); color:#1d2932; font-family:'Arial Narrow','Helvetica Neue',Arial,sans-serif; font-size:clamp(31px,10.2cqi,80px); font-weight:800; font-variant-numeric:tabular-nums; text-align:center; }
  .team:last-child .digit { color:#ad4524; }
  .digits.three .digit { font-size:clamp(21px,7.2cqi,67px); }
  .digit::before,.digit::after { content:''; position:absolute; z-index:4; pointer-events:none; }
  .digit::before { left:50%; top:0; transform:translate(-50%,-65%); width:clamp(3px,.75cqi,7px); height:clamp(8px,1.75cqi,14px); border-radius:4px;
    background:linear-gradient(90deg,#56626b,#e1e5df 37%,#b5bdbb 55%,#5b6870); border:1px solid #798082; box-shadow:0 2px 2px #606665; }
  .digit::after { top:50%; height:2px; left:0; right:0; transform:translateY(-1px); background:linear-gradient(#151e2a70,#faf9ef98); }
  .digit-face,.half span { display:grid; place-items:center; position:absolute; inset:0; line-height:1; }
  .half { position:absolute; left:0; right:0; z-index:2; height:50%; overflow:hidden; background:linear-gradient(170deg,#faf6e6,#dfdccd); backface-visibility:hidden; transform-style:preserve-3d; }
  .half span { height:200%; } .old { top:0; border-radius:3px 3px 0 0; transform-origin:center bottom; animation:desk-fold .15s ease-in both; }
  .new { bottom:0; border-radius:0 0 3px 3px; transform-origin:center top; animation:desk-unfold .19s .14s ease-out both; } .new span { top:auto; bottom:0; }
  @keyframes desk-fold { to { transform:rotateX(-90deg); } } @keyframes desk-unfold { from { transform:rotateX(90deg); } }
  .clock { min-width:0; align-self:center; margin-top:9px; padding:clamp(7px,1.6cqi,14px) 3px; text-align:center; border-radius:3px; background:linear-gradient(160deg,#121b22,#1c2931); box-shadow:inset 1px 2px 4px #080f15,0 1px 0 #5c6262; }
  .clock-state,.clock-meta { display:block; font-size:clamp(.67rem,1.7cqi,.85rem); line-height:1.25; overflow-wrap:anywhere; }
  .clock-state { color:#e6e7df; } .clock-meta { color:#c1c8c3; } .clock-meta:empty { display:none; }
  .clock-value { display:block; color:#ffad6a; font:700 clamp(.87rem,3.7cqi,2.1rem)/1.45 ui-monospace,SFMono-Regular,Consolas,monospace; font-variant-numeric:tabular-nums; }
  .pad { position:relative; z-index:1; color:var(--blue); background:var(--paper); border:1px solid #c8c4b6; border-top:0; border-radius:0 0 4px 4px; box-shadow:inset 0 -3px 0 #e0dbcf; }
  summary { display:flex; align-items:center; gap:clamp(8px,2cqi,16px); min-height:65px; padding:13px clamp(12px,3cqi,28px); cursor:pointer; list-style:none; }
  summary::-webkit-details-marker { display:none; } summary:focus-visible,button:focus-visible,input:focus-visible { outline:3px solid #ae4a24; outline-offset:-3px; }
  .paper-icon { position:relative; flex:0 0 26px; width:26px; height:32px; border:1px solid #727c7c; border-radius:1px; transform:rotate(-8deg); box-shadow:2px 2px 0 #f8f6eb,3px 3px 0 #969d99;
    background:linear-gradient(90deg,transparent 19%,#b65d3b66 20% 23%,transparent 24%),repeating-linear-gradient(0deg,#f9f7ed 0 4px,#b2bbb8 5px,#f9f7ed 6px); }
  .paper-icon::after { content:''; position:absolute; width:4px; height:28px; left:20px; bottom:-3px; transform:rotate(35deg); background:linear-gradient(0deg,#263039 0 6%,#bc9c71 7% 20%,#de7941 20% 83%,#c6c7be 83% 90%,#c57e6d 90%); clip-path:polygon(0 0,100% 0,100% 78%,50% 100%,0 78%); }
  .summary-title { font-size:clamp(1rem,3.1cqi,1.38rem); font-weight:750; line-height:1.16; } .summary-action { display:flex; align-items:center; gap:8px; margin-inline-start:auto; font-size:.81rem; font-weight:650; line-height:1.2; }
  .summary-action::after { content:''; width:9px; height:9px; flex:0 0 9px; margin:0 1px 4px; border:solid currentColor; border-width:0 1.5px 1.5px 0; transform:rotate(45deg); } details[open] .summary-action::after { transform:rotate(225deg); margin:4px 1px 0; }
  .protocol { padding:0 clamp(12px,3cqi,27px) clamp(17px,3cqi,28px); } .block { padding:clamp(14px,2.7cqi,22px) 0 0; margin:0 0 clamp(14px,2.7cqi,22px); border-top:1px solid #c6c4b7; }
  .block:last-child { margin-bottom:0; } h3 { margin:0 0 10px; color:var(--blue); font-size:clamp(1rem,2.8cqi,1.28rem); line-height:1.22; font-weight:740; }
  .empty { margin:0; color:#4c5660; font-size:.93rem; line-height:1.44; }
  table { width:100%; border-collapse:collapse; table-layout:fixed; font-size:clamp(.85rem,2.3cqi,1rem); line-height:1.28; font-variant-numeric:tabular-nums; }
  th,td { text-align:end; padding:7px 3px 7px 8px; vertical-align:middle; overflow-wrap:anywhere; } thead th { vertical-align:bottom; color:#37414c; font-size:.83rem; font-weight:700; } th:first-child { width:38%; padding-inline-start:0; text-align:start; } tbody th { font-weight:550; }
  tbody tr { border-top:1px solid #d5d1c4; } tbody td { font-weight:670; }
  .replay-score { display:flex; align-items:end; flex-wrap:wrap; gap:5px 20px; margin:0; font-variant-numeric:tabular-nums; color:var(--blue); }
  .replay-score b { font-size:clamp(1.5rem,4.4cqi,2rem); line-height:1.08; } .time-label { font-size:.86rem; color:#41505a; } .event-label { font-weight:620; margin:8px 0 0; line-height:1.3; }
  .scrub { display:grid; grid-template-columns:auto minmax(44px,1fr) auto; align-items:center; gap:9px; margin-top:10px; }
  .scrub input { accent-color:#b74e2a; min-width:0; width:100%; height:44px; margin:0; cursor:pointer; }
  .scrub button { white-space:normal; border:1px solid #89908b; background:#fcf9ef; color:#182733; border-radius:3px; min-height:44px; padding:4px 9px; font-family:inherit; font-size:.85rem; line-height:1.1; font-weight:650; cursor:pointer; }
  .scrub button:disabled { opacity:.48; cursor:default; }
  @container(max-width:365px){ .stage { padding-inline:3%; } .board { padding-inline:8px; } .layout { gap:5px; grid-template-columns:minmax(0,1fr) minmax(55px,.74fr) minmax(0,1fr); } .summary-action .text { display:none; } .scrub { gap:5px; } }
  @media(prefers-reduced-motion:reduce){ *,*::before,*::after { animation-duration:0s!important; animation-delay:0s!important; transition-duration:0s!important; } }
  @media(forced-colors:active){ .digit,.clock,.pad,.board { border:1px solid CanvasText; } .scrub button { color:ButtonText; } }
  @media print{ .stage { print-color-adjust:exact; } .summary-action,.scrub { display:none; } }
`;

function element(doc, tag, className, text) {
  const node = doc.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function count(value) {
  if (typeof value !== 'number' && !(typeof value === 'string' && /^\d+$/.test(value))) return null;
  const number = Number(value);
  return Number.isSafeInteger(number) && number >= 0 ? number : null;
}

function periodName(period, words) {
  return period && period > 0 ? (period > 4 ? words.ot(period - 4) : words.quarter(period)) : '';
}

function printableDate(date) {
  if (!date) return '';
  const parts = String(date).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return parts ? `${parts[3]}.${parts[2]}.${parts[1]}` : String(date);
}

function clockText(remaining) {
  return `${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, '0')}`;
}

function endingEvents(match) {
  if (match.status !== 'live' && match.status !== 'final') return [];
  const events = Array.isArray(match.events) ? match.events : [];
  const quarters = Array.isArray(match.quarters) ? match.quarters : [];
  const played = quarters.reduce(
    (last, scores, i) =>
      Array.isArray(scores) && scores.some((v) => count(v) !== null) ? i + 1 : last,
    0
  );
  const decisive = events.reduce(
    (p, e) => Math.max(p, count(e?.period) ?? 0),
    Math.max(4, played, count(match.period) ?? 0)
  );
  return events
    .filter(
      (e) =>
        e && count(e.period) === decisive && count(e.remaining) !== null && Number(e.remaining) <= 120
    )
    .sort((a, b) => Number(b.remaining) - Number(a.remaining));
}

/** Mount a bilingual referee table. Use the returned cleanup.update(match) on a feed refresh. */
export function mountDesk(root, { lang = 'kk', match = {} } = {}) {
  const language = /^(ru|rus)/i.test(lang) ? 'ru' : 'kk';
  const words = labels[language];
  const doc = root.ownerDocument;
  const el = (tag, cls, txt) => element(doc, tag, cls, txt);
  const host = el('div');
  root.append(host);
  const shadow = host.attachShadow({ mode: 'open' });
  const style = el('style', '', styles);
  const section = el('section', 'desk');
  section.lang = language;
  section.setAttribute('aria-label', words.desk);
  shadow.append(style, section);

  const stage = el('div', 'stage');
  const board = el('div', 'board');
  const layout = el('div', 'layout');
  layout.setAttribute('aria-hidden', 'true');
  const boardSummary = el('p', 'sr');
  boardSummary.setAttribute('aria-live', 'polite');
  boardSummary.setAttribute('aria-atomic', 'true');
  function teamView() {
    const node = el('div', 'team');
    const name = el('span', 'team-name');
    const digits = el('span', 'digits');
    node.append(name, digits);
    return { node, name, digits };
  }
  const home = teamView();
  const away = teamView();
  const clock = el('div', 'clock');
  const stateLine = el('span', 'clock-state');
  const value = el('strong', 'clock-value');
  const meta = el('span', 'clock-meta');
  clock.append(stateLine, value, meta);
  layout.append(home.node, clock, away.node);
  board.append(layout);
  stage.append(board, boardSummary);

  const details = el('details', 'pad');
  const summary = el('summary');
  const paper = el('span', 'paper-icon');
  paper.setAttribute('aria-hidden', 'true');
  const summaryAction = el('span', 'summary-action');
  const summaryLabel = el('span', 'text', words.open);
  summaryAction.append(summaryLabel);
  summaryAction.setAttribute('aria-hidden', 'true');
  summary.append(paper, el('span', 'summary-title', words.protocol), summaryAction);
  const protocol = el('div', 'protocol');
  details.append(summary, protocol);
  details.addEventListener('toggle', () => {
    summaryLabel.textContent = details.open ? words.close : words.open;
  });
  section.append(stage, details);
  let current = {};
  let lastOpening = null;
  let previousReplayEvent = null;

  function setDigits(box, score, animate) {
    const next = score === null ? '––' : String(score).padStart(2, '0');
    const prev = box.dataset.score;
    if (prev === next) return;
    box.dataset.score = next;
    box.classList.toggle('three', next.length > 2);
    const reduced = doc.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const fragment = doc.createDocumentFragment();
    for (let i = 0; i < next.length; i++) {
      const digit = el('span', 'digit');
      digit.append(el('span', 'digit-face', next[i]));
      if (animate && !reduced && prev?.length === next.length && prev[i] !== next[i]) {
        const upper = el('span', 'half old');
        const lower = el('span', 'half new');
        upper.append(el('span', '', prev[i]));
        lower.append(el('span', '', next[i]));
        lower.addEventListener(
          'animationend',
          () => {
            upper.remove();
            lower.remove();
          },
          { once: true }
        );
        digit.append(upper, lower);
      }
      fragment.append(digit);
    }
    box.replaceChildren(fragment);
  }

  function addBlock(title) {
    const group = el('section', 'block');
    group.append(el('h3', '', title));
    protocol.append(group);
    return group;
  }

  function renderTable(group, heading, rows, emptyText) {
    if (!rows.length) {
      group.append(el('p', 'empty', emptyText));
      return;
    }
    const table = el('table');
    table.setAttribute('aria-label', group.firstElementChild.textContent);
    const head = table.createTHead().insertRow();
    for (const title of [heading, home.name.textContent, away.name.textContent]) {
      const th = el('th', '', title);
      th.scope = 'col';
      head.append(th);
    }
    const body = table.createTBody();
    for (const [label, h, a] of rows) {
      const row = body.insertRow();
      const title = el('th', '', label);
      title.scope = 'row';
      row.append(title);
      for (const point of [h, a]) {
        const cell = row.insertCell();
        cell.textContent = point ?? '—';
        if (point === null) cell.setAttribute('aria-label', words.unknown);
      }
    }
    group.append(table);
  }

  function renderReplay(preserveFocus) {
    const area = addBlock(words.ending);
    const events = endingEvents(current);
    if (!events.length) {
      area.append(el('p', 'empty', current.status === 'scheduled' ? words.before : words.noEnding));
      return;
    }
    const frame = el('div');
    frame.setAttribute('aria-live', 'polite');
    frame.setAttribute('aria-atomic', 'true');
    const line = el('p', 'replay-score');
    const at = el('b');
    const time = el('span', 'time-label');
    const title = el('p', 'event-label');
    line.append(at, time);
    frame.append(line, title);
    area.append(frame);
    const controls = el('div', 'scrub');
    const previous = el('button', '', words.earlier),
      next = el('button', '', words.later),
      range = el('input');
    previous.type = next.type = 'button';
    range.type = 'range';
    range.min = '0';
    range.max = String(events.length - 1);
    range.step = '1';
    range.setAttribute('aria-label', words.event);
    for (const [node, key] of [
      [previous, 'prev'],
      [range, 'range'],
      [next, 'next'],
    ])
      node.dataset.replayFocus = key;
    let selected = 0;
    const eventKey = (e) =>
      [
        e.period,
        e.remaining,
        e.home,
        e.away,
        typeof e.label === 'string' ? e.label : (e.label?.[language] ?? ''),
      ].join('|');
    if (lastOpening === current.id && previousReplayEvent !== null) {
      const saved = events.findIndex((e) => eventKey(e) === previousReplayEvent);
      if (saved >= 0) selected = saved;
    }
    function jump(index) {
      selected = Math.max(0, Math.min(events.length - 1, index));
      const event = events[selected];
      const h = count(event.home),
        a = count(event.away);
      const elapsed = clockText(Number(event.remaining));
      at.textContent = `${h ?? '—'} : ${a ?? '—'}`;
      time.textContent = `${periodName(Number(event.period), words)} · ${words.left} ${elapsed}`;
      title.textContent =
        typeof event.label === 'string' ? event.label : event.label?.[language] || '';
      title.hidden = !title.textContent;
      range.value = String(selected);
      range.setAttribute('aria-valuetext', `${time.textContent}. ${words.score} ${at.textContent}`);
      previous.disabled = selected === 0;
      next.disabled = selected === events.length - 1;
      previousReplayEvent = eventKey(event);
    }
    range.addEventListener('input', () => jump(Number(range.value)));
    previous.addEventListener('click', () => jump(selected - 1));
    next.addEventListener('click', () => jump(selected + 1));
    if (events.length > 1) {
      controls.append(previous, range, next);
      area.append(controls);
    }
    jump(selected);
    if (preserveFocus)
      controls
        .querySelector(`[data-replay-focus="${preserveFocus}"]:not(:disabled)`)
        ?.focus({ preventScroll: true });
  }

  function update(nextMatch) {
    const first = lastOpening === null;
    current = nextMatch && typeof nextMatch === 'object' ? nextMatch : {};
    const same = lastOpening === current.id;
    if (!same) {
      previousReplayEvent = null;
      details.open = false;
    }
    const focusBefore = same ? shadow.activeElement?.dataset.replayFocus : null;
    const status = ['live', 'final'].includes(current.status) ? current.status : 'scheduled';
    home.name.textContent = current.home || words.noTeam;
    away.name.textContent = current.away || words.noTeam;
    const score = status !== 'scheduled' && Array.isArray(current.score) ? current.score : [];
    const h = count(score[0]),
      a = count(score[1]);
    setDigits(home.digits, h, same && !first);
    setDigits(away.digits, a, same && !first);
    stateLine.textContent = { scheduled: words.start, live: words.live, final: words.final }[status];
    value.textContent =
      status === 'scheduled'
        ? current.time || '—'
        : status === 'live'
          ? current.clock || '—'
          : words.result;
    meta.textContent =
      status === 'scheduled' ? printableDate(current.date) : periodName(count(current.period), words);
    const summaryText = `${stateLine.textContent}. ${home.name.textContent} — ${away.name.textContent}. ${status === 'scheduled' ? `${meta.textContent} ${value.textContent}` : `${words.score} ${h ?? '—'} : ${a ?? '—'}. ${meta.textContent} ${current.clock || ''}`}`;
    if (boardSummary.textContent !== summaryText) boardSummary.textContent = summaryText;
    protocol.replaceChildren();
    const quarters =
      status !== 'scheduled' && Array.isArray(current.quarters) ? current.quarters : [];
    const rows = quarters.flatMap((pair, i) => {
      if (!Array.isArray(pair)) return [];
      const values = [count(pair[0]), count(pair[1])];
      return values.every((v) => v === null) ? [] : [[periodName(i + 1, words), ...values]];
    });
    renderTable(addBlock(words.periods), words.period, rows, words.periodWait);
    const stats = status !== 'scheduled' ? current.stats : null;
    const measures = ['reb', 'ast', 'stl', 'blk'].flatMap((key) => {
      const values = [count(stats?.home?.[key]), count(stats?.away?.[key])];
      return values.every((v) => v === null) ? [] : [[words[key], ...values]];
    });
    if (measures.length && (h !== null || a !== null)) measures.unshift([words.pts, h, a]);
    renderTable(addBlock(words.teamStats), words.metric, measures, words.statsWait);
    renderReplay(focusBefore);
    lastOpening = current.id;
  }
  update(match);
  const cleanup = () => host.remove();
  cleanup.update = update;
  return cleanup;
}
