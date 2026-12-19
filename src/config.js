import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const envFile = fileURLToPath(new URL('../.env', import.meta.url));
if (existsSync(envFile)) process.loadEnvFile(envFile);

export const config = {
  port: Number(process.env.PORT ?? 3000),
  host: process.env.HOST ?? '127.0.0.1',
  apiKey: process.env.SERP_API_KEY ?? '',
  city: process.env.CITY ?? 'Manaus AM',
  coords: process.env.MAPS_COORDS ?? process.env.MANAUS_COORDS ?? '-3.1190,-60.0217',
  senderName: process.env.SENDER_NAME ?? 'Davi',
  anthropicKey: process.env.ANTHROPIC_API_KEY ?? '',
  aiModel: process.env.AI_MODEL ?? 'claude-haiku-5-5',
  aiPreviewModel: process.env.AI_PREVIEW_MODEL ?? 'claude-sonnet-5-5',
  contactsFile: fileURLToPath(new URL('../data/contacts.json', import.meta.url)),
  eventsFile: fileURLToPath(new URL('../data/events.jsonl', import.meta.url)),
  previewsDir: fileURLToPath(new URL('../data/previews', import.meta.url)),
  publicDir: fileURLToPath(new URL('../public', import.meta.url)),
};
