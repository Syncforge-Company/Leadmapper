// Dashboard: overview of searches, contacts and conversion for a period, from GET /api/dashboard.

import { api } from '../../shared/api.js';

const STATUS_SLOTS = { enviado: 's1', respondeu: 's2', fechou: 's3', descartado: 's4' };
const number = new Intl.NumberFormat('pt-BR');
const percent = new Intl.NumberFormat('pt-BR', { style: 'percent', maximumFractionDigits: 0 });

// Kept between visits.
const state = { days: 30 };
let ui = null;

export function mount(root, { config }) {
  const $ = (selector) => root.querySelector(selector);
  ui = { $, config, statusLabel: Object.fromEntries(config.statuses.map((s) => [s.id, s.label])) };

  for (const button of root.querySelectorAll('.periods button')) {
    button.addEventListener('click', () => {
      state.days = Number(button.dataset.days);
      load();
    });
  }

  load();
  return () => {
    hideTooltip();
    ui = null;
  };
}

async function load() {
  if (!ui) return;
  const view = ui;
  for (const button of document.querySelectorAll('.periods button')) {
    button.setAttribute('aria-pressed', String(Number(button.dataset.days) === state.days));
  }
  view.$('#content').classList.add('loading');

  try {
    const data = await api.dashboard(state.days);
    if (ui !== view) return;
    render(data);
    view.$('#feedback').textContent = '';
  } catch (error) {
    view.$('#feedback').textContent = `Não foi possível carregar o dashboard: ${error.message}`;
    view.$('#feedback').classList.add('error');
  } finally {
    view.$('#content').classList.remove('loading');
  }
}

function render(data) {
  const { $ } = ui;
  const hasHistory = data.searches.length > 0 || Object.keys(data.statusNow).length > 0 || data.kpis.contacted > 0;
  $('#empty').hidden = hasHistory;
  $('#period-label').textContent = data.period.days
    ? `Últimos ${data.period.days} dias, comparado com os ${data.period.days} dias anteriores`
    : `Desde ${formatDate(data.period.start)}`;

  renderKpis(data.kpis, data.previous);
  renderDaily(data.daily);
  renderBars($('#funnel'), funnelRows(data.funnel));
  renderStatusNow(data.statusNow);
  renderBars($('#by-niche'), nicheRows(data.niches), 'Nenhum nicho no período.');
  renderSearches(data.searches);
  renderActivity(data.activity);
}

/* ---------- helpers ---------- */

function el(tag, { className, text, attrs } = {}, children = []) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  for (const [key, value] of Object.entries(attrs ?? {})) node.setAttribute(key, value);
  node.append(...children);
  return node;
}

function formatDate(value) {
  return new Date(value.length === 10 ? `${value}T12:00:00` : value).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
  });
}

function formatDateTime(value) {
  return new Date(value).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

// Top of the scale: 2, 4, 6, 8 or 10 times a power of ten, so the middle line is a whole number.
function niceMax(value) {
  if (value <= 2) return 2;
  const power = 10 ** Math.floor(Math.log10(value));
  return [2, 4, 6, 8, 10].map((step) => step * power).find((candidate) => candidate >= value);
}

function signed(value, suffix = '') {
  if (value === 0) return 'igual';
  return `${value > 0 ? '▲ +' : '▼ −'}${number.format(Math.abs(value))}${suffix}`;
}

/* ---------- KPIs ---------- */

function renderKpis(kpis, previous) {
  const count = (key) => (previous ? signed(kpis[key] - previous[key]) : null);
  const rate = (key) => {
    if (!previous || kpis[key] === null || previous[key] === null) return null;
    return signed(Math.round((kpis[key] - previous[key]) * 100), ' p.p.');
  };

  const tiles = [
    { label: 'Leads encontrados', value: number.format(kpis.leadsFound), delta: count('leadsFound') },
    { label: 'Leads contatados', value: number.format(kpis.contacted), delta: count('contacted') },
    {
      label: 'Taxa de resposta',
      value: kpis.replyRate === null ? '–' : percent.format(kpis.replyRate),
      detail: `${number.format(kpis.replied)} de ${number.format(kpis.contacted)} responderam`,
      delta: rate('replyRate'),
    },
    {
      label: 'Fechados',
      value: number.format(kpis.closed),
      detail: kpis.closeRate === null ? 'nenhum contato no período' : `${percent.format(kpis.closeRate)} dos contatados`,
      delta: count('closed'),
    },
    { label: 'Buscas na SerpAPI', value: number.format(kpis.serpSearches), delta: count('serpSearches') },
    { label: 'Chamadas de IA', value: number.format(kpis.aiCalls), delta: count('aiCalls') },
  ];

  ui.$('#kpis').replaceChildren(
    ...tiles.map((tile) =>
      el('li', { className: 'card kpi' }, [
        el('span', { className: 'label', text: tile.label }),
        el('strong', { className: 'value', text: tile.value }),
        ...(tile.detail ? [el('span', { className: 'detail', text: tile.detail })] : []),
        ...(tile.delta
          ? [
              el('span', { className: 'detail' }, [
                el('span', { className: 'delta', text: tile.delta === 'igual' ? 'Igual' : tile.delta }),
                ' vs período anterior',
              ]),
            ]
          : []),
      ]),
    ),
  );
}

/* ---------- Daily activity ---------- */

function renderDaily(daily) {
  const max = niceMax(Math.max(0, ...daily.map((day) => Math.max(day.contacted, day.replied))));
  const height = (value) => `${(value / max) * 100}%`;

  const plot = el(
    'div',
    { className: 'plot' },
    daily.map((day) => {
      const label = `${formatDate(day.date)}: ${day.contacted} contatados, ${day.replied} respostas`;
      const column = el('div', { className: 'day', attrs: { tabindex: '0', 'aria-label': label } }, [
        el('span', { className: 's1', attrs: { style: `height:${height(day.contacted)}` } }),
        el('span', { className: 's2', attrs: { style: `height:${height(day.replied)}` } }),
      ]);
      const show = () =>
        showTooltip(column, formatDate(day.date), [
          { slot: 's1', value: day.contacted, label: 'contatados' },
          { slot: 's2', value: day.replied, label: 'respostas' },
        ]);
      column.addEventListener('pointerenter', show);
      column.addEventListener('focus', show);
      column.addEventListener('pointerleave', hideTooltip);
      column.addEventListener('blur', hideTooltip);
      return column;
    }),
  );

  const middle = daily[Math.floor(daily.length / 2)];
  ui.$('#daily').replaceChildren(
    el('div', { className: 'y-axis', attrs: { 'aria-hidden': 'true' } }, [
      el('span', { text: number.format(max) }),
      el('span', { text: number.format(max / 2) }),
      el('span', { text: '0' }),
    ]),
    plot,
    el('div', { className: 'x-axis', attrs: { 'aria-hidden': 'true' } }, [
      el('span', { text: formatDate(daily[0].date) }),
      el('span', { text: daily.length > 2 ? formatDate(middle.date) : '' }),
      el('span', { text: formatDate(daily.at(-1).date) }),
    ]),
  );

  ui.$('#daily-table').replaceChildren(
    el('thead', {}, [
      el('tr', {}, [
        el('th', { text: 'Dia' }),
        el('th', { className: 'num', text: 'Contatados' }),
        el('th', { className: 'num', text: 'Respostas' }),
      ]),
    ]),
    el(
      'tbody',
      {},
      daily
        .filter((day) => day.contacted || day.replied)
        .reverse()
        .map((day) =>
          el('tr', {}, [
            el('td', { text: formatDate(day.date) }),
            el('td', { className: 'num', text: number.format(day.contacted) }),
            el('td', { className: 'num', text: number.format(day.replied) }),
          ]),
        ),
    ),
  );
}

/* ---------- Horizontal bars ---------- */

function funnelRows(funnel) {
  return funnel.map((step, index) => {
    const previous = funnel[index - 1];
    const share = previous && previous.value ? ` · ${percent.format(step.value / previous.value)} da etapa anterior` : '';
    return { label: step.label, value: step.value, detail: `${number.format(step.value)}${share}` };
  });
}

function nicheRows(niches) {
  return niches.map((row) => ({
    label: row.label,
    value: row.contacted,
    detail:
      `${number.format(row.contacted)} contatados · ${number.format(row.replied)} responderam · ` +
      `${number.format(row.closed)} fecharam · ${number.format(row.leadsFound)} encontrados`,
  }));
}

function renderBars(list, rows, emptyText) {
  if (!rows.length) {
    list.replaceChildren(el('li', { className: 'muted', text: emptyText }));
    return;
  }
  const max = Math.max(1, ...rows.map((row) => row.value));
  list.replaceChildren(
    ...rows.map((row) =>
      el('li', { className: 'bar-row' }, [
        el('div', { className: 'bar-label' }, [el('strong', { text: row.label }), el('span', { text: row.detail })]),
        el('div', { className: 'track', attrs: { 'aria-hidden': 'true' } }, [
          el('div', {
            className: `fill${row.value ? '' : ' empty'}`,
            attrs: { style: `width:${(row.value / max) * 100}%` },
          }),
        ]),
      ]),
    ),
  );
}

/* ---------- Status now ---------- */

function renderStatusNow(statusNow) {
  const rows = Object.keys(STATUS_SLOTS).map((id) => ({ id, value: statusNow[id] ?? 0 }));
  const total = rows.reduce((sum, row) => sum + row.value, 0);
  const box = ui.$('#status-now');

  if (!total) {
    box.replaceChildren(el('p', { className: 'muted', text: 'Nenhum contato salvo ainda.' }));
    return;
  }

  box.replaceChildren(
    el(
      'div',
      { className: 'segments', attrs: { 'aria-hidden': 'true' } },
      rows
        .filter((row) => row.value)
        .map((row) => el('span', { className: STATUS_SLOTS[row.id], attrs: { style: `flex:${row.value}` } })),
    ),
    el(
      'ul',
      { className: 'status-legend' },
      rows.map((row) =>
        el('li', {}, [
          el('span', { className: `key ${STATUS_SLOTS[row.id]}` }),
          ui.statusLabel[row.id],
          el('strong', { text: `${number.format(row.value)} · ${percent.format(row.value / total)}` }),
        ]),
      ),
    ),
  );
}

/* ---------- Searches and activity ---------- */

function renderSearches(searches) {
  const table = ui.$('#searches');
  if (!searches.length) {
    table.replaceChildren(el('tbody', {}, [el('tr', {}, [el('td', { className: 'muted', text: 'Nenhuma busca no período.' })])]));
    return;
  }

  const head = ['Quando', 'Nicho', 'Especialidade', 'Buscas', 'Leads', 'Quentes', 'Score médio'];
  table.replaceChildren(
    el('thead', {}, [el('tr', {}, head.map((title, i) => el('th', { className: i >= 3 ? 'num' : '', text: title })))]),
    el(
      'tbody',
      {},
      searches.map((search) =>
        el('tr', {}, [
          el('td', { text: formatDateTime(search.at) }),
          el('td', { text: search.nicheLabel }),
          el('td', { text: search.specialty === 'all' ? 'Todas' : search.specialty }),
          el('td', { className: 'num', text: number.format(search.searchesUsed) }),
          el('td', { className: 'num', text: number.format(search.leads) }),
          el('td', { className: 'num', text: number.format(search.hot) }),
          el('td', { className: 'num', text: number.format(search.avgScore) }),
        ]),
      ),
    ),
  );
}

function renderActivity(activity) {
  const list = ui.$('#activity');
  if (!activity.length) {
    list.replaceChildren(el('li', { className: 'muted', text: 'Nenhuma mudança de status no período.' }));
    return;
  }

  list.replaceChildren(
    ...activity.map((event) =>
      el('li', {}, [
        el('strong', { text: event.name || 'Sem nome' }),
        el('span', { className: 'muted', text: event.nicheLabel }),
        el('span', { text: `${ui.statusLabel[event.from] ?? event.from} → ${ui.statusLabel[event.to] ?? event.to}` }),
        el('time', { text: formatDateTime(event.at), attrs: { datetime: event.at } }),
      ]),
    ),
  );
}

/* ---------- Tooltip ---------- */

function showTooltip(anchor, title, rows) {
  const tooltip = document.querySelector('.dashboard .tooltip');
  if (!tooltip) return;
  tooltip.replaceChildren(
    el('p', { text: title }),
    ...rows.map((row) =>
      el('div', {}, [el('i', { className: row.slot }), el('b', { text: number.format(row.value) }), row.label]),
    ),
  );
  tooltip.hidden = false;

  const box = anchor.getBoundingClientRect();
  const width = tooltip.offsetWidth;
  const left = Math.min(window.innerWidth - width - 8, Math.max(8, box.left + box.width / 2 - width / 2));
  tooltip.style.left = `${left}px`;
  tooltip.style.top = `${Math.max(8, box.top - tooltip.offsetHeight - 8)}px`;
}

function hideTooltip() {
  const tooltip = document.querySelector('.dashboard .tooltip');
  if (tooltip) tooltip.hidden = true;
}
