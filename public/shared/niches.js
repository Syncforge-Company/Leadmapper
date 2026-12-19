// Shared by the server (search and AI prompts) and the browser (filters and messages).
// `rules` are the advertising limits of each profession, applied to everything the AI writes.
// `group` only organizes the niche lists in the interface.

export const NICHES = [
  {
    id: 'advogados',
    group: 'Profissionais liberais',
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
    group: 'Profissionais liberais',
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
    id: 'arquitetos',
    group: 'Profissionais liberais',
    label: 'Arquitetos e designers de interiores',
    specialties: [
      'escritório de arquitetura',
      'arquiteto',
      'design de interiores',
    ],
    pitch:
      'Hoje quem vai construir ou reformar pesquisa "arquiteto em Manaus" no Google e olha os projetos antes de chamar. A gente ajuda escritórios de arquitetura a serem encontrados ali, com uma página profissional que mostra o trabalho.',
    rules:
      'Ética do CAU: mostrar o registro no CAU ("CAU a preencher" se não estiver nos dados); sem preços; mostrar só projetos do próprio escritório.',
  },
  {
    id: 'psicologos',
    group: 'Saúde',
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
    id: 'dentistas',
    group: 'Saúde',
    label: 'Dentistas',
    specialties: [
      'dentista',
      'clínica odontológica',
      'ortodontista',
      'implante dentário',
    ],
    pitch:
      'Hoje muita gente pesquisa "dentista em Manaus" no Google antes de marcar uma consulta. A gente ajuda clínicas odontológicas a serem encontradas ali, com uma página profissional e dentro das normas do CFO.',
    rules:
      'Publicidade odontológica (CFO): mostrar o CRO do responsável ("CRO a preencher" se não estiver nos dados); sem preços, promoções ou parcelamento; sem fotos de antes e depois; sem promessa de resultado; sem "o melhor".',
  },
  {
    id: 'nutricionistas',
    group: 'Saúde',
    label: 'Nutricionistas',
    specialties: [
      'nutricionista',
      'nutricionista esportivo',
      'consultório de nutrição',
    ],
    pitch:
      'Hoje muita gente pesquisa "nutricionista em Manaus" no Google antes de agendar. A gente ajuda nutricionistas a serem encontrados ali, com uma página profissional e dentro das normas do CFN.',
    rules:
      'Publicidade em nutrição (CFN): mostrar o CRN ("CRN a preencher" se não estiver nos dados); sem promessa de emagrecimento ou de resultado; sem antes e depois; sem indicar marcas de produtos.',
  },
  {
    id: 'fisioterapeutas',
    group: 'Saúde',
    label: 'Fisioterapeutas',
    specialties: [
      'fisioterapeuta',
      'clínica de fisioterapia',
      'pilates clínico',
      'RPG fisioterapia',
    ],
    pitch:
      'Hoje quem sente dor ou precisa de reabilitação pesquisa "fisioterapia em Manaus" no Google antes de agendar. A gente ajuda clínicas de fisioterapia a serem encontradas ali, com uma página profissional e dentro das normas do COFFITO.',
    rules:
      'Publicidade em fisioterapia (COFFITO): mostrar o CREFITO ("CREFITO a preencher" se não estiver nos dados); sem promessa de cura ou de resultado; sem preços promocionais.',
  },
  {
    id: 'estetica',
    group: 'Beleza e bem-estar',
    label: 'Clínicas de estética',
    specialties: [
      'clínica de estética',
      'design de sobrancelhas',
      'depilação a laser',
      'limpeza de pele',
    ],
    pitch:
      'Hoje quem quer um procedimento pesquisa "clínica de estética em Manaus" no Google e compara antes de agendar. A gente ajuda clínicas de estética a serem encontradas ali, com uma página profissional e o perfil do Google bem organizado.',
    rules:
      'Sem promessa de resultado; sem fotos de antes e depois; procedimentos só como estão nos dados, sem sugerir procedimentos invasivos.',
  },
  {
    id: 'saloes',
    group: 'Beleza e bem-estar',
    label: 'Salões e barbearias',
    specialties: [
      'salão de beleza',
      'barbearia',
      'manicure e pedicure',
      'cabeleireiro',
    ],
    pitch:
      'Hoje muita gente procura "barbearia perto de mim" ou "salão em Manaus" no Google e já chama no WhatsApp. A gente ajuda salões e barbearias a serem encontrados ali, com uma página profissional e o perfil do Google bem organizado.',
    rules:
      'Sem preços ou promoções que não estejam nos dados.',
  },
  {
    id: 'academias',
    group: 'Beleza e bem-estar',
    label: 'Academias e personal trainers',
    specialties: [
      'academia',
      'personal trainer',
      'studio de pilates',
      'crossfit',
    ],
    pitch:
      'Hoje quem quer começar a treinar pesquisa "academia em Manaus" ou "personal trainer" no Google antes de visitar. A gente ajuda academias e personal trainers a serem encontrados ali, com uma página profissional e o perfil do Google bem organizado.',
    rules:
      'Mostrar o CREF dos profissionais quando houver ("CREF a preencher" se não estiver nos dados); sem promessa de emagrecimento ou de resultado em prazo.',
  },
  {
    id: 'ti',
    group: 'Serviços técnicos',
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
  {
    id: 'climatizacao',
    group: 'Serviços técnicos',
    label: 'Ar-condicionado e refrigeração',
    specialties: [
      'conserto de ar-condicionado',
      'instalação de ar-condicionado',
      'limpeza de ar-condicionado',
      'refrigeração',
    ],
    pitch:
      'Quando o ar-condicionado para, a pessoa pesquisa no Google e liga para quem aparece primeiro na lista. A gente ajuda empresas de climatização a serem encontradas ali, com uma página profissional e o perfil do Google bem organizado.',
    rules:
      'Sem prometer prazos de atendimento, garantias ou preços que não estejam nos dados.',
  },
  {
    id: 'oficinas',
    group: 'Serviços técnicos',
    label: 'Oficinas mecânicas',
    specialties: [
      'oficina mecânica',
      'auto elétrica',
      'funilaria e pintura',
      'troca de óleo',
    ],
    pitch:
      'Quando o carro dá problema, o motorista pesquisa "oficina mecânica perto de mim" no Google e olha as avaliações. A gente ajuda oficinas a serem encontradas ali, com uma página profissional e o perfil do Google bem organizado.',
    rules:
      'Sem prometer prazos, garantias ou preços que não estejam nos dados.',
  },
  {
    id: 'servicos-casa',
    group: 'Serviços técnicos',
    label: 'Serviços para casa',
    specialties: [
      'eletricista',
      'encanador',
      'chaveiro',
      'desentupidora',
    ],
    pitch:
      'Quando surge um problema em casa, a pessoa pesquisa no Google e chama quem aparece com telefone e boas avaliações. A gente ajuda profissionais de serviços para casa a serem encontrados ali, com uma página profissional e o perfil do Google bem organizado.',
    rules:
      'Sem prometer prazos de atendimento, garantias ou preços que não estejam nos dados.',
  },
  {
    id: 'imobiliarias',
    group: 'Imóveis e construção',
    label: 'Imobiliárias e corretores',
    specialties: [
      'imobiliária',
      'corretor de imóveis',
      'administração de imóveis',
    ],
    pitch:
      'Hoje quem vai comprar ou alugar pesquisa "imobiliária em Manaus" no Google antes de escolher com quem falar. A gente ajuda imobiliárias e corretores a serem encontrados ali, com uma página profissional e o perfil do Google bem organizado.',
    rules:
      'Publicidade imobiliária (COFECI): mostrar o CRECI ("CRECI a preencher" se não estiver nos dados); sem anunciar imóveis, preços ou condições que não estejam nos dados.',
  },
  {
    id: 'reformas',
    group: 'Imóveis e construção',
    label: 'Reformas e construção',
    specialties: [
      'empresa de reformas',
      'empreiteira',
      'gesso e drywall',
      'pintor residencial',
    ],
    pitch:
      'Hoje quem vai reformar pesquisa no Google e olha fotos e avaliações antes de pedir orçamento. A gente ajuda empresas de reforma a serem encontradas ali, com uma página profissional e o perfil do Google bem organizado.',
    rules:
      'Sem prometer prazos, garantias ou preços que não estejam nos dados; mostrar só obras da própria empresa.',
  },
  {
    id: 'cursos',
    group: 'Educação',
    label: 'Escolas e cursos',
    specialties: [
      'escola de idiomas',
      'aulas de reforço',
      'curso profissionalizante',
      'escola de música',
    ],
    pitch:
      'Hoje os pais e os alunos pesquisam "curso em Manaus" no Google e comparam antes de se matricular. A gente ajuda escolas e cursos a serem encontrados ali, com uma página profissional e o perfil do Google bem organizado.',
    rules:
      'Sem prometer aprovação, emprego ou resultado; sem preços que não estejam nos dados.',
  },
  {
    id: 'autoescolas',
    group: 'Educação',
    label: 'Autoescolas',
    specialties: [
      'autoescola',
      'aulas de direção',
      'primeira habilitação',
    ],
    pitch:
      'Hoje quem vai tirar a habilitação pesquisa "autoescola em Manaus" no Google e compara antes de se matricular. A gente ajuda autoescolas a serem encontradas ali, com uma página profissional e o perfil do Google bem organizado.',
    rules:
      'Sem prometer aprovação no exame; sem preços ou condições que não estejam nos dados.',
  },
  {
    id: 'eventos',
    group: 'Eventos e pets',
    label: 'Buffets e eventos',
    specialties: [
      'buffet infantil',
      'espaço para festas',
      'fotógrafo de eventos',
      'decoração de festas',
    ],
    pitch:
      'Hoje quem vai fazer uma festa pesquisa no Google e no Instagram e compara antes de pedir orçamento. A gente ajuda buffets e fornecedores de eventos a serem encontrados ali, com uma página profissional e o perfil do Google bem organizado.',
    rules:
      'Sem preços, pacotes ou datas disponíveis que não estejam nos dados.',
  },
  {
    id: 'pets',
    group: 'Eventos e pets',
    label: 'Pet shops e veterinários',
    specialties: [
      'pet shop',
      'clínica veterinária',
      'banho e tosa',
      'hotel para cachorro',
    ],
    pitch:
      'Hoje quem tem pet pesquisa "pet shop perto de mim" ou "veterinário em Manaus" no Google antes de levar. A gente ajuda pet shops e clínicas veterinárias a serem encontrados ali, com uma página profissional e o perfil do Google bem organizado.',
    rules:
      'Em clínicas veterinárias, mostrar o CRMV do responsável ("CRMV a preencher" se não estiver nos dados); sem promessa de cura; sem preços que não estejam nos dados.',
  },
];

/** Niches grouped for <optgroup> lists, in the order above. */
export function nicheGroups() {
  const groups = new Map();
  for (const niche of NICHES) {
    if (!groups.has(niche.group)) groups.set(niche.group, []);
    groups.get(niche.group).push(niche);
  }
  return [...groups].map(([label, niches]) => ({ label, niches }));
}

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
