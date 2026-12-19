// Turns a lead sent by the browser into clean, bounded data for the prompts.

import { findNiche } from '../../public/shared/niches.js';

const text = (value, max = 300) => String(value ?? '').trim().slice(0, max);

export function readLead(input) {
  const niche = findNiche(input?.niche);
  if (!input?.id || !niche) throw new Error('Lead inválido: busque de novo e tente outra vez');

  return {
    niche,
    lead: {
      id: text(input.id, 200),
      dataId: text(input.dataId, 200),
      name: text(input.name, 150),
      specialty: niche.specialties.includes(input.specialty) ? input.specialty : niche.label,
      category: text(input.category, 100),
      address: text(input.address, 200),
      phone: text(input.phone, 40),
      whatsapp: /^\d{12,13}$/.test(input.whatsapp ?? '') ? input.whatsapp : null,
      website: text(input.website, 300),
      mapsUrl: /^https:\/\/www\.google\.com\/maps\/[\w/?=:.%-]+$/.test(input.mapsUrl ?? '') ? input.mapsUrl : '',
      rating: Number(input.rating) || 0,
      reviews: Number(input.reviews) || 0,
      site: {
        status: text(input.site?.status, 20),
        title: text(input.site?.title, 200),
        excerpt: text(input.site?.excerpt, 1500),
      },
      reasons: (input.reasons ?? []).slice(0, 6).map((reason) => ({ key: text(reason.key, 30), text: text(reason.text, 120) })),
    },
  };
}

// Everything the business shows publicly, wrapped in a tag the prompts tell Claude to read as data only.
export function describeLead(lead, reviews) {
  const lines = [
    `Nome: ${lead.name}`,
    `Área: ${lead.specialty}${lead.category ? ` (categoria no Google: ${lead.category})` : ''}`,
    `Endereço: ${lead.address || 'não informado'}`,
    `Telefone: ${lead.phone || 'não informado'}`,
    `Nota no Google: ${lead.rating ? `${lead.rating} com ${lead.reviews} avaliações` : 'sem avaliações'}`,
    `Site atual: ${lead.website || 'não tem'}`,
    `Problemas encontrados: ${lead.reasons.map((reason) => reason.text).join('; ') || 'nenhum'}`,
  ];

  if (lead.site.title || lead.site.excerpt) {
    lines.push(`Título do site atual: ${lead.site.title}`, `Texto do site atual: ${lead.site.excerpt}`);
  }
  if (reviews.length) {
    lines.push('Avaliações de clientes:', ...reviews.map((review) => `- (${review.rating}★) ${review.text}`));
  }

  return `<dados_do_negocio>\n${lines.join('\n')}\n</dados_do_negocio>`;
}
