// Looks at a lead's website the way a customer would: does it open, is it safe, does it fit a phone?

const SOCIAL_HOSTS = [
  'instagram.com',
  'facebook.com',
  'fb.com',
  'linktr.ee',
  'wa.me',
  'whatsapp.com',
  'linkin.bio',
  'beacons.ai',
  'bio.link',
  'tiktok.com',
  'linkedin.com',
  'youtube.com',
];

const USER_AGENT = 'Mozilla/5.0 (compatible; LeadMapper/2.0; +https://syncforge.app.br)';

export function normalizeUrl(raw) {
  const value = String(raw ?? '').trim();
  if (!value) return null;

  try {
    return new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`).href;
  } catch {
    return null;
  }
}

export function isSocialOnly(url) {
  const host = new URL(url).hostname.toLowerCase().replace(/^www\./, '');
  return SOCIAL_HOSTS.some((social) => host === social || host.endsWith(`.${social}`));
}

export function inspectHtml(html) {
  const title = html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1]?.trim() ?? '';
  const description = /<meta[^>]+name=["']description["'][^>]+content=["']\s*[^"'\s]/i.test(html)
    || /<meta[^>]+content=["']\s*[^"'\s][^>]+name=["']description["']/i.test(html);

  return {
    title,
    hasViewport: /<meta[^>]+name=["']viewport["']/i.test(html),
    hasDescription: description,
    excerpt: visibleText(html).slice(0, 1500),
  };
}

// Plain text of the page, used as context for the AI (what the business says about itself).
export function visibleText(html) {
  return html
    .replace(/<(script|style|noscript|svg)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

export async function checkSite(rawUrl, { fetchImpl = fetch, timeoutMs = 6000 } = {}) {
  const url = normalizeUrl(rawUrl);
  if (!url) return { status: 'none' };
  if (isSocialOnly(url)) return { status: 'social', url };

  try {
    const response = await fetchImpl(url, {
      redirect: 'follow',
      signal: AbortSignal.timeout(timeoutMs),
      headers: { 'user-agent': USER_AGENT },
    });
    if (!response.ok) return { status: 'unreachable', url };

    const finalUrl = response.url || url;
    return {
      status: 'ok',
      url: finalUrl,
      https: finalUrl.startsWith('https://'),
      ...inspectHtml(await response.text()),
    };
  } catch {
    return { status: 'unreachable', url };
  }
}
