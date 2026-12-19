# 🗺️ LeadMapper

> 🇧🇷 [Leia em português](README.pt-BR.md)

Local lead prospecting tool for **SyncForge**. It searches Google Maps for businesses in Manaus across 20 niches, checks how each one shows up online, ranks them by opportunity, writes the first WhatsApp message (with or without AI) and tracks every contact up to the closed deal, with a dashboard of the results.

![Node.js](https://img.shields.io/badge/Node.js-22+-339933?logo=nodedotjs&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-ES_modules-F7DF1E?logo=javascript&logoColor=black)
![HTML5](https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?logo=css3&logoColor=white)
![SerpAPI](https://img.shields.io/badge/SerpAPI-google__maps-2563FF)
![Claude API](https://img.shields.io/badge/Claude_API-optional-D97757)

![Dashboard with sample data](docs/dashboard.jpg)
<sub>Screenshots with sample data.</sub>

## 🔁 How it is used

1. **Prospecção**: pick a niche and search. The list comes sorted from the hottest lead to the coldest, with the reasons.
2. **Reach out**: review the ready message (or rewrite it with AI) and open WhatsApp. The lead is marked as "message sent" and leaves the list.
3. **Contatos**: move each contact forward as the conversation goes (replied, closed, discarded).
4. **Dashboard**: follow how many leads were contacted, how many replied and closed, per period and per niche.

## ✨ Pages

### Dashboard (start page)

For the last 7, 30 or 90 days or all time, always compared with the previous period:

- **KPIs**: leads found, leads contacted, reply rate, closed, SerpAPI searches and AI calls.
- **Daily activity**: contacted leads and replies per day, with a tooltip and a table view.
- **Conversion funnel**: of the leads contacted in the period, how many replied and how many closed up to today.
- **Contact status today** and **results per niche**.
- **Search history** and **recent status changes**.

### Prospecção

![Prospecção page with sample data](docs/screenshot.jpg)

1. **Search by niche**: 20 niches in 7 groups, each split into specialties to get more results than a single search. The page shows how many SerpAPI searches a run will use before searching.

   | Group | Niches |
   |---|---|
   | Liberal professions | Lawyers, accountants, architects and interior designers |
   | Health | Psychologists, dentists, nutritionists, physiotherapists |
   | Beauty and wellness | Beauty clinics, salons and barbershops, gyms and personal trainers |
   | Technical services | IT companies, air conditioning, garages, home services |
   | Real estate and construction | Real estate agencies and brokers, renovation and construction |
   | Education | Schools and courses, driving schools |
   | Events and pets | Party venues and events, pet shops and vets |

2. **Website check**, like a customer would do it: no site, a social network or link-in-bio used as the site, a site that does not open, not mobile friendly, flagged as "not secure", or missing a Google description.
3. **Score from 0 to 100** with the reasons in plain language. Problems raise the score; a phone number, a good rating and many reviews add points.
4. **First message** per niche, opening with the main problem found. It can be edited and opened straight in WhatsApp (mobile numbers only). Opening WhatsApp marks the lead as "message sent".
5. **AI (Claude API, optional)**, per lead:
   - **Rewrite message**: a first message that mentions something real about the business (reviews, current site, specialty).
   - **Site preview**: a one-page HTML preview with the business name, services and contact buttons. Open it or download the HTML.
   - **Site prompt**: the briefing to paste into an AI tool to build the real site once the client closes (sections, local SEO, FAQ and llms.txt, professional rules, checklist).
6. **Filters and export**: hide leads already contacted, filter by minimum score and export the list to CSV (opens in Excel).

Each niche has its own pitch and the advertising rules of its professional council (OAB, CFC, CFP, CFO, CRN, CREFITO, CREF, CRECI, CAU, CRMV...). The default messages and everything the AI writes follow them: no promised results, no made-up testimonials, numbers or prices.

### Contatos

![Contatos page with sample data](docs/contatos.jpg)

Everyone already contacted, with totals per status and filters by status, niche and name. Change the status as the conversation goes; setting a contact back to "Novo" returns it to the prospecting list.

## 🚀 Getting started

Requires **Node.js 22+**. There are no dependencies to install.

```bash
cp .env.example .env   # then set SERP_API_KEY and SENDER_NAME
npm start              # http://127.0.0.1:3000 (opens on the Dashboard)
```

| Variable | Required | Default | Description |
|---|---|---|---|
| `SERP_API_KEY` | ✅ | | SerpAPI key, for the searches and the reviews |
| `SENDER_NAME` | | `Davi` | Name used in the first message |
| `ANTHROPIC_API_KEY` | | | Claude API key; without it the AI buttons are hidden and everything else works |
| `AI_MODEL` | | `claude-haiku-5-5` | Model for messages and site prompts |
| `AI_PREVIEW_MODEL` | | `claude-sonnet-5-5` | Model for site previews |
| `CITY` | | `Manaus AM` | Appended to every search |
| `MAPS_COORDS` | | `-3.1190,-60.0217` | Map center for the search |
| `PORT` / `HOST` | | `3000` / `127.0.0.1` | Server address |

```bash
npm run dev   # restarts on file changes
npm test      # node:test, no network needed
```

The sidebar shows whether the SerpAPI and Claude API keys are set.

## 💸 Costs

| What | Uses |
|---|---|
| Each specialty × page searched | 1 SerpAPI search ("all specialties" of a niche with 1 page: 3 to 5 searches) |
| First AI action on a lead | 1 SerpAPI search, to read its reviews (cached until the server restarts) |
| Each AI button | 1 Claude API call, billed by Anthropic per use (separate from Claude app plans) |

The Dashboard counts the SerpAPI searches and AI calls of each period.

## 💾 Data

Everything is saved in `data/` (ignored by git) on the machine running the server:

| File | What it holds |
|---|---|
| `data/contacts.json` | Current status of each contacted lead |
| `data/events.jsonl` | History: searches, status changes, AI calls and review lookups, one per line. The Dashboard is built from it |
| `data/previews/` | Site previews generated by the AI |

If several people prospect, run one shared instance or share the `data/` folder, so everyone sees the same contacts and nobody messages the same business twice. Contacts saved before the history existed are counted from their last update.

## 🧱 Project structure

```
server.js              entry point
src/
  config.js            .env and settings
  server.js            HTTP server: static files + JSON API
  leads.js             search → dedupe → site check → score
  serpapi.js           Google Maps search and reviews via SerpAPI
  site-check.js        website checks
  score.js             score and reasons
  contacts.js          contact status (data/contacts.json)
  events.js            history (data/events.jsonl)
  dashboard.js         Dashboard numbers, built from the history
  ai/
    claude.js          Claude Messages API client
    lead-context.js    validates the lead and formats its public data
    prompts.js         prompts for message, preview and site briefing
    previews.js        saves previews and serves them without scripts
    index.js           the three AI tasks
public/
  index.html           shell: sidebar and the page area
  shared/
    base.css           colors, controls, sidebar and cards
    router.js          loads one module per page (#dashboard, #prospeccao, #contatos)
    api.js             API calls
    niches.js          niches, specialties, pitches, rules, statuses (shared with the server)
    dom.js             niche lists grouped for the selects
    message.js         first message and WhatsApp link (shared with tests)
    csv.js             CSV export
  modules/
    dashboard/         dashboard.html, dashboard.css, dashboard.js
    prospeccao/        prospeccao.html, prospeccao.css, prospeccao.js
    contatos/          contatos.html, contatos.css, contatos.js
test/                  node:test suites
docs/                  screenshots for this README
```

### Adding a page

Create `public/modules/<name>/` with `<name>.html`, `<name>.css` and `<name>.js`, add `<name>` to `MODULES` in `shared/router.js` and a link in the sidebar of `index.html`. The JS exports `mount(root, { config })` and may return a cleanup function. Prefix the module CSS with the module's root class (e.g. `.contatos`) so styles do not leak between pages.

### Adding a niche

Add an entry to `NICHES` in `public/shared/niches.js` with `id`, `group`, `label`, at least two `specialties`, a `pitch` (the middle of the first message) and the `rules` of the profession. The tests check that every niche is complete.

### API

| Method | Route | Description |
|---|---|---|
| `GET` | `/api/config` | Niches, statuses and whether the SerpAPI and Claude keys are set |
| `GET` | `/api/leads?niche=&specialty=&pages=` | Runs a search (`specialty=all` for every specialty, `pages` 1–3) |
| `GET` | `/api/contacts` | Saved contact statuses |
| `PUT` | `/api/contacts` | `{ id, status, name, phone, niche }`; status `novo` clears it |
| `GET` | `/api/dashboard?days=` | Dashboard data for 7, 30 or 90 days (anything else: all time) |
| `POST` | `/api/ai/message` | `{ lead }` → `{ text }` |
| `POST` | `/api/ai/preview` | `{ lead }` → `{ url }` |
| `POST` | `/api/ai/site-prompt` | `{ lead }` → `{ text }` |
| `GET` | `/previews/<file>.html` | Generated preview, served with a CSP that blocks scripts and forms |

## 📝 Notes

- To send a site preview to a lead, publish the downloaded HTML somewhere public first: previews only live on the server machine.
- The website check reads only the first page of each site, with a 6-second timeout.
- The professional rules in `niches.js` are a guide, not legal advice. Check the current rules of each council when in doubt.
