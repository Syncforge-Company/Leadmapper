// Who was already contacted, saved in a local JSON file so nobody messages the same place twice.

import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { STATUSES } from '../public/shared/niches.js';

const VALID = new Set(STATUSES.map((status) => status.id));

export function createContactStore(filePath) {
  let cache = null;
  let writing = Promise.resolve();

  async function load() {
    if (cache) return cache;
    try {
      cache = JSON.parse(await readFile(filePath, 'utf8'));
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
      cache = {};
    }
    return cache;
  }

  async function persist(data) {
    await mkdir(dirname(filePath), { recursive: true });
    const temp = `${filePath}.tmp`;
    await writeFile(temp, JSON.stringify(data, null, 2));
    await rename(temp, filePath);
  }

  return {
    all: load,

    async setStatus(id, { status, name = '', phone = '', niche = '' }) {
      if (!id) throw new Error('Lead sem id');
      if (!VALID.has(status)) throw new Error(`Status inválido: ${status}`);

      const data = await load();
      if (status === 'novo') delete data[id];
      else data[id] = { status, name, phone, niche, updatedAt: new Date().toISOString() };

      writing = writing.catch(() => {}).then(() => persist(data));
      await writing;
      return data[id] ?? null;
    },
  };
}
