import { config } from './src/config.js';
import { createContactStore } from './src/contacts.js';
import { createEventLog } from './src/events.js';
import { createApp } from './src/server.js';

const app = createApp({
  config,
  contacts: createContactStore(config.contactsFile),
  events: createEventLog(config.eventsFile),
});

app.listen(config.port, config.host, () => {
  console.log(`LeadMapper rodando em http://${config.host}:${config.port}`);
  if (!config.apiKey) console.warn('SERP_API_KEY não definida: as buscas não vão funcionar.');
});
