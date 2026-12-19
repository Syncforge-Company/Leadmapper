// Builds the first WhatsApp message for a lead. Pure functions, shared with tests.

const HOOKS = {
  none: (name) => `Procurei ${name} no Google e encontrei o perfil no Maps, mas não um site de vocês.`,
  social: (name) => `Vi que o site de ${name} no Google leva para uma rede social, e não para um site próprio.`,
  unreachable: (name) => `Tentei abrir o site de ${name} pelo Google e ele não carregou.`,
  noViewport: (name) => `Abri o site de ${name} pelo celular e ele não está adaptado para tela pequena.`,
  noHttps: (name) => `Vi que o site de ${name} aparece como "não seguro" no navegador.`,
};

const DEFAULT_HOOK = (name) => `Dei uma olhada em como ${name} aparece no Google.`;

export function buildMessage(lead, niche, senderName) {
  const mainReason = lead.reasons?.[0]?.key;
  const hook = (HOOKS[mainReason] ?? DEFAULT_HOOK)(lead.name);

  return [
    `Oi, tudo bem? Aqui é o ${senderName}, da SyncForge, empresa de tecnologia aqui de Manaus.`,
    `${hook} ${niche.pitch}`,
    `Temos pacotes a partir de R$ 349. Posso te mostrar como ficaria para ${lead.name}?`,
  ].join('\n\n');
}

export function whatsappLink(lead, text) {
  if (!lead.whatsapp) return null;
  return `https://wa.me/${lead.whatsapp}?text=${encodeURIComponent(text)}`;
}
