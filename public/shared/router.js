// Loads one module per page: modules/<name>/<name>.html, .css and .js.
// A module's JS exports mount(root, context) and may return an unmount function.

import { api } from './api.js';

const MODULES = ['dashboard', 'prospeccao', 'contatos'];
const DEFAULT_MODULE = 'dashboard';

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

// Integration status at the bottom of the sidebar.
function renderApiStatus(items) {
  document.getElementById('api-status').replaceChildren(
    ...items.map(({ text, state }) => {
      const item = document.createElement('li');
      item.textContent = text;
      if (state) item.className = state;
      return item;
    }),
  );
}

async function start() {
  try {
    context = { config: await api.config() };
  } catch {
    renderApiStatus([{ text: 'Servidor fora do ar', state: 'error' }]);
    return;
  }

  const { configured, aiConfigured } = context.config;
  renderApiStatus([
    { text: configured ? 'SerpAPI conectada' : 'SerpAPI sem chave', state: configured ? '' : 'off' },
    { text: aiConfigured ? 'Claude API conectada' : 'Claude API sem chave', state: aiConfigured ? '' : 'off' },
  ]);

  addEventListener('hashchange', () => show(moduleFromHash()));
  show(moduleFromHash());
}

start();
