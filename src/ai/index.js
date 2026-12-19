// The three AI tasks: first message, site preview and the briefing to build the real site.

import { fetchReviews } from '../serpapi.js';
import { askClaude } from './claude.js';
import { readLead } from './lead-context.js';
import { extractHtml, messagePrompt, previewPrompt, sitePromptPrompt } from './prompts.js';
import { savePreview } from './previews.js';

export function createAi({ config, events, fetchImpl = fetch }) {
  // Reviews cost one SerpAPI search per lead, so each lead is fetched once per server run.
  const reviewsCache = new Map();

  async function reviewsFor(lead, nicheId) {
    if (!lead.dataId || !config.apiKey) return [];
    if (!reviewsCache.has(lead.dataId)) {
      const reviews = await fetchReviews({ apiKey: config.apiKey, dataId: lead.dataId, fetchImpl }).catch(() => []);
      reviewsCache.set(lead.dataId, reviews);
      await events?.append({ type: 'reviews', niche: nicheId });
    }
    return reviewsCache.get(lead.dataId);
  }

  async function run(input, task, buildPrompt, model) {
    if (!config.anthropicKey) throw new Error('Defina ANTHROPIC_API_KEY no arquivo .env');

    const { lead, niche } = readLead(input);
    const reviews = await reviewsFor(lead, niche.id);
    const { system, prompt, maxTokens } = buildPrompt({ lead, niche, reviews, senderName: config.senderName });
    const text = await askClaude({ apiKey: config.anthropicKey, model, system, prompt, maxTokens, fetchImpl });
    await events?.append({ type: 'ai', task, niche: niche.id });
    return { lead, text };
  }

  return {
    async message(input) {
      const { text } = await run(input, 'message', messagePrompt, config.aiModel);
      return { text };
    },

    async preview(input) {
      const { lead, text } = await run(input, 'preview', previewPrompt, config.aiPreviewModel);
      return { url: await savePreview(config.previewsDir, lead, extractHtml(text)) };
    },

    async sitePrompt(input) {
      const { text } = await run(input, 'site-prompt', sitePromptPrompt, config.aiModel);
      return { text };
    },
  };
}
