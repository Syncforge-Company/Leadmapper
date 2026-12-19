// Prospecção: search a niche, review the leads, send the first message and track the status.

import { api } from '../../shared/api.js';
import { toCsv } from '../../shared/csv.js';
import { nicheOptions } from '../../shared/dom.js';
import { buildMessage, whatsappLink } from '../../shared/message.js';
import { findNiche } from '../../shared/niches.js';

// Kept between visits, so going to Contatos and back does not lose the last search.
const state = { leads: [], niche: null, specialty: 'all', pages: '1' };
let ui = null;

export function mount(root, { config }) {
  const $ = (selector) => root.querySelector(selector);
  ui = { root, $, config };

  $('#niche').replaceChildren(...nicheOptions());
  $('#niche').value = state.niche ?? config.niches[0].id;
  renderSpecialties();
  $('#specialty').value = state.specialty;
  $('#pages').value = state.pages;
  updateEstimate();
  $('#ai-off').hidden = config.aiConfigured;

  $('#niche').addEventListener('change', () => {
    renderSpecialties();
    rememberForm();
  });
  $('#specialty').addEventListener('change', rememberForm);
  $('#pages').addEventListener('change', rememberForm);
  $('#search-form').addEventListener('submit', search);
  $('#hide-contacted').addEventListener('change', renderLeads);
  $('#min-score').addEventListener('change', renderLeads);
  $('#export').addEventListener('click', exportCsv);

  if (state.leads.length) refreshContacts();

  return () => {
    ui = null;
  };
}

function rememberForm() {
  state.niche = ui.$('#niche').value;
  state.specialty = ui.$('#specialty').value;
  state.pages = ui.$('#pages').value;
  updateEstimate();
}

function renderSpecialties() {
  const niche = findNiche(ui.$('#niche').value);
  ui.$('#specialty').replaceChildren(
    new Option('Todas as especialidades', 'all'),
    ...niche.specialties.map((specialty) => new Option(specialty, specialty)),
  );
}

function updateEstimate() {
  const niche = findNiche(ui.$('#niche').value);
  const queries = ui.$('#specialty').value === 'all' ? niche.specialties.length : 1;
  const searches = queries * Number(ui.$('#pages').value);
  ui.$('#estimate').textContent = `Esta busca vai usar ${searches} ${searches === 1 ? 'busca' : 'buscas'} da SerpAPI.`;
}

async function search(event) {
  event.preventDefault();
  const view = ui;
  const button = view.$('#search-button');
  button.disabled = true;
  setFeedback('Buscando no Google Maps e conferindo os sites… isso pode levar um minuto.');

  try {
    const result = await api.leads({
      niche: view.$('#niche').value,
      specialty: view.$('#specialty').value,
      pages: view.$('#pages').value,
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

// Statuses may have changed on the Contatos page since the last search.
async function refreshContacts() {
  try {
    const contacts = await api.contacts();
    for (const lead of state.leads) lead.contact = contacts[lead.id] ?? null;
  } catch {
    // Keep what we had; the list is still useful.
  }
  renderLeads();
}

function visibleLeads() {
  if (!ui) return [];
  const hideContacted = ui.$('#hide-contacted').checked;
  const minScore = Number(ui.$('#min-score').value);
  return state.leads.filter((lead) => lead.score >= minScore && !(hideContacted && lead.contact));
}

function renderLeads() {
  if (!ui) return;
  ui.$('#toolbar').hidden = state.leads.length === 0;
  renderSummary();
  ui.$('#leads').replaceChildren(...visibleLeads().map(renderLead));
}

function renderSummary() {
  const contacted = state.leads.filter((lead) => lead.contact).length;
  ui.$('#summary').textContent =
    `${visibleLeads().length} de ${state.leads.length} leads na lista · ${contacted} já contatados`;
}

function renderLead(lead) {
  const node = ui.$('#lead-template').content.firstElementChild.cloneNode(true);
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
  score.classList.toggle('hot', lead.score >= 70);

  renderSite(find('.lead-site'), lead);

  find('.reasons').replaceChildren(
    ...lead.reasons.map((reason) => chip(reason.text, 'problem')),
    ...lead.strengths.map((strength) => chip(strength.text)),
  );

  const textarea = find('textarea');
  const whatsapp = find('.whatsapp');
  textarea.value = lead.ai?.message ?? buildMessage(lead, findNiche(lead.niche), ui.config.senderName);
  updateWhatsappLink(whatsapp, lead, textarea.value);
  textarea.addEventListener('input', () => updateWhatsappLink(whatsapp, lead, textarea.value));
  setupAi(node, lead, { textarea, whatsapp });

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
  status.replaceChildren(...ui.config.statuses.map((item) => new Option(item.label, item.id)));
  status.value = lead.contact?.status ?? 'novo';
  status.addEventListener('change', () => changeStatus(lead, status.value, node));
  node.classList.toggle('contacted', Boolean(lead.contact));

  return node;
}

// AI results are kept on the lead, so they survive filters and page changes.
function setupAi(node, lead, { textarea, whatsapp }) {
  const find = (selector) => node.querySelector(selector);
  const error = find('.ai-error');
  if (!ui.config.aiConfigured) {
    find('.ai').hidden = true;
    return;
  }
  lead.ai ??= {};

  const showPreview = () => {
    if (!lead.ai.previewUrl) return;
    find('.preview-open').href = lead.ai.previewUrl;
    find('.preview-download').href = lead.ai.previewUrl;
    find('.preview-download').download = lead.ai.previewUrl.split('/').pop().split('?')[0];
    find('.preview-open').hidden = false;
    find('.preview-download').hidden = false;
    find('.ai-preview').textContent = 'Gerar outra prévia';
  };

  const showSitePrompt = () => {
    if (!lead.ai.sitePrompt) return;
    const details = find('.site-prompt');
    details.querySelector('textarea').value = lead.ai.sitePrompt;
    details.hidden = false;
  };

  async function run(button, task, onDone) {
    const label = button.textContent;
    button.disabled = true;
    button.textContent = 'Gerando…';
    error.textContent = '';
    try {
      onDone(await api.ai[task](lead));
    } catch (failure) {
      error.textContent = failure.message;
    } finally {
      button.disabled = false;
      if (button.textContent === 'Gerando…') button.textContent = label;
    }
  }

  find('.ai-message').addEventListener('click', (event) =>
    run(event.currentTarget, 'message', ({ text }) => {
      lead.ai.message = text;
      textarea.value = text;
      textarea.closest('details').open = true;
      updateWhatsappLink(whatsapp, lead, text);
    }));

  find('.ai-preview').addEventListener('click', (event) =>
    run(event.currentTarget, 'preview', ({ url }) => {
      lead.ai.previewUrl = `${url}?v=${Date.now()}`;
      showPreview();
    }));

  find('.ai-site-prompt').addEventListener('click', (event) =>
    run(event.currentTarget, 'sitePrompt', ({ text }) => {
      lead.ai.sitePrompt = text;
      showSitePrompt();
      find('.site-prompt').open = true;
    }));

  find('.copy-site-prompt').addEventListener('click', async (event) => {
    const prompt = find('.site-prompt textarea');
    try {
      await navigator.clipboard.writeText(prompt.value);
      event.target.textContent = 'Copiado!';
      setTimeout(() => (event.target.textContent = 'Copiar prompt'), 1500);
    } catch {
      prompt.select();
    }
  });

  showPreview();
  showSitePrompt();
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
    if (ui) renderSummary();
  } catch (error) {
    setFeedback(`Não foi possível salvar o status: ${error.message}`, true);
  }
}

function exportCsv() {
  const blob = new Blob([`\uFEFF${toCsv(visibleLeads())}`], { type: 'text/csv;charset=utf-8' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `leads-${ui.$('#niche').value}-${new Date().toLocaleDateString('sv')}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

function setFeedback(text, isError = false) {
  if (!ui) return;
  ui.$('#feedback').textContent = text;
  ui.$('#feedback').classList.toggle('error', isError);
}
