const COLUMNS = [
  ['Nome', (lead) => lead.name],
  ['Especialidade', (lead) => lead.specialty],
  ['Score', (lead) => lead.score],
  ['Motivos', (lead) => lead.reasons.map((reason) => reason.text).join(' | ')],
  ['Telefone', (lead) => lead.phone],
  ['WhatsApp', (lead) => (lead.whatsapp ? 'sim' : 'não')],
  ['Site', (lead) => lead.website],
  ['Endereço', (lead) => lead.address],
  ['Nota', (lead) => lead.rating || ''],
  ['Avaliações', (lead) => lead.reviews],
  ['Status', (lead) => lead.contact?.status ?? 'novo'],
  ['Maps', (lead) => lead.mapsUrl],
];

function cell(value) {
  const text = String(value ?? '');
  return /[";\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

// Semicolon-separated so Excel in Portuguese opens it in columns.
export function toCsv(leads) {
  const header = COLUMNS.map(([title]) => title).join(';');
  const rows = leads.map((lead) => COLUMNS.map(([, read]) => cell(read(lead))).join(';'));
  return [header, ...rows].join('\n');
}
