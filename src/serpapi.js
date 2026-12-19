// Google Maps search through SerpAPI (engine=google_maps). One call = one SerpAPI search.

const ENDPOINT = 'https://serpapi.com/search.json';
const PAGE_SIZE = 20;

export function buildSearchUrl({ apiKey, query, city, coords, page = 0 }) {
  const params = new URLSearchParams({
    engine: 'google_maps',
    type: 'search',
    q: `${query} em ${city}`,
    ll: `@${coords},13z`,
    hl: 'pt-br',
    gl: 'br',
    api_key: apiKey,
  });
  if (page > 0) params.set('start', String(page * PAGE_SIZE));
  return `${ENDPOINT}?${params}`;
}

// Brazilian numbers come as "(92) 99123-4567". WhatsApp only works on mobiles (DDD + 9 digits).
export function normalizePhone(raw) {
  let digits = String(raw ?? '').replace(/\D/g, '');
  if (digits.startsWith('55') && digits.length > 11) digits = digits.slice(2);
  if (digits.length < 10) return { phone: '', whatsapp: null };

  const isMobile = digits.length === 11 && digits[2] === '9';
  return { phone: String(raw).trim(), whatsapp: isMobile ? `55${digits}` : null };
}

export function mapPlace(place) {
  const { phone, whatsapp } = normalizePhone(place.phone);

  return {
    id: place.place_id ?? place.data_id ?? place.title,
    dataId: place.data_id ?? '',
    name: place.title ?? 'Sem nome',
    category: place.type ?? '',
    address: place.address ?? '',
    phone,
    whatsapp,
    website: place.website ?? '',
    rating: Number(place.rating ?? 0),
    reviews: Number(place.reviews ?? 0),
    hasHours: Boolean(place.hours || place.operating_hours),
    hasDescription: Boolean(place.description),
    mapsUrl: place.place_id
      ? `https://www.google.com/maps/place/?q=place_id:${place.place_id}`
      : '',
  };
}

export async function searchPlaces({ fetchImpl = fetch, ...options }) {
  const response = await fetchImpl(buildSearchUrl(options), { signal: AbortSignal.timeout(20000) });
  const payload = await response.json().catch(() => ({}));

  if (!response.ok || payload.error) {
    throw new Error(`SerpAPI: ${payload.error ?? `HTTP ${response.status}`}`);
  }

  const places = payload.local_results ?? (payload.place_results ? [payload.place_results] : []);
  return places.map(mapPlace);
}

// Up to five recent review snippets, used only as context for the AI. One call = one SerpAPI search.
export async function fetchReviews({ apiKey, dataId, fetchImpl = fetch }) {
  const params = new URLSearchParams({
    engine: 'google_maps_reviews',
    data_id: dataId,
    hl: 'pt-br',
    sort_by: 'qualityScore',
    api_key: apiKey,
  });
  const response = await fetchImpl(`${ENDPOINT}?${params}`, { signal: AbortSignal.timeout(20000) });
  const payload = await response.json().catch(() => ({}));

  if (!response.ok || payload.error) {
    throw new Error(`SerpAPI: ${payload.error ?? `HTTP ${response.status}`}`);
  }

  return (payload.reviews ?? [])
    .map((review) => ({
      rating: Number(review.rating ?? 0),
      text: String(review.extracted_snippet?.original ?? review.snippet ?? '').trim().slice(0, 400),
    }))
    .filter((review) => review.text)
    .slice(0, 5);
}
