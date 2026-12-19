import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkSite, inspectHtml, isSocialOnly, normalizeUrl, visibleText } from '../src/site-check.js';

const fakeFetch = (html, { ok = true, url } = {}) => async (requested) => ({
  ok,
  url: url ?? requested,
  text: async () => html,
});

test('adds https to bare domains and rejects garbage', () => {
  assert.equal(normalizeUrl('exemplo.com.br'), 'https://exemplo.com.br/');
  assert.equal(normalizeUrl('http://exemplo.com.br'), 'http://exemplo.com.br/');
  assert.equal(normalizeUrl(''), null);
  assert.equal(normalizeUrl('não é url'), null);
});

test('treats social networks and link-in-bio pages as "no real site"', () => {
  assert.ok(isSocialOnly('https://www.instagram.com/escritorio'));
  assert.ok(isSocialOnly('https://linktr.ee/contabil'));
  assert.ok(isSocialOnly('https://m.facebook.com/page'));
  assert.ok(!isSocialOnly('https://escritorio.adv.br'));
});

test('reads title, viewport and description from html', () => {
  const html = `<title> Escritório </title><meta name="viewport" content="width=device-width">
    <meta name="description" content="Advocacia em Manaus">`;
  assert.deepEqual(inspectHtml(html), { title: 'Escritório', hasViewport: true, hasDescription: true, excerpt: 'Escritório' });
  assert.deepEqual(inspectHtml('<meta name="description" content="">'), { title: '', hasViewport: false, hasDescription: false, excerpt: '' });
});

test('extracts the visible text of a page without scripts or styles', () => {
  const html = '<style>p{}</style><h1>Contábil&nbsp;Norte</h1><script>alert(1)</script><p>MEI &amp; empresas</p>';
  assert.equal(visibleText(html), 'Contábil Norte MEI & empresas');
});

test('checkSite classifies missing, social, broken and working sites', async () => {
  assert.deepEqual(await checkSite(''), { status: 'none' });
  assert.equal((await checkSite('instagram.com/x')).status, 'social');
  assert.equal((await checkSite('site.com', { fetchImpl: fakeFetch('', { ok: false }) })).status, 'unreachable');

  const failing = async () => { throw new Error('timeout'); };
  assert.equal((await checkSite('site.com', { fetchImpl: failing })).status, 'unreachable');

  const ok = await checkSite('http://site.com', { fetchImpl: fakeFetch('<title>Oi</title>') });
  assert.equal(ok.status, 'ok');
  assert.equal(ok.https, false);
  assert.equal(ok.hasViewport, false);
});

test('a redirect to https counts as secure', async () => {
  const result = await checkSite('http://site.com', { fetchImpl: fakeFetch('', { url: 'https://site.com/' }) });
  assert.equal(result.https, true);
});
