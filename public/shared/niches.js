// Shared by the server (search and AI prompts) and the browser (filters and messages).
// `rules` are the advertising limits of each profession, applied to everything the AI writes.

export const NICHES = [
  {
    id: 'advogados',
    label: 'Advogados',
    specialties: [
      'advogado trabalhista',
      'advogado de família',
      'advogado previdenciário',
      'advogado criminalista',
      'escritório de advocacia',
    ],
    pitch:
      'Hoje muita gente pesquisa "advogado em Manaus" no Google, e até pergunta para IAs, antes de escolher um escritório. ' +
      'A gente ajuda escritórios a serem encontrados ali, com uma página profissional e dentro das normas da OAB.',
    rules:
      'Publicidade da advocacia (OAB): tom informativo e sóbrio; sem promessa de resultado; sem preços ou honorários; ' +
      'sem "o melhor", comparações ou chamadas para captar clientes; sem depoimentos de clientes; ' +
      'mostrar o número de inscrição na OAB ("OAB/AM nº a preencher" se não estiver nos dados).',
  },
  {
    id: 'contadores',
    label: 'Contadores',
    specialties: ['escritório de contabilidade', 'contador para MEI', 'assessoria contábil'],
    pitch:
      'Hoje quem abre empresa ou é MEI pesquisa "contador em Manaus" no Google antes de escolher. ' +
      'A gente ajuda escritórios de contabilidade a serem encontrados ali, com uma página profissional e o perfil do Google bem organizado.',
    rules:
      'Ética contábil (CFC): mostrar o registro no CRC ("CRC/AM a preencher" se não estiver nos dados); ' +
      'sem promessa de pagar menos imposto ou de resultado financeiro.',
  },
  {
    id: 'psicologos',
    label: 'Psicólogos',
    specialties: ['psicólogo', 'clínica de psicologia', 'terapia online'],
    pitch:
      'Hoje muita gente pesquisa "psicólogo em Manaus" ou terapia online no Google antes de agendar. ' +
      'A gente ajuda psicólogos a serem encontrados ali, com uma página profissional e dentro das normas do CFP.',
    rules:
      'Publicidade em psicologia (CFP): mostrar o número do CRP ("CRP a preencher" se não estiver nos dados); ' +
      'sem promessa de cura ou de resultado; sem depoimentos de pacientes; tom acolhedor e sóbrio.',
  },
  {
    id: 'ti',
    label: 'Empresas de TI',
    specialties: [
      'suporte de TI para empresas',
      'assistência técnica de informática',
      'instalação de câmeras de segurança',
      'redes e cabeamento estruturado',
    ],
    pitch:
      'Quando o computador, a rede ou as câmeras dão problema, a empresa pesquisa no Google e liga para quem aparece. ' +
      'A gente ajuda empresas de TI a serem encontradas ali, com uma página profissional e o perfil do Google bem organizado.',
    rules: 'Sem prometer prazos de atendimento, garantias ou certificações que não estejam nos dados.',
  },
];

export function findNiche(id) {
  return NICHES.find((niche) => niche.id === id) ?? null;
}

export const STATUSES = [
  { id: 'novo', label: 'Novo' },
  { id: 'enviado', label: 'Mensagem enviada' },
  { id: 'respondeu', label: 'Respondeu' },
  { id: 'fechou', label: 'Fechou' },
  { id: 'descartado', label: 'Descartado' },
];
