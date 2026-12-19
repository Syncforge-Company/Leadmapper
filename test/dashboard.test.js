import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, appendFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildDashboard } from '../src/dashboard.js';
import { createEventLog } from '../src/events.js';
import { NICHES } from '../public/shared/niches.js';

const dir = await mkdtemp(join(tmpdir(), 'leadmapper-events-'));
after(() => rm(dir, { recursive: true, force: true }));

const now = new Date('2026-12-19T15:00:00');
const daysAgo = (days) => new Date(now.getTime() - days * 86_400_000).toISOString();

const events = [
  { type: 'search', at: daysAgo(3), niche: 'contadores', specialty: 'all', pages: 1, searchesUsed: 3, leads: 10, hot: 4, avgScore: 61 },
  { type: 'status', at: daysAgo(2), id: 'a', name: 'A', niche: 'contadores', from: 'novo', to: 'enviado' },
  { type: 'status', at: daysAgo(1), id: 'a', name: 'A', niche: 'contadores', from: 'enviado', to: 'respondeu' },
  { type: 'status', at: daysAgo(2), id: 'b', name: 'B', niche: 'dentistas', from: 'novo', to: 'enviado' },
  { type: 'status', at: daysAgo(0), id: 'b', name: 'B', niche: 'dentistas', from: 'enviado', to: 'fechou' },
  { type: 'status', at: daysAgo(40), id: 'c', name: 'C', niche: 'ti', from: 'novo', to: 'enviado' },
  { type: 'reviews', at: daysAgo(1), niche: 'contadores' },
  { type: 'ai', at: daysAgo(1), task: 'message', niche: 'contadores' },
];

// "d" was contacted before the history existed: it only lives in contacts.json.
const contacts = {
  a: { status: 'respondeu', niche: 'contadores', updatedAt: daysAgo(1) },
  b: { status: 'fechou', niche: 'dentistas', updatedAt: daysAgo(0) },
  c: { status: 'enviado', niche: 'ti', updatedAt: daysAgo(40) },
  d: { status: 'enviado', niche: 'ti', name: 'D', updatedAt: daysAgo(1) },
};

test('kpis follow the cohort contacted in the period', () => {
  const dashboard = buildDashboard({ events, contacts, days: 30, now, niches: NICHES });

  assert.deepEqual(dashboard.kpis, {
    leadsFound: 10,
    contacted: 3,
    replied: 2,
    closed: 1,
    replyRate: 2 / 3,
    closeRate: 1 / 3,
    serpSearches: 4,
    aiCalls: 1,
  });
  assert.equal(dashboard.previous.contacted, 1);
  assert.deepEqual(dashboard.funnel.map((step) => step.value), [10, 3, 2, 1]);
});

test('daily series covers every day of the period', () => {
  const { daily } = buildDashboard({ events, contacts, days: 7, now, niches: NICHES });

  assert.equal(daily.length, 7);
  assert.equal(daily.at(-1).date, '2026-12-19');
  assert.equal(daily.reduce((sum, day) => sum + day.contacted, 0), 3);
  assert.equal(daily.reduce((sum, day) => sum + day.replied, 0), 1);
});

test('groups by niche, lists searches and recent activity newest first', () => {
  const dashboard = buildDashboard({ events, contacts, days: 30, now, niches: NICHES });

  const contadores = dashboard.niches.find((row) => row.niche === 'contadores');
  assert.deepEqual(
    { ...contadores },
    { niche: 'contadores', label: 'Contadores', leadsFound: 10, contacted: 1, replied: 1, closed: 0 },
  );
  assert.equal(dashboard.searches.length, 1);
  assert.equal(dashboard.searches[0].nicheLabel, 'Contadores');
  assert.equal(dashboard.activity[0].to, 'fechou');
  assert.deepEqual(dashboard.statusNow, { respondeu: 1, fechou: 1, enviado: 2 });
});

test('"all" has no previous period and starts at the first event', () => {
  const dashboard = buildDashboard({ events, contacts, days: null, now, niches: NICHES });
  assert.equal(dashboard.previous, null);
  assert.equal(dashboard.kpis.contacted, 4);
  assert.equal(dashboard.daily.length, 41);
});

test('an empty history gives zeros, not errors', () => {
  const dashboard = buildDashboard({ events: [], contacts: {}, days: 30, now });
  assert.equal(dashboard.kpis.contacted, 0);
  assert.equal(dashboard.kpis.replyRate, null);
  assert.equal(dashboard.daily.length, 30);
});

test('the event log appends lines and survives a broken one', async () => {
  const file = join(dir, 'events.jsonl');
  const log = createEventLog(file, { now: () => now });
  await log.append({ type: 'ai', task: 'message' });
  await appendFile(file, '{"type":"sear');

  const lines = (await readFile(file, 'utf8')).split('\n');
  assert.equal(JSON.parse(lines[0]).at, now.toISOString());

  const reloaded = createEventLog(file);
  assert.equal((await reloaded.all()).length, 1);
});
