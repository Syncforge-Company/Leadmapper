// Minimal client for the Claude Messages API (https://docs.claude.com).

const ENDPOINT = 'https://api.anthropic.com/v1/messages';
const API_VERSION = '2023-06-01';

export async function askClaude({ apiKey, model, system, prompt, maxTokens, fetchImpl = fetch }) {
  const response = await fetchImpl(ENDPOINT, {
    method: 'POST',
    headers: {
      'x-api-key': apiKey,
      'anthropic-version': API_VERSION,
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      model,
      max_tokens: maxTokens,
      system,
      messages: [{ role: 'user', content: prompt }],
    }),
    signal: AbortSignal.timeout(180_000),
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(`Claude API: ${payload.error?.message ?? `HTTP ${response.status}`}`);
  }

  const text = (payload.content ?? [])
    .filter((block) => block.type === 'text')
    .map((block) => block.text)
    .join('')
    .trim();

  if (!text) throw new Error('Claude API: resposta vazia');
  if (payload.stop_reason === 'max_tokens') {
    throw new Error('Claude API: a resposta passou do limite de tamanho, tente de novo');
  }
  return text;
}
