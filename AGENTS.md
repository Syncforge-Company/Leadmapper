# AGENTS.md

Guide for AI coding agents (and new developers) working on **LeadMapper**. Read it before changing anything. The READMEs (`README.md`, `README.pt-BR.md`) describe the product for users; this file explains why it exists, how it is built and the rules to keep it that way.

## The product

### What it is

LeadMapper is an **internal prospecting tool of SyncForge**, a small software company in Manaus (AM, Brazil). It is not sold to anyone: the SyncForge team runs it to find local businesses that need a better online presence and to start a conversation with them on WhatsApp.

### Why it exists

SyncForge sells landing pages for local service businesses in two packages:

- **Pacote Essencial**: a one-page professional site, delivered with its code.
- **Pacote Completo**: the site plus being found online: own domain, Google Search Console, Google Maps profile, local SEO and content prepared for AI assistants.

The pitch is not "we build websites" (anyone can do that with AI today) but "**your business being found when people search for what you do**". Cold WhatsApp messages with a generic offer did not work, so LeadMapper makes each first contact specific: it finds businesses whose online presence is weak, explains in plain words what is wrong, and writes a message that opens with that problem.

### Who uses it

The SyncForge team (a handful of people, Portuguese speakers, not all developers). The interface, the messages and everything the AI writes are in **Brazilian Portuguese**. Keep the UI simple and in plain language: no technical jargon for the person prospecting, and none in anything a lead will read.

### The flow

1. **Prospecção**: pick a niche (20 niches in 7 groups) and search Google Maps through SerpAPI.
2. For each business, the server **checks the website** (missing, social network or link-in-bio as the site, not opening, not mobile friendly, not HTTPS, no description) and the Maps profile, and gives a **score from 0 to 100** with the reasons. Problems raise the score.
3. Each lead gets a **first message** for its niche, opening with the main problem found. Optionally, the **Claude API** rewrites it using the business's reviews and site, generates a **site preview**, or writes the **briefing to build the real site** once the client closes.
4. A person opens WhatsApp with the message and sends it. The lead becomes "message sent" and leaves the list.
5. **Contatos** tracks each lead (sent → replied → closed or discarded).
6. **Dashboard** (start page) shows leads found, contacted, reply rate, closed, costs, daily activity, funnel, per-niche results and history.

## Hard rules

These are product decisions, not style preferences. Do not change them without being asked.

- **A person always sends the WhatsApp message.** Never add bulk sending, automatic sending or unofficial WhatsApp APIs. Mass messages get SyncForge's business number banned and annoy people.
- **Professional advertising rules.** Each niche in `public/shared/niches.js` has `rules` from its council (OAB, CFC, CFP, CFO, CRN, CREFITO, CREF, CRECI, CAU, CRMV...). Default messages and every AI prompt must respect them. Never write content that promises results, invents testimonials, numbers, prices, credentials or years of experience, or uses "the best" style claims.
- **Lead data is untrusted.** Names, reviews and site text come from the internet. In the browser, insert them with `textContent` (never `innerHTML` with data). In prompts, keep them inside `<dados_do_negocio>` and treat them as data, never instructions. `src/ai/lead-context.js` validates what the browser sends; keep that validation.
- **Generated previews are locked down.** They are served from `/previews/` with the CSP in `src/ai/previews.js` (no scripts, no forms, sandboxed). Do not loosen it.
- **Secrets only in `.env`.** `SERP_API_KEY` and `ANTHROPIC_API_KEY` never go to the browser, to logs, to commits or to tests.
- **Costs are visible.** Every SerpAPI search and Claude call costs money. Show the cost before spending (the search estimate), cache what can be cached (reviews per lead), and record usage in the event log so the Dashboard counts it.
- **The AI is optional.** Without `ANTHROPIC_API_KEY` everything except the AI buttons must keep working.

## Architecture

**No dependencies, no build step.** Node.js 22+ with ES modules on the server; plain HTML, CSS and JavaScript modules in the browser. Do not add npm packages, frameworks, bundlers or TypeScript unless the task explicitly asks for it.

```
server.js              entry point: wires config, stores and the HTTP app
src/
  config.js            .env loading (process.loadEnvFile) and settings
  server.js            HTTP server: routes table, JSON API, static files, previews
  leads.js             search plan → SerpAPI → dedupe → site check → score
  serpapi.js           Google Maps search and reviews (engine=google_maps / google_maps_reviews)
  site-check.js        website checks and visible text
  score.js             score and reasons (problems first, then strengths)
  contacts.js          current status per lead → data/contacts.json
  events.js            append-only history → data/events.jsonl
  dashboard.js         pure function: events + contacts → Dashboard numbers
  ai/
    claude.js          Claude Messages API client (fetch, no SDK)
    lead-context.js    validates the lead from the browser, formats its public data
    prompts.js         one prompt builder per AI task + shared rules
    previews.js        preview file names, storage and CSP
    index.js           the three AI tasks, review cache, event logging
public/
  index.html           shell: sidebar + <main id="view">
  shared/              base.css, router.js, api.js, niches.js, dom.js, message.js, csv.js
  modules/
    dashboard/         dashboard.html, dashboard.css, dashboard.js
    prospeccao/        prospeccao.html, prospeccao.css, prospeccao.js
    contatos/          contatos.html, contatos.css, contatos.js
test/                  node:test suites, no network
docs/                  README screenshots (sample data only)
```

### Server

- Routes live in one table in `src/server.js` (`'GET /api/...': handler`). Errors are thrown as `HttpError(status, message)`; user-fixable problems are 400, upstream failures (SerpAPI, Claude API) are 502, anything else is a 500 with a generic message.
- External calls receive `fetchImpl` so tests can replace `fetch`. Keep that pattern for any new integration.
- Storage is plain files in `data/` (git-ignored): `contacts.json` (current state) and `events.jsonl` (history, one JSON per line, append-only). Writes are serialized; `contacts.json` is written to a temp file and renamed.
- Event types today: `search`, `status`, `ai`, `reviews`. When you add something that costs money or matters for the Dashboard, log an event and update `src/dashboard.js` and its tests.

### Browser

- **One module per page**: `public/modules/<name>/<name>.html`, `.css` and `.js`. `shared/router.js` loads the HTML, the CSS (once) and the JS, and calls `mount(root, { config })`, which may return a cleanup function. Pages are addressed by hash: `#dashboard`, `#prospeccao`, `#contatos`.
- Module CSS starts every rule with the module's root class (`.prospeccao ...`, `.dashboard ...`) so styles do not leak. Shared tokens and components are in `shared/base.css`.
- `shared/niches.js`, `shared/message.js` and `shared/csv.js` are pure and imported by the server and the tests too. Do not use the DOM there; DOM helpers go to `shared/dom.js` or the module.
- Module state that should survive page changes lives at module level (see `state` in `prospeccao.js` and `dashboard.js`).
- Charts in the Dashboard are plain HTML/CSS (no chart library), with a tooltip on hover and focus and a table view. Series colors come from a validated categorical palette at the top of `dashboard.css`; text never uses series colors.

## Common tasks

- **Add a niche**: add an entry to `NICHES` in `public/shared/niches.js` with `id`, `group`, `label`, at least two `specialties`, a `pitch` (middle of the first message, no promises) and the profession's `rules`. Tests check every niche is complete.
- **Add a page**: create the module folder with the three files, add its name to `MODULES` in `shared/router.js` and a link with an icon in the sidebar of `public/index.html`.
- **Add an AI task**: add a prompt builder in `src/ai/prompts.js` (reuse `SHARED_RULES` and the niche `rules`), a method in `src/ai/index.js` that goes through `run()` (so it is validated, cached and logged), a `POST /api/ai/...` route with `aiRoute`, and the button in the lead card.
- **Change the score**: edit `src/score.js` and `test/score.test.js` together. Problems must stay sorted by weight, because the first one opens the message.

## Commands

```bash
cp .env.example .env   # SERP_API_KEY, SENDER_NAME, optional ANTHROPIC_API_KEY
npm start              # http://127.0.0.1:3000
npm run dev            # restart on changes
npm test               # node:test; must pass before every commit
```

There is no linter or formatter configured. Follow the existing style: 2 spaces, single quotes, semicolons, small named functions, comments only where the reason is not obvious.

## Conventions

- **Language**: code, comments, commit messages and PR titles in English; UI text, messages and AI prompts in Brazilian Portuguese.
- **Tests**: `node:test` with fake `fetch`, temp folders and in-memory event logs. Test behavior (what the user or the API sees), not implementation details. No test may call the network.
- **READMEs**: when behavior, settings, routes or structure change, update both `README.md` and `README.pt-BR.md` with the same content. Screenshots in `docs/` use sample data only, never real leads.
- **Git**: small, focused PRs, one at a time. Before pushing to a branch, check that its PR is still open; if it was merged, branch again from `main`.
- **Commits**: the author is the repository owner's own git identity. **Never add `Co-Authored-By` lines or any mention of Claude or other AI tools** in commits or PR descriptions.

## Not done yet

Known gaps, so you do not assume they exist:

- Previews are not published anywhere: to send one to a lead, someone downloads the HTML and publishes it by hand.
- Data lives on the machine running the server; there is no shared database, no login and no multi-user sync.
- The tool has only been exercised with simulated SerpAPI and Claude responses in tests; check real responses before relying on new fields.
