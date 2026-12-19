async function request(path, options) {
  const response = await fetch(path, options);
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error ?? `Erro ${response.status}`);
  return body;
}

export const api = {
  config: () => request('/api/config'),

  leads: ({ niche, specialty, pages }) =>
    request(`/api/leads?${new URLSearchParams({ niche, specialty, pages })}`),

  contacts: () => request('/api/contacts'),

  // Works for a lead from a search or for a saved contact: both have id, name, phone and niche.
  setStatus: ({ id, name, phone, niche }, status) =>
    request('/api/contacts', {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ id, status, name, phone, niche }),
    }),
};
