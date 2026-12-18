import { api } from './api.js';
import { toCsv } from './csv.js';
import { buildMessage, whatsappLink } from './message.js';
import { findNiche } from './niches.js';

const $ = (id) => document.getElementById(id);
const state = { config: null, leads: [] };

bindEvents();
loadConfig();

function bindEvents() {
  $('niche').addEventListener('change', () => {
    renderSpecialties();
    updateEstimate();
  });
  $('specialty').addEventListener('change', updateEstimate);
  $('pages').addEventListener('change', updateEstimate);
  $('search-form').addEventListener('submit', search);
  $('hide-contacted').addEventListener('change', renderLeads);
  $('min-score').addEventListener('change', renderLeads);
  $('export').addEventListener('click', exportCsv);
}

async function loadConfig() {
  try {
    state.config = await api.config();
  } catch {
    setApiStatus('Não foi possível falar com o servidor', true);
    return;
  }

  $('niche').replaceChildren(...state.config.niches.map((niche) => new Option(niche.label, niche.id)));
  renderSpecialties();
  updateEstimate();

  setApiStatus(
    state.config.configured ? 'SerpAPI configurada' : 'Defina SERP_API_KEY no .env para buscar',
    !state.config.configured,
  );
}

function renderSpecialties() {
  const niche = findNiche($('niche').value);
  $('specialty').replaceChildren(
    new Option('Todas as especialidades', 'all'),
    ...niche.specialties.map((specialty) => new Option(specialty, specialty)),
  );
}

function updateEstimate() {
  const niche = findNiche($('niche').value);
  const queries = $('specialty').value === 'all' ? niche.specialties.length : 1;
  const searches = queries * Number($('pages').value);
  $('estimate').textContent = `Esta busca vai usar ${searches} ${searches === 1 ? 'busca' : 'buscas'} da SerpAPI.`;
}

async function search(event) {
  event.preventDefault();
  const button = $('search-button');
  button.disabled = true;
  setFeedback('Buscando no Google Maps e conferindo os sites… isso pode levar um minuto.');

  try {
    const result = await api.leads({
      niche: $('niche').value,
      specialty: $('specialty').value,
      pages: $('pages').value,
    });
    state.leads = result.leads;
    setFeedback(`${result.leads.length} empresas encontradas usando ${result.searchesUsed} buscas.`);
    renderLeads();
  } catch (error) {
    setFeedback(error.message, true);
  } finally {
    button.disabled = false;
  }
}

function visibleLeads() {
  const hideContacted = $('hide-contacted').checked;
  const minScore = Number($('min-score').value);
  return state.leads.filter((lead) => lead.score >= minScore && !(hideContacted && lead.contact));
}

function renderLeads() {
  $('toolbar').hidden = state.leads.length === 0;
  renderSummary();
  $('leads').replaceChildren(...visibleLeads().map(renderLead));
}

function renderSummary() {
  const contacted = state.leads.filter((lead) => lead.contact).length;
  $('summary').textContent =
    `${visibleLeads().length} de ${state.leads.length} leads na lista · ${contacted} já contatados`;
}

function renderLead(lead) {
  const node = $('lead-template').content.firstElementChild.cloneNode(true);
  const niche = findNiche(lead.niche);
  const find = (selector) => node.querySelector(selector);

  find('.lead-name').textContent = lead.name;
  find('.lead-meta').textContent = [
    lead.specialty,
    lead.rating ? `★ ${lead.rating} (${lead.reviews} avaliações)` : 'Sem avaliações',
    lead.phone || 'Sem telefone',
    lead.address,
  ].filter(Boolean).join(' · ');

  const score = find('.score');
  score.textContent = `${lead.score}`;
  score.title = 'Score de oportunidade';
  score.classList.toggle('hot', lead.score >= 70);

  renderSite(find('.lead-site'), lead);

  find('.reasons').replaceChildren(
    ...lead.reasons.map((reason) => chip(reason.text, 'problem')),
    ...lead.strengths.map((strength) => chip(strength.text)),
  );

  const textarea = find('textarea');
  const whatsapp = find('.whatsapp');
  textarea.value = buildMessage(lead, niche, state.config.senderName);
  updateWhatsappLink(whatsapp, lead, textarea.value);
  textarea.addEventListener('input', () => updateWhatsappLink(whatsapp, lead, textarea.value));

  whatsapp.addEventListener('click', () => {
    if (!lead.contact) changeStatus(lead, 'enviado', node);
  });

  find('.copy').addEventListener('click', async (event) => {
    try {
      await navigator.clipboard.writeText(textarea.value);
      event.target.textContent = 'Copiada!';
      setTimeout(() => (event.target.textContent = 'Copiar mensagem'), 1500);
    } catch {
      textarea.closest('details').open = true;
      textarea.select();
    }
  });

  const maps = find('.maps');
  if (lead.mapsUrl) maps.href = lead.mapsUrl;
  else maps.remove();

  const status = find('.status');
  status.replaceChildren(...state.config.statuses.map((item) => new Option(item.label, item.id)));
  status.value = lead.contact?.status ?? 'novo';
  status.addEventListener('change', () => changeStatus(lead, status.value, node));
  node.classList.toggle('contacted', Boolean(lead.contact));

  return node;
}

function renderSite(element, lead) {
  const labels = {
    none: 'Sem site',
    social: 'Site é rede social: ',
    unreachable: 'Site não abriu: ',
    ok: 'Site: ',
  };
  element.textContent = labels[lead.site.status];
  if (lead.site.url?.startsWith('http')) {
    const link = document.createElement('a');
    link.href = lead.site.url;
    link.target = '_blank';
    link.rel = 'noopener';
    link.textContent = lead.site.url;
    element.append(link);
  }
}

function chip(text, className = '') {
  const item = document.createElement('li');
  item.textContent = text;
  if (className) item.className = className;
  return item;
}

function updateWhatsappLink(anchor, lead, text) {
  const href = whatsappLink(lead, text);
  if (href) {
    anchor.href = href;
    anchor.removeAttribute('aria-disabled');
    anchor.textContent = 'Abrir no WhatsApp';
  } else {
    anchor.removeAttribute('href');
    anchor.setAttribute('aria-disabled', 'true');
    anchor.textContent = lead.phone ? 'Telefone fixo' : 'Sem telefone';
  }
}

async function changeStatus(lead, status, node) {
  try {
    const { contact } = await api.setStatus(lead, status);
    lead.contact = contact;
    node.querySelector('.status').value = status;
    node.classList.toggle('contacted', Boolean(contact));
    renderSummary();
  } catch (error) {
    setFeedback(`Não foi possível salvar o status: ${error.message}`, true);
  }
}

function exportCsv() {
  const blob = new Blob([`\uFEFF${toCsv(visibleLeads())}`], { type: 'text/csv;charset=utf-8' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `leads-${$('niche').value}-${new Date().toLocaleDateString('sv')}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

function setApiStatus(text, isError = false) {
  $('api-status').textContent = text;
  $('api-status').classList.toggle('error', isError);
}

function setFeedback(text, isError = false) {
  $('feedback').textContent = text;
  $('feedback').classList.toggle('error', isError);
}
