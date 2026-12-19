# 🗺️ LeadMapper

> 🇺🇸 [Read in English](README.md)

Ferramenta de prospecção local da **SyncForge**. Busca empresas de Manaus no Google Maps em 20 nichos, confere como cada uma aparece na internet, ordena por oportunidade, escreve a primeira mensagem de WhatsApp (com ou sem IA) e acompanha cada contato até o fechamento, com um dashboard dos resultados.

![Node.js](https://img.shields.io/badge/Node.js-22+-339933?logo=nodedotjs&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-ES_modules-F7DF1E?logo=javascript&logoColor=black)
![HTML5](https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?logo=css3&logoColor=white)
![SerpAPI](https://img.shields.io/badge/SerpAPI-google__maps-2563FF)
![Claude API](https://img.shields.io/badge/Claude_API-opcional-D97757)

![Dashboard com dados de exemplo](docs/dashboard.jpg)
<sub>Capturas de tela com dados de exemplo.</sub>

## 🔁 Como se usa

1. **Prospecção**: escolha um nicho e busque. A lista vem do lead mais quente para o mais frio, com os motivos.
2. **Abordagem**: revise a mensagem pronta (ou reescreva com a IA) e abra o WhatsApp. O lead fica marcado como "mensagem enviada" e sai da lista.
3. **Contatos**: atualize cada contato conforme a conversa anda (respondeu, fechou, descartado).
4. **Dashboard**: acompanhe quantos leads foram contatados, quantos responderam e quantos fecharam, por período e por nicho.

## ✨ Páginas

### Dashboard (página inicial)

Para os últimos 7, 30 ou 90 dias ou todo o período, sempre comparado com o período anterior:

- **Indicadores**: leads encontrados, leads contatados, taxa de resposta, fechados, buscas da SerpAPI e chamadas de IA.
- **Atividade por dia**: leads contatados e respostas por dia, com detalhes ao passar o mouse e visão em tabela.
- **Funil de conversão**: dos leads contatados no período, quantos responderam e quantos fecharam até hoje.
- **Situação dos contatos hoje** e **resultado por nicho**.
- **Histórico de buscas** e **últimas mudanças de status**.

### Prospecção

![Página de Prospecção com dados de exemplo](docs/screenshot.jpg)

1. **Busca por nicho**: 20 nichos em 7 grupos, cada um dividido em especialidades para trazer mais resultados do que uma busca só. Antes de buscar, a página mostra quantas buscas da SerpAPI a pesquisa vai usar.

   | Grupo | Nichos |
   |---|---|
   | Profissionais liberais | Advogados, contadores, arquitetos e designers de interiores |
   | Saúde | Psicólogos, dentistas, nutricionistas, fisioterapeutas |
   | Beleza e bem-estar | Clínicas de estética, salões e barbearias, academias e personal trainers |
   | Serviços técnicos | Empresas de TI, ar-condicionado e refrigeração, oficinas mecânicas, serviços para casa |
   | Imóveis e construção | Imobiliárias e corretores, reformas e construção |
   | Educação | Escolas e cursos, autoescolas |
   | Eventos e pets | Buffets e eventos, pet shops e veterinários |

2. **Verificação do site**, como um cliente faria: sem site, rede social ou link de bio usado como site, site que não abre, não adaptado para celular, marcado como "não seguro" ou sem descrição para o Google.
3. **Score de 0 a 100** com os motivos em linguagem simples. Problemas aumentam o score; telefone, nota boa e muitas avaliações somam pontos.
4. **Primeira mensagem** por nicho, abrindo com o principal problema encontrado. Dá para editar e abrir direto no WhatsApp (só para celulares). Abrir o WhatsApp marca o lead como "mensagem enviada".
5. **IA (Claude API, opcional)**, para cada lead:
   - **Reescrever mensagem**: uma primeira mensagem que cita algo real do negócio (avaliações, site atual, especialidade).
   - **Prévia do site**: uma página HTML de prévia com o nome, os serviços e os botões de contato do negócio. Dá para abrir ou baixar o HTML.
   - **Prompt do site**: o briefing para colar numa ferramenta de IA e construir o site oficial quando o cliente fechar (seções, SEO local, perguntas frequentes e llms.txt, regras da profissão, checklist).
6. **Filtros e exportação**: esconda quem já foi contatado, filtre por score mínimo e exporte a lista em CSV (abre no Excel).

Cada nicho tem o próprio discurso e as regras de publicidade do conselho da profissão (OAB, CFC, CFP, CFO, CRN, CREFITO, CREF, CRECI, CAU, CRMV...). As mensagens padrão e tudo o que a IA escreve seguem essas regras: nada de promessa de resultado nem de depoimentos, números ou preços inventados.

### Contatos

![Página de Contatos com dados de exemplo](docs/contatos.jpg)

Todos que já foram contatados, com o total por status e filtros por status, nicho e nome. Mude o status conforme a conversa anda; voltar um contato para "Novo" devolve ele para a lista de prospecção.

## 🚀 Como rodar

Precisa do **Node.js 22+**. Não há dependências para instalar.

```bash
cp .env.example .env   # depois preencha SERP_API_KEY e SENDER_NAME
npm start              # http://127.0.0.1:3000 (abre no Dashboard)
```

| Variável | Obrigatória | Padrão | Descrição |
|---|---|---|---|
| `SERP_API_KEY` | ✅ | | Chave da SerpAPI, para as buscas e as avaliações |
| `SENDER_NAME` | | `Davi` | Nome usado na primeira mensagem |
| `ANTHROPIC_API_KEY` | | | Chave da Claude API; sem ela os botões de IA somem e o resto funciona igual |
| `AI_MODEL` | | `claude-haiku-5-5` | Modelo para mensagens e prompts do site |
| `AI_PREVIEW_MODEL` | | `claude-sonnet-5-5` | Modelo para as prévias |
| `CITY` | | `Manaus AM` | Adicionado a todas as buscas |
| `MAPS_COORDS` | | `-3.1190,-60.0217` | Centro do mapa da busca |
| `PORT` / `HOST` | | `3000` / `127.0.0.1` | Endereço do servidor |

```bash
npm run dev   # reinicia ao salvar arquivos
npm test      # node:test, sem precisar de internet
```

A barra lateral mostra se as chaves da SerpAPI e da Claude API estão configuradas.

## 💸 Custos

| O quê | Gasta |
|---|---|
| Cada especialidade × página buscada | 1 busca da SerpAPI ("todas as especialidades" de um nicho com 1 página: de 3 a 5 buscas) |
| Primeira ação de IA em um lead | 1 busca da SerpAPI, para ler as avaliações (guardadas até o servidor reiniciar) |
| Cada botão de IA | 1 chamada da Claude API, cobrada pela Anthropic por uso (separada dos planos do app do Claude) |

O Dashboard mostra quantas buscas da SerpAPI e chamadas de IA foram usadas em cada período.

## 💾 Dados

Tudo fica salvo em `data/` (ignorada pelo git), na máquina que roda o servidor:

| Arquivo | O que guarda |
|---|---|
| `data/contacts.json` | Status atual de cada lead contatado |
| `data/events.jsonl` | Histórico: buscas, mudanças de status, chamadas de IA e buscas de avaliações, um por linha. O Dashboard é calculado a partir dele |
| `data/previews/` | Prévias de site geradas pela IA |

Se várias pessoas forem prospectar, usem uma instância só ou compartilhem a pasta `data/`, para todo mundo ver os mesmos contatos e ninguém mandar mensagem duas vezes para a mesma empresa. Contatos salvos antes do histórico existir contam pela data da última atualização.

## 🧱 Estrutura

```
server.js              ponto de entrada
src/
  config.js            .env e configurações
  server.js            servidor HTTP: arquivos estáticos + API JSON
  leads.js             busca → remove duplicados → confere site → score
  serpapi.js           busca no Google Maps e avaliações pela SerpAPI
  site-check.js        verificação dos sites
  score.js             score e motivos
  contacts.js          status dos contatos (data/contacts.json)
  events.js            histórico (data/events.jsonl)
  dashboard.js         números do Dashboard, calculados a partir do histórico
  ai/
    claude.js          cliente da Claude API (Messages)
    lead-context.js    valida o lead e organiza os dados públicos dele
    prompts.js         prompts da mensagem, da prévia e do briefing do site
    previews.js        salva as prévias e serve sem scripts
    index.js           as três tarefas de IA
public/
  index.html           casca: menu lateral e área da página
  shared/
    base.css           cores, campos, botões, menu lateral e cards
    router.js          carrega um módulo por página (#dashboard, #prospeccao, #contatos)
    api.js             chamadas à API
    niches.js          nichos, especialidades, discursos, regras e status (compartilhado com o servidor)
    dom.js             listas de nichos agrupadas para os campos de seleção
    message.js         primeira mensagem e link do WhatsApp (compartilhado com os testes)
    csv.js             exportação CSV
  modules/
    dashboard/         dashboard.html, dashboard.css, dashboard.js
    prospeccao/        prospeccao.html, prospeccao.css, prospeccao.js
    contatos/          contatos.html, contatos.css, contatos.js
test/                  testes com node:test
docs/                  capturas de tela deste README
```

### Como criar uma página nova

Crie `public/modules/<nome>/` com `<nome>.html`, `<nome>.css` e `<nome>.js`, adicione `<nome>` em `MODULES` no `shared/router.js` e um link na barra lateral do `index.html`. O JS exporta `mount(root, { config })` e pode devolver uma função de limpeza. Comece cada regra do CSS do módulo pela classe raiz dele (ex.: `.contatos`), para o estilo de uma página não vazar para outra.

### Como adicionar um nicho

Adicione um item em `NICHES` no `public/shared/niches.js` com `id`, `group`, `label`, pelo menos duas `specialties`, o `pitch` (o meio da primeira mensagem) e as `rules` da profissão. Os testes conferem se todo nicho está completo.

### API

| Método | Rota | Descrição |
|---|---|---|
| `GET` | `/api/config` | Nichos, status e se as chaves da SerpAPI e da Claude API estão configuradas |
| `GET` | `/api/leads?niche=&specialty=&pages=` | Faz a busca (`specialty=all` para todas, `pages` de 1 a 3) |
| `GET` | `/api/contacts` | Status de contato salvos |
| `PUT` | `/api/contacts` | `{ id, status, name, phone, niche }`; o status `novo` apaga o registro |
| `GET` | `/api/dashboard?days=` | Dados do dashboard para 7, 30 ou 90 dias (qualquer outro valor: todo o período) |
| `POST` | `/api/ai/message` | `{ lead }` → `{ text }` |
| `POST` | `/api/ai/preview` | `{ lead }` → `{ url }` |
| `POST` | `/api/ai/site-prompt` | `{ lead }` → `{ text }` |
| `GET` | `/previews/<arquivo>.html` | Prévia gerada, servida com uma CSP que bloqueia scripts e formulários |

## 📝 Observações

- Para mandar uma prévia de site ao lead, publique antes o HTML baixado em algum lugar público: as prévias ficam só na máquina do servidor.
- A verificação do site lê só a primeira página de cada site, com limite de 6 segundos.
- As regras das profissões em `niches.js` são um guia, não orientação jurídica. Na dúvida, confira as regras atuais de cada conselho.
