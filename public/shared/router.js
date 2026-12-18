// Loads one module per page: modules/<name>/<name>.html, .css and .js.
// A module's JS exports mount(root, context) and may return an unmount function.

import { api } from './api.js';

const MODULES = ['prospeccao', 'contatos'];
const DEFAULT_MODULE = 'prospeccao';

const view = document.getElementById('view');
const loadedStyles = new Set();
let context = null;
let unmount = null;
let navigation = 0;

function moduleFromHash() {
  const name = location.hash.slice(1);
  return MODULES.includes(name) ? name : DEFAULT_MODULE;
}

function loadStyle(name) {
  if (loadedStyles.has(name)) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = `modules/${name}/${name}.css`;
  document.head.append(link);
  loadedStyles.add(name);
}

async function show(name) {
  const current = ++navigation;
  loadStyle(name);

  const [html, module] = await Promise.all([
    fetch(`modules/${name}/${name}.html`).then((response) => response.text()),
    import(`../modules/${name}/${name}.js`),
  ]);
  if (current !== navigation) return; // a newer navigation started meanwhile

  unmount?.();
  view.innerHTML = html; // our own static template, never user data
  unmount = (await module.mount(view, context)) ?? null;

  for (const link of document.querySelectorAll('.nav a')) {
    link.toggleAttribute('aria-current', link.dataset.module === name);
  }
}

function setApiStatus(text, isError) {
  const element = document.getElementById('api-status');
  element.textContent = text;
  element.classList.toggle('error', isError);
}

async function start() {
  try {
    context = { config: await api.config() };
  } catch {
    setApiStatus('Não foi possível falar com o servidor', true);
    return;
  }

  const { configured } = context.config;
  setApiStatus(configured ? 'SerpAPI configurada' : 'Defina SERP_API_KEY no .env para buscar', !configured);

  addEventListener('hashchange', () => show(moduleFromHash()));
  show(moduleFromHash());
}

start();
