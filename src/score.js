// Turns what we know about a lead into a 0-100 score and the reasons behind it.
// Problems come first (they are the opening of the message); strengths only add points.

const PROBLEMS = {
  none: { points: 45, text: 'Não tem site, só o perfil no Google' },
  social: { points: 40, text: 'Usa rede social ou link de bio como site' },
  unreachable: { points: 35, text: 'O site não abriu' },
  noViewport: { points: 15, text: 'Site não adaptado para celular' },
  noHttps: { points: 15, text: 'Site aparece como "não seguro"' },
  noDescription: { points: 10, text: 'Site sem descrição para o Google' },
  incompleteProfile: { points: 5, text: 'Perfil no Maps sem horário ou descrição' },
};

const STRENGTHS = {
  hasPhone: { points: 10, text: 'Tem telefone' },
  goodRating: { points: 10, text: 'Boa nota no Google' },
  established: { points: 10, text: 'Muitas avaliações' },
};

function siteProblems(site) {
  if (site.status !== 'ok') return [site.status];

  return [
    !site.hasViewport && 'noViewport',
    !site.https && 'noHttps',
    !site.hasDescription && 'noDescription',
  ].filter(Boolean);
}

export function scoreLead({ site, phone, rating, reviews, hasHours, hasDescription }) {
  const problems = siteProblems(site);
  if (!hasHours || !hasDescription) problems.push('incompleteProfile');

  const strengths = [
    phone && 'hasPhone',
    rating >= 4.3 && 'goodRating',
    reviews >= 20 && 'established',
  ].filter(Boolean);

  const points =
    problems.reduce((sum, key) => sum + PROBLEMS[key].points, 0) +
    strengths.reduce((sum, key) => sum + STRENGTHS[key].points, 0);

  return {
    score: Math.min(100, points),
    reasons: problems
      .sort((a, b) => PROBLEMS[b].points - PROBLEMS[a].points)
      .map((key) => ({ key, text: PROBLEMS[key].text })),
    strengths: strengths.map((key) => ({ key, text: STRENGTHS[key].text })),
  };
}
