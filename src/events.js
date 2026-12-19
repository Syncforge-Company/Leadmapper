// History of what happened (searches, status changes, AI calls), one JSON per line in data/events.jsonl.
// Append-only, so the dashboard can rebuild any period. Without a file path it keeps events in memory.

import { appendFile, mkdir, readFile } from 'node:fs/promises';
import { dirname } from 'node:path';

export function createEventLog(filePath, { now = () => new Date() } = {}) {
  let cache = null;
  let writing = Promise.resolve();

  async function all() {
    if (cache) return cache;
    cache = [];
    if (!filePath) return cache;

    try {
      for (const line of (await readFile(filePath, 'utf8')).split('\n')) {
        if (!line.trim()) continue;
        try {
          cache.push(JSON.parse(line));
        } catch {
          // A half-written line (power loss, crash) is skipped, not fatal.
        }
      }
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
    return cache;
  }

  async function append(event) {
    const entry = { at: now().toISOString(), ...event };
    (await all()).push(entry);

    if (filePath) {
      writing = writing
        .catch(() => {})
        .then(async () => {
          await mkdir(dirname(filePath), { recursive: true });
          await appendFile(filePath, `${JSON.stringify(entry)}\n`);
        });
      await writing;
    }
    return entry;
  }

  return { all, append };
}
