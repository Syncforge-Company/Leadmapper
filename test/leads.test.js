import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findLeads, planQueries } from '../src/leads.js';
import { findNiche } from '../public/shared/niches.js';

const options = { apiKey: 'k', city: 'Manaus AM', coords: '0,0' };

// Answers SerpAPI calls with the same two places and every website with a plain page.
function fakeFetch(calls) {
  return async (url) => {
    if (String(url).startsWith('https://serpapi.com')) {
      calls.push(new URL(url).searchParams.get('q'));
      return {
        ok: true,
        json: async () => ({
          local_results: [
            { place_id: 'a', title: 'Sem Site', phone: '(92) 99999-0000', rating: 4.9, reviews: 40 },
            { place_id: 'b', title: 'Com Site', website: 'https://comsite.com.br', hours: 'x', description: 'y' },
          ],
        }),
      };
    }
    return { ok: true, url, text: async () => '<meta name="viewport"><meta name="description" content="ok">' };
  };
}

test('plans one search per specialty and page', () => {
  const niche = findNiche('contadores');
  assert.equal(planQueries(niche, 'all', 2).length, niche.specialties.length * 2);
  assert.deepEqual(planQueries(niche, 'contador para MEI', 1), [{ query: 'contador para MEI', page: 0 }]);
});

test('merges duplicates across searches and sorts by score', async () => {
  const calls = [];
  const result = await findLeads(
    { nicheId: 'psicologos', specialty: 'all', pages: 1 },
    { ...options, fetchImpl: fakeFetch(calls) },
  );

  assert.equal(calls.length, findNiche('psicologos').specialties.length);
  assert.equal(result.searchesUsed, calls.length);
  assert.deepEqual(result.leads.map((lead) => lead.id), ['a', 'b']);
  assert.equal(result.leads[0].reasons[0].key, 'none');
  assert.equal(result.leads[1].score, 0);
});

test('rejects unknown niches and specialties', async () => {
  await assert.rejects(findLeads({ nicheId: 'x', specialty: 'all', pages: 1 }, options), /Nicho desconhecido/);
  await assert.rejects(findLeads({ nicheId: 'ti', specialty: 'padaria', pages: 1 }, options), /Especialidade desconhecida/);
});
