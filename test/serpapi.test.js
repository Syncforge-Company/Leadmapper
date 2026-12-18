import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildSearchUrl, mapPlace, normalizePhone, searchPlaces } from '../src/serpapi.js';

test('builds a google_maps search url with pagination', () => {
  const url = new URL(buildSearchUrl({ apiKey: 'k', query: 'psicólogo', city: 'Manaus AM', coords: '-3.1,-60.0', page: 2 }));

  assert.equal(url.searchParams.get('engine'), 'google_maps');
  assert.equal(url.searchParams.get('q'), 'psicólogo em Manaus AM');
  assert.equal(url.searchParams.get('ll'), '@-3.1,-60.0,13z');
  assert.equal(url.searchParams.get('start'), '40');
});

test('first page has no start parameter', () => {
  const url = new URL(buildSearchUrl({ apiKey: 'k', query: 'x', city: 'c', coords: '0,0' }));
  assert.equal(url.searchParams.has('start'), false);
});

test('only mobile numbers get a WhatsApp link', () => {
  assert.equal(normalizePhone('(92) 99123-4567').whatsapp, '5592991234567');
  assert.equal(normalizePhone('+55 92 99123-4567').whatsapp, '5592991234567');
  assert.equal(normalizePhone('(92) 3233-4455').whatsapp, null);
  assert.deepEqual(normalizePhone(undefined), { phone: '', whatsapp: null });
});

test('maps a SerpAPI place into a lead', () => {
  const lead = mapPlace({
    place_id: 'abc',
    title: 'Contábil Norte',
    type: 'Contador',
    address: 'Av. Djalma Batista, Manaus',
    phone: '(92) 98888-1111',
    website: 'https://contabilnorte.com.br',
    rating: 4.7,
    reviews: 31,
    operating_hours: { monday: '08–18' },
  });

  assert.equal(lead.id, 'abc');
  assert.equal(lead.whatsapp, '5592988881111');
  assert.equal(lead.hasHours, true);
  assert.equal(lead.hasDescription, false);
  assert.match(lead.mapsUrl, /place_id:abc/);
});

test('surfaces SerpAPI errors instead of returning an empty list', async () => {
  const fetchImpl = async () => ({ ok: true, status: 200, json: async () => ({ error: 'Invalid API key.' }) });
  await assert.rejects(
    searchPlaces({ apiKey: 'bad', query: 'x', city: 'c', coords: '0,0', fetchImpl }),
    /SerpAPI: Invalid API key/,
  );
});
