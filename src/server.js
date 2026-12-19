// HTTP server with no dependencies: serves /public and a small JSON API.

import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { NICHES, STATUSES } from '../public/shared/niches.js';
import { buildDashboard } from './dashboard.js';
import { createEventLog } from './events.js';
import { findLeads } from './leads.js';
import { createAi } from './ai/index.js';
import { PREVIEW_CSP, readPreview } from './ai/previews.js';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function sendJson(res, status, body) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
}

async function readJson(req) {
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 50_000) throw new HttpError(413, 'Corpo da requisição muito grande');
  }
  try {
    return JSON.parse(raw || '{}');
  } catch {
    throw new HttpError(400, 'JSON inválido');
  }
}

async function serveStatic(res, publicDir, pathname) {
  const relative = normalize(pathname === '/' ? '/index.html' : pathname).replace(/^([/\\])+/, '');
  const file = join(publicDir, relative);
  if (!file.startsWith(publicDir + sep)) throw new HttpError(404, 'Não encontrado');

  try {
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream' });
    res.end(body);
  } catch {
    throw new HttpError(404, 'Não encontrado');
  }
}

// AI routes: configuration problems are the user's to fix (400), API failures are upstream (502).
function aiRoute(task) {
  return async (req) => {
    const { lead } = await readJson(req);
    try {
      return await task(lead);
    } catch (error) {
      throw new HttpError(/^(Claude API|SerpAPI)/.test(error.message) ? 502 : 400, error.message);
    }
  };
}

async function servePreview(res, dir, fileName) {
  const body = await readPreview(dir, fileName);
  if (!body) throw new HttpError(404, 'Prévia não encontrada');
  res.writeHead(200, { 'content-type': MIME['.html'], 'content-security-policy': PREVIEW_CSP });
  res.end(body);
}

export function createApp({ config, contacts, events = createEventLog(null), fetchImpl = fetch }) {
  const ai = createAi({ config, events, fetchImpl });

  const routes = {
    'GET /api/config': async () => ({
      configured: Boolean(config.apiKey),
      aiConfigured: Boolean(config.anthropicKey),
      senderName: config.senderName,
      niches: NICHES,
      statuses: STATUSES,
    }),

    'GET /api/leads': async (req, url) => {
      if (!config.apiKey) throw new HttpError(400, 'Defina SERP_API_KEY no arquivo .env');

      const pages = Math.min(3, Math.max(1, Number(url.searchParams.get('pages')) || 1));
      const search = {
        nicheId: url.searchParams.get('niche') ?? '',
        specialty: url.searchParams.get('specialty') ?? 'all',
        pages,
      };

      try {
        const result = await findLeads(search, { ...config, fetchImpl });
        const contacted = await contacts.all();
        result.leads = result.leads.map((lead) => ({ ...lead, contact: contacted[lead.id] ?? null }));

        const scores = result.leads.map((lead) => lead.score);
        await events.append({
          type: 'search',
          niche: search.nicheId,
          specialty: search.specialty,
          pages,
          searchesUsed: result.searchesUsed,
          leads: scores.length,
          hot: scores.filter((score) => score >= 70).length,
          avgScore: scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0,
        });
        return result;
      } catch (error) {
        throw new HttpError(error.message.startsWith('SerpAPI') ? 502 : 400, error.message);
      }
    },

    'GET /api/contacts': async () => contacts.all(),

    'GET /api/dashboard': async (req, url) => {
      const days = Number(url.searchParams.get('days'));
      return buildDashboard({
        events: await events.all(),
        contacts: await contacts.all(),
        days: [7, 30, 90].includes(days) ? days : null,
        niches: NICHES,
      });
    },

    'POST /api/ai/message': aiRoute(ai.message),
    'POST /api/ai/preview': aiRoute(ai.preview),
    'POST /api/ai/site-prompt': aiRoute(ai.sitePrompt),

    'PUT /api/contacts': async (req) => {
      const { id, status, name, phone, niche } = await readJson(req);
      const before = (await contacts.all())[id]?.status ?? 'novo';
      let contact;
      try {
        contact = await contacts.setStatus(id, { status, name, phone, niche });
      } catch (error) {
        throw new HttpError(400, error.message);
      }
      if (before !== status) await events.append({ type: 'status', id, name, niche, from: before, to: status });
      return { contact };
    },
  };

  return createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    const route = routes[`${req.method} ${url.pathname}`];

    try {
      if (route) return sendJson(res, 200, await route(req, url));
      if (url.pathname.startsWith('/api/')) throw new HttpError(404, 'Rota não encontrada');
      if (req.method !== 'GET') throw new HttpError(405, 'Método não permitido');
      if (url.pathname.startsWith('/previews/')) {
        return await servePreview(res, config.previewsDir, url.pathname.slice('/previews/'.length));
      }
      await serveStatic(res, config.publicDir, url.pathname);
    } catch (error) {
      const status = error.status ?? 500;
      if (status === 500) console.error(error);
      sendJson(res, status, { error: status === 500 ? 'Erro interno' : error.message });
    }
  });
}
