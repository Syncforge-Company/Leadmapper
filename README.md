# 🗺️ LeadMapper

> 🇧🇷 [Leia em português](README.pt-BR.md)

Local lead prospecting tool for **SyncForge**. It searches Google Maps for businesses in Manaus by niche, checks how each one shows up online, ranks them by opportunity and writes the first WhatsApp message for each lead.

![Node.js](https://img.shields.io/badge/Node.js-22+-339933?logo=nodedotjs&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-ES_modules-F7DF1E?logo=javascript&logoColor=black)
![HTML5](https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?logo=css3&logoColor=white)
![SerpAPI](https://img.shields.io/badge/SerpAPI-google__maps-2563FF)

![LeadMapper with sample data](docs/screenshot.jpg)
<sub>Screenshot with sample data.</sub>

## ✨ What it does

1. **Search by niche**: 20 niches in 7 groups (liberal professions, health, beauty and wellness, technical services, real estate and construction, education, events and pets), each split into specialties (e.g. "advogado trabalhista", "contador para MEI") to get more results than a single search. Each niche has its own message pitch and the advertising rules of its professional council (OAB, CFC, CFP, CFO, CRN, CREFITO, CRECI, CAU, CRMV...).
2. **Check the website** like a customer would: no site, a social network or link-in-bio used as the site, a site that does not open, not mobile friendly, flagged as "not secure", or missing a Google description.
3. **Score from 0 to 100** with the reasons in plain language. Problems raise the score; a phone number, a good rating and many reviews add points.
4. **Write the first message** per niche, opening with the main problem found. The message can be edited and opened straight in WhatsApp (mobile numbers only).
5. **Track contacts**: each lead gets a status (new, message sent, replied, closed, discarded). Contacted leads are hidden by default, so nobody messages the same business twice. Opening WhatsApp marks the lead as "message sent".
6. **Export CSV** of the current list (semicolon separated, opens in Excel).
7. **AI (Claude API)**, per lead:
   - **Rewrite message**: a first message that mentions something real about the business (reviews, current site, specialty).
   - **Site preview**: a one-page HTML preview with the business name, services and contact buttons, saved in `data/previews/`. Open it or download the HTML to publish it and send the link.
   - **Site prompt**: the briefing to paste into an AI tool to build the real site once the client closes (sections, local SEO, FAQ and llms.txt, professional rules, checklist).

   The AI only uses public data about the business and follows each profession's advertising rules (OAB, CFC, CFP). It never invents testimonials, numbers or prices.
8. **Contatos page**: everyone already contacted, with totals per status and filters by status, niche and name. Setting a contact back to "Novo" returns it to the prospecting list.
9. **Dashboard** (start page): for the last 7, 30 or 90 days or all time, compared with the previous period:
   - KPIs: leads found, leads contacted, reply rate, closed, SerpAPI searches and AI calls;
   - daily activity chart (contacted and replies), with a table view;
   - conversion funnel, current contact status and results per niche;
   - search history and recent status changes.

   Every search, status change and AI call is saved in `data/events.jsonl`. Contacts saved before this history existed are counted from their last update.

![Dashboard with sample data](docs/dashboard.jpg)

![Contatos page with sample data](docs/contatos.jpg)

## 🚀 Getting started

Requires **Node.js 22+**. There are no dependencies to install.

```bash
cp .env.example .env   # then set SERP_API_KEY and SENDER_NAME
npm start              # http://127.0.0.1:3000
```

| Variable | Required | Default | Description |
|---|---|---|---|
| `SERP_API_KEY` | ✅ | | SerpAPI key |
| `SENDER_NAME` | | `Davi` | Name used in the first message |
| `CITY` | | `Manaus AM` | Appended to every search |
| `MAPS_COORDS` | | `-3.1190,-60.0217` | Map center for the search |
| `ANTHROPIC_API_KEY` | | | Claude API key; without it the AI buttons are hidden |
| `AI_MODEL` | | `claude-haiku-5-5` | Model for messages and site prompts |
| `AI_PREVIEW_MODEL` | | `claude-sonnet-5-5` | Model for site previews |
| `PORT` / `HOST` | | `3000` / `127.0.0.1` | Server address |

```bash
npm run dev   # restarts on file changes
npm test      # node:test, no network needed
```

## 💸 SerpAPI usage

Every specialty × page is one SerpAPI search. The app shows how many searches a run will use before you click **Buscar leads**. Searching "all specialties" of a niche with 1 page uses 3 to 5 searches.

## 🤖 Claude API usage

Each AI button is one Claude API call, billed by Anthropic per use (separate from Claude app plans). The first AI action on a lead also fetches up to five Google reviews, which is one more SerpAPI search; reviews are cached until the server restarts.

## 🧱 Project structure

```
server.js              entry point
src/
  config.js            .env and settings
  server.js            HTTP server: static files + JSON API
  leads.js             search → dedupe → site check → score
  serpapi.js           Google Maps search via SerpAPI
  site-check.js        website checks
  score.js             score and reasons
  contacts.js          contact status saved in data/contacts.json
  events.js            history of searches, status changes and AI calls (data/events.jsonl)
  dashboard.js         numbers of the Dashboard page, built from the history
  ai/
    claude.js          Claude Messages API client
    lead-context.js    validates the lead and formats its public data
    prompts.js         prompts for message, preview and site briefing
    previews.js        saves previews and serves them without scripts
    index.js           the three AI tasks
public/
  index.html           shell: sidebar menu and the page area
  shared/
    base.css           colors, controls, sidebar and cards
    router.js          loads one module per page (#dashboard, #prospeccao, #contatos)
    dom.js             niche lists grouped for the selects
    api.js             API calls
    niches.js          niches, specialties, statuses (shared with the server)
    message.js         first message and WhatsApp link (shared with tests)
    csv.js             CSV export
  modules/
    dashboard/         dashboard.html, dashboard.css, dashboard.js
    prospeccao/        prospeccao.html, prospeccao.css, prospeccao.js
    contatos/          contatos.html, contatos.css, contatos.js
test/                  node:test suites
```

### Adding a page

Create `public/modules/<name>/` with `<name>.html`, `<name>.css` and `<name>.js`, add `<name>` to `MODULES` in `shared/router.js` and a link in the menu of `index.html`. The JS exports `mount(root, { config })` and may return a cleanup function. Prefix the module CSS with the module's root class (e.g. `.contatos`) so styles do not leak between pages.

### API

| Method | Route | Description |
|---|---|---|
| `GET` | `/api/config` | Niches, statuses and whether the key is set |
| `GET` | `/api/leads?niche=&specialty=&pages=` | Runs a search (`specialty=all` for every specialty, `pages` 1–3) |
| `GET` | `/api/contacts` | Saved contact statuses |
| `GET` | `/api/dashboard?days=` | Dashboard data for 7, 30 or 90 days (anything else: all time) |
| `PUT` | `/api/contacts` | `{ id, status, name, phone, niche }`; status `novo` clears it |
| `POST` | `/api/ai/message` | `{ lead }` → `{ text }` |
| `POST` | `/api/ai/preview` | `{ lead }` → `{ url }` |
| `POST` | `/api/ai/site-prompt` | `{ lead }` → `{ text }` |
| `GET` | `/previews/<file>.html` | Generated preview, served with a CSP that blocks scripts and forms |

## 📝 Notes

- Contact statuses live in `data/contacts.json` on the machine running the server. If several people prospect, run one shared instance or share that file.
- Previews live in `data/previews/` on the server machine. To send one to a lead, publish the downloaded HTML somewhere public first.
- The site check reads only the first page of each website, with a 6-second timeout.
- Messages never promise results. Pages for lawyers and psychologists must follow OAB and CFP advertising rules.
