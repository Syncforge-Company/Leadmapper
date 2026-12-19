import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from '../src/server.js';
import { createContactStore } from '../src/contacts.js';
import { NICHES } from '../public/shared/niches.js';
import { createEventLog } from '../src/events.js';

const dir = await mkdtemp(join(tmpdir(), 'leadmapper-'));
const config = {
  apiKey: '',
  senderName: 'Davi',
  previewsDir: join(dir, 'previews'),
  publicDir: fileURLToPath(new URL('../public', import.meta.url)),
};
const events = createEventLog(null);
const app = createApp({ config, events, contacts: createContactStore(join(dir, 'contacts.json')) });
await new Promise((resolve) => app.listen(0, '127.0.0.1', resolve));
const base = `http://127.0.0.1:${app.address().port}`;

after(async () => {
  app.close();
  await rm(dir, { recursive: true, force: true });
});

test('serves the shell and every module as html, css and js', async () => {
  const page = await fetch(`${base}/`);
  assert.equal(page.status, 200);
  assert.match(await page.text(), /LeadMapper/);

  for (const name of ['prospeccao', 'contatos']) {
    for (const [ext, type] of [['html', /html/], ['css', /css/], ['js', /javascript/]]) {
      const file = await fetch(`${base}/modules/${name}/${name}.${ext}`);
      assert.equal(file.status, 200, `${name}.${ext}`);
      assert.match(file.headers.get('content-type'), type);
    }
  }
});

test('does not serve files outside public/', async () => {
  const response = await fetch(`${base}/..%2Fpackage.json`);
  assert.equal(response.status, 404);
});

test('config reports a missing key and searches explain why they fail', async () => {
  const configResponse = await (await fetch(`${base}/api/config`)).json();
  assert.equal(configResponse.configured, false);
  assert.equal(configResponse.niches.length, NICHES.length);

  const search = await fetch(`${base}/api/leads?niche=ti`);
  assert.equal(search.status, 400);
  assert.match((await search.json()).error, /SERP_API_KEY/);
});

test('AI routes explain a missing key and previews are served locked down', async () => {
  const response = await fetch(`${base}/api/ai/message`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ lead: { id: 'a', niche: 'ti', name: 'X' } }),
  });
  assert.equal(response.status, 400);
  assert.match((await response.json()).error, /ANTHROPIC_API_KEY/);

  await mkdir(config.previewsDir, { recursive: true });
  await writeFile(join(config.previewsDir, 'teste-1234abcd.html'), '<!DOCTYPE html><html></html>');
  const preview = await fetch(`${base}/previews/teste-1234abcd.html`);
  assert.equal(preview.status, 200);
  assert.match(preview.headers.get('content-security-policy'), /sandbox/);
  assert.equal((await fetch(`${base}/previews/..%2F..%2Fpackage.json`)).status, 404);
});

test('saves, lists and clears a contact status', async () => {
  const put = (body) => fetch(`${base}/api/contacts`, {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });

  assert.equal((await put({ id: 'a', status: 'enviado', name: 'X', niche: 'ti' })).status, 200);
  const saved = (await (await fetch(`${base}/api/contacts`)).json()).a;
  assert.equal(saved.status, 'enviado');
  assert.equal(saved.niche, 'ti');

  assert.equal((await put({ id: 'a', status: 'inventado' })).status, 400);

  await put({ id: 'a', status: 'novo' });
  assert.deepEqual(await (await fetch(`${base}/api/contacts`)).json(), {});

  const history = await events.all();
  assert.deepEqual(history.map((event) => `${event.from}>${event.to}`), ['novo>enviado', 'enviado>novo']);
});

test('dashboard answers with kpis, series and lists', async () => {
  const response = await fetch(`${base}/api/dashboard?days=7`);
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.period.days, 7);
  assert.equal(body.daily.length, 7);
  assert.ok(Array.isArray(body.funnel) && Array.isArray(body.searches) && Array.isArray(body.activity));
  assert.equal((await (await fetch(`${base}/api/dashboard?days=5`)).json()).period.days, null);
});
