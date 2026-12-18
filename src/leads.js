// Finds leads for a niche: search every query/page, drop duplicates, check sites, score and sort.

import { findNiche } from '../public/shared/niches.js';
import { searchPlaces } from './serpapi.js';
import { checkSite } from './site-check.js';
import { scoreLead } from './score.js';

const SITE_CHECK_CONCURRENCY = 5;

async function mapWithLimit(items, limit, fn) {
  const results = new Array(items.length);
  let next = 0;

  async function worker() {
    while (next < items.length) {
      const index = next++;
      results[index] = await fn(items[index]);
    }
  }

  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}

export function planQueries(niche, specialty, pages) {
  const queries = specialty === 'all' ? niche.specialties : [specialty];
  return queries.flatMap((query) => Array.from({ length: pages }, (_, page) => ({ query, page })));
}

export async function findLeads({ nicheId, specialty, pages }, { apiKey, city, coords, fetchImpl = fetch }) {
  const niche = findNiche(nicheId);
  if (!niche) throw new Error(`Nicho desconhecido: ${nicheId}`);
  if (specialty !== 'all' && !niche.specialties.includes(specialty)) {
    throw new Error(`Especialidade desconhecida: ${specialty}`);
  }

  const plan = planQueries(niche, specialty, pages);
  const unique = new Map();

  for (const { query, page } of plan) {
    const places = await searchPlaces({ apiKey, city, coords, query, page, fetchImpl });
    for (const place of places) {
      if (!unique.has(place.id)) unique.set(place.id, { ...place, niche: niche.id, specialty: query });
    }
  }

  const leads = await mapWithLimit([...unique.values()], SITE_CHECK_CONCURRENCY, async (lead) => {
    const site = await checkSite(lead.website, { fetchImpl });
    return { ...lead, site, ...scoreLead({ ...lead, site }) };
  });

  return {
    searchesUsed: plan.length,
    leads: leads.sort((a, b) => b.score - a.score),
  };
}
