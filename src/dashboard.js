// Turns the event history and the saved contacts into the numbers of the Dashboard page.
// Pure function: everything it needs comes in as arguments, so it is easy to test.
//
// Conversion is measured by cohort: of the leads first contacted in the period, how many
// replied and how many closed (at any time up to now).

const DAY = 24 * 60 * 60 * 1000;
const MAX_DAYS_IN_CHART = 180;

function startOfDay(date) {
  const day = new Date(date);
  day.setHours(0, 0, 0, 0);
  return day;
}

function dayKey(date) {
  const day = new Date(date);
  return `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`;
}

// Contacts saved before the history existed get one synthetic event, so they still count.
function withBackfill(events, contacts) {
  const tracked = new Set(events.filter((event) => event.type === 'status').map((event) => event.id));
  const backfill = Object.entries(contacts)
    .filter(([id, contact]) => !tracked.has(id) && contact.updatedAt)
    .map(([id, contact]) => ({
      type: 'status',
      at: contact.updatedAt,
      id,
      name: contact.name,
      niche: contact.niche,
      from: 'novo',
      to: contact.status,
    }));
  return [...events, ...backfill].sort((a, b) => a.at.localeCompare(b.at));
}

function firstContacts(events) {
  const first = new Map();
  for (const event of events) {
    if (event.type === 'status' && event.from === 'novo' && event.to !== 'novo' && !first.has(event.id)) {
      first.set(event.id, event);
    }
  }
  return first;
}

function reachedStatus(events, status) {
  return new Set(events.filter((event) => event.type === 'status' && event.to === status).map((event) => event.id));
}

function summarize(events, firsts, replied, closed, from, to) {
  const inRange = (event) => new Date(event.at) >= from && new Date(event.at) < to;
  const periodEvents = events.filter(inRange);
  const cohort = [...firsts.values()].filter(inRange);
  const searches = periodEvents.filter((event) => event.type === 'search');

  const contacted = cohort.length;
  const repliedCount = cohort.filter((event) => replied.has(event.id) || closed.has(event.id)).length;
  const closedCount = cohort.filter((event) => closed.has(event.id)).length;

  return {
    leadsFound: searches.reduce((sum, event) => sum + (event.leads ?? 0), 0),
    contacted,
    replied: repliedCount,
    closed: closedCount,
    replyRate: contacted ? repliedCount / contacted : null,
    closeRate: contacted ? closedCount / contacted : null,
    serpSearches:
      searches.reduce((sum, event) => sum + (event.searchesUsed ?? 0), 0) +
      periodEvents.filter((event) => event.type === 'reviews').length,
    aiCalls: periodEvents.filter((event) => event.type === 'ai').length,
  };
}

export function buildDashboard({ events, contacts, days, now = new Date(), niches = [] }) {
  const history = withBackfill(events, contacts);
  const firsts = firstContacts(history);
  const replied = reachedStatus(history, 'respondeu');
  const closed = reachedStatus(history, 'fechou');
  const nicheLabel = (id) => niches.find((niche) => niche.id === id)?.label ?? 'Sem nicho';

  const end = new Date(now.getTime() + 1);
  const earliest = history.length ? startOfDay(history[0].at) : startOfDay(now);
  const start = days ? startOfDay(new Date(now.getTime() - (days - 1) * DAY)) : earliest;
  const previousStart = days ? new Date(start.getTime() - days * DAY) : null;

  const current = summarize(history, firsts, replied, closed, start, end);
  const previous = previousStart ? summarize(history, firsts, replied, closed, previousStart, start) : null;

  // Daily activity: first contacts and replies per day.
  const chartStart = new Date(Math.max(start.getTime(), startOfDay(now).getTime() - (MAX_DAYS_IN_CHART - 1) * DAY));
  const daily = [];
  for (let day = startOfDay(chartStart); day <= now; day = new Date(day.getTime() + DAY)) {
    daily.push({ date: dayKey(day), contacted: 0, replied: 0 });
  }
  const byDay = new Map(daily.map((row) => [row.date, row]));
  for (const event of firsts.values()) {
    const row = byDay.get(dayKey(event.at));
    if (row) row.contacted++;
  }
  for (const event of history) {
    const row = event.type === 'status' && event.to === 'respondeu' && byDay.get(dayKey(event.at));
    if (row) row.replied++;
  }

  // Per niche, for the cohort of the period.
  const perNiche = new Map();
  const nicheRow = (id) => {
    if (!perNiche.has(id)) perNiche.set(id, { niche: id, label: nicheLabel(id), leadsFound: 0, contacted: 0, replied: 0, closed: 0 });
    return perNiche.get(id);
  };
  for (const event of history) {
    const at = new Date(event.at);
    if (at < start || at >= end) continue;
    if (event.type === 'search') nicheRow(event.niche).leadsFound += event.leads ?? 0;
  }
  for (const event of firsts.values()) {
    const at = new Date(event.at);
    if (at < start || at >= end) continue;
    const row = nicheRow(event.niche);
    row.contacted++;
    if (replied.has(event.id) || closed.has(event.id)) row.replied++;
    if (closed.has(event.id)) row.closed++;
  }

  const inPeriod = (event) => new Date(event.at) >= start && new Date(event.at) < end;
  const statusNow = {};
  for (const contact of Object.values(contacts)) statusNow[contact.status] = (statusNow[contact.status] ?? 0) + 1;

  return {
    period: { days: days ?? null, start: start.toISOString(), end: now.toISOString() },
    kpis: current,
    previous,
    daily,
    funnel: [
      { key: 'leadsFound', label: 'Leads encontrados', value: current.leadsFound },
      { key: 'contacted', label: 'Contatados', value: current.contacted },
      { key: 'replied', label: 'Responderam', value: current.replied },
      { key: 'closed', label: 'Fecharam', value: current.closed },
    ],
    niches: [...perNiche.values()].sort((a, b) => b.contacted - a.contacted || b.leadsFound - a.leadsFound),
    statusNow,
    searches: history
      .filter((event) => event.type === 'search' && inPeriod(event))
      .reverse()
      .slice(0, 20)
      .map((event) => ({ ...event, nicheLabel: nicheLabel(event.niche) })),
    activity: history
      .filter((event) => event.type === 'status' && inPeriod(event))
      .reverse()
      .slice(0, 15)
      .map((event) => ({ ...event, nicheLabel: nicheLabel(event.niche) })),
  };
}
