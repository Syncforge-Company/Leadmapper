// Contatos: everyone already contacted, with totals per status and a way to move them forward.

import { api } from '../../shared/api.js';
import { nicheOptions } from '../../shared/dom.js';
import { findNiche } from '../../shared/niches.js';

let ui = null;
let contacts = [];

export async function mount(root, { config }) {
  const $ = (selector) => root.querySelector(selector);
  ui = { $, config, statuses: config.statuses.filter((status) => status.id !== 'novo') };

  $('#filter-status').replaceChildren(
    new Option('Todos', ''),
    ...ui.statuses.map((status) => new Option(status.label, status.id)),
  );
  $('#filter-niche').replaceChildren(
    new Option('Todos', ''),
    ...nicheOptions(),
  );
  for (const id of ['#filter-status', '#filter-niche', '#filter-name']) {
    $(id).addEventListener('input', render);
  }

  try {
    const saved = await api.contacts();
    contacts = Object.entries(saved)
      .map(([id, contact]) => ({ id, ...contact }))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  } catch (error) {
    setFeedback(`Não foi possível carregar os contatos: ${error.message}`, true);
  }

  render();
  return () => {
    ui = null;
  };
}

function filtered() {
  const status = ui.$('#filter-status').value;
  const niche = ui.$('#filter-niche').value;
  const name = ui.$('#filter-name').value.trim().toLocaleLowerCase('pt-BR');

  return contacts.filter((contact) =>
    (!status || contact.status === status) &&
    (!niche || contact.niche === niche) &&
    (!name || contact.name.toLocaleLowerCase('pt-BR').includes(name)));
}

function render() {
  if (!ui) return;
  renderTotals();
  ui.$('#empty').hidden = contacts.length > 0;
  ui.$('#contacts').replaceChildren(...filtered().map(renderContact));
}

function renderTotals() {
  ui.$('#totals').replaceChildren(...ui.statuses.map((status) => {
    const item = document.createElement('li');
    item.className = 'card';
    const count = document.createElement('strong');
    count.textContent = contacts.filter((contact) => contact.status === status.id).length;
    const label = document.createElement('span');
    label.textContent = status.label;
    item.append(count, label);
    return item;
  }));
}

function renderContact(contact) {
  const node = ui.$('#contact-template').content.firstElementChild.cloneNode(true);

  node.querySelector('.contact-name').textContent = contact.name || 'Sem nome';
  node.querySelector('.contact-meta').textContent = [
    findNiche(contact.niche)?.label,
    contact.phone || 'Sem telefone',
    `atualizado em ${new Date(contact.updatedAt).toLocaleDateString('pt-BR')}`,
  ].filter(Boolean).join(' · ');

  const status = node.querySelector('.status');
  status.replaceChildren(...ui.config.statuses.map((item) => new Option(item.label, item.id)));
  status.value = contact.status;
  status.addEventListener('change', () => changeStatus(contact, status.value));

  return node;
}

// "Novo" removes the contact, so the lead shows up again in Prospecção.
async function changeStatus(contact, status) {
  try {
    const { contact: saved } = await api.setStatus(contact, status);
    contacts = saved
      ? contacts.map((item) => (item.id === contact.id ? { id: contact.id, ...saved } : item))
      : contacts.filter((item) => item.id !== contact.id);
    setFeedback(saved ? '' : `${contact.name} voltou para a lista de prospecção.`);
    render();
  } catch (error) {
    setFeedback(`Não foi possível salvar o status: ${error.message}`, true);
  }
}

function setFeedback(text, isError = false) {
  if (!ui) return;
  ui.$('#feedback').textContent = text;
  ui.$('#feedback').classList.toggle('error', isError);
}
