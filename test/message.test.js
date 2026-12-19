import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildMessage, whatsappLink } from '../public/shared/message.js';
import { NICHES, findNiche } from '../public/shared/niches.js';
import { toCsv } from '../public/shared/csv.js';

const lead = { name: 'Clínica Ser', whatsapp: '5592991234567', reasons: [{ key: 'social' }] };

test('opens with the main problem found and closes with a question', () => {
  const text = buildMessage(lead, findNiche('psicologos'), 'Davi');

  assert.match(text, /^Oi, tudo bem\? Aqui é o Davi, da SyncForge/);
  assert.match(text, /leva para uma rede social/);
  assert.match(text, /normas do CFP/);
  assert.match(text, /Posso te mostrar como ficaria para Clínica Ser\?$/);
});

test('falls back to a neutral opening when nothing is wrong', () => {
  const text = buildMessage({ ...lead, reasons: [] }, findNiche('ti'), 'Ana');
  assert.match(text, /Dei uma olhada em como Clínica Ser aparece no Google/);
});

test('no niche pitch promises results or talks about "captar" clients', () => {
  for (const niche of NICHES) {
    assert.doesNotMatch(niche.pitch, /captar|garant|primeiro lugar|topo/i, niche.id);
  }
});

test('whatsapp link carries the message and needs a mobile number', () => {
  assert.equal(whatsappLink(lead, 'oi tudo'), 'https://wa.me/5592991234567?text=oi%20tudo');
  assert.equal(whatsappLink({ ...lead, whatsapp: null }, 'oi'), null);
});

test('csv escapes separators and quotes', () => {
  const csv = toCsv([{
    name: 'Silva; Souza "Advogados"', specialty: 'x', score: 80, reasons: [{ text: 'a' }, { text: 'b' }],
    phone: '', whatsapp: null, website: '', address: '', rating: 0, reviews: 0, contact: null, mapsUrl: '',
  }]);
  const row = csv.split('\n')[1];
  assert.ok(row.startsWith('"Silva; Souza ""Advogados"""'));
  assert.match(row, /a \| b/);
});

test('every niche is complete and has a unique id', () => {
  const ids = new Set();
  for (const niche of NICHES) {
    assert.ok(!ids.has(niche.id), `duplicated ${niche.id}`);
    ids.add(niche.id);
    assert.ok(niche.group && niche.label && niche.pitch && niche.rules, niche.id);
    assert.ok(niche.specialties.length >= 2, niche.id);
  }
  assert.ok(NICHES.length >= 20);
});
