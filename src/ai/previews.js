// Saves generated previews as static files and serves them locked down (no scripts, no forms).

import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const FILE_NAME = /^[a-z0-9-]{1,90}\.html$/;

export const PREVIEW_CSP = [
  "default-src 'none'",
  "style-src 'unsafe-inline' https://fonts.googleapis.com",
  'font-src https://fonts.gstatic.com',
  'img-src data: https:',
  "base-uri 'none'",
  "form-action 'none'",
  'sandbox allow-popups allow-popups-to-escape-sandbox allow-top-navigation-by-user-activation',
].join('; ');

export function previewFileName(lead) {
  const slug = lead.name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60) || 'lead';
  const hash = createHash('sha1').update(lead.id).digest('hex').slice(0, 8);
  return `${slug}-${hash}.html`;
}

export async function savePreview(dir, lead, html) {
  await mkdir(dir, { recursive: true });
  const fileName = previewFileName(lead);
  await writeFile(join(dir, fileName), html);
  return `/previews/${fileName}`;
}

export async function readPreview(dir, fileName) {
  if (!FILE_NAME.test(fileName)) return null;
  try {
    return await readFile(join(dir, fileName));
  } catch {
    return null;
  }
}
