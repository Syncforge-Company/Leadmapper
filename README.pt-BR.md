# 🗺️ LeadMapper

> 🇺🇸 [Read in English](README.md)

Ferramenta de prospecção local da **SyncForge**. Busca empresas de Manaus no Google Maps por nicho, confere como cada uma aparece na internet, ordena por oportunidade e escreve a primeira mensagem de WhatsApp para cada lead.

![Node.js](https://img.shields.io/badge/Node.js-22+-339933?logo=nodedotjs&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-ES_modules-F7DF1E?logo=javascript&logoColor=black)
![HTML5](https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?logo=css3&logoColor=white)
![SerpAPI](https://img.shields.io/badge/SerpAPI-google__maps-2563FF)

![LeadMapper com dados de exemplo](docs/screenshot.jpg)
<sub>Captura de tela com dados de exemplo.</sub>

## ✨ O que ele faz

1. **Busca por nicho**: 20 nichos em 7 grupos (profissionais liberais, saúde, beleza e bem-estar, serviços técnicos, imóveis e construção, educação, eventos e pets), cada um dividido em especialidades (ex.: "advogado trabalhista", "contador para MEI") para trazer mais resultados do que uma busca só. Cada nicho tem o próprio discurso de mensagem e as regras de publicidade do conselho da profissão (OAB, CFC, CFP, CFO, CRN, CREFITO, CRECI, CAU, CRMV...).
2. **Confere o site** como um cliente faria: sem site, rede social ou link de bio usado como site, site que não abre, não adaptado para celular, marcado como "não seguro" ou sem descrição para o Google.
3. **Dá um score de 0 a 100** com os motivos em linguagem simples. Problemas aumentam o score; telefone, nota boa e muitas avaliações somam pontos.
4. **Escreve a primeira mensagem** por nicho, abrindo com o principal problema encontrado. Dá para editar a mensagem e abrir direto no WhatsApp (só para celulares).
5. **Controla os contatos**: cada lead tem um status (novo, mensagem enviada, respondeu, fechou, descartado). Quem já foi contatado fica escondido por padrão, para ninguém mandar mensagem duas vezes para a mesma empresa. Abrir o WhatsApp marca o lead como "mensagem enviada".
6. **Exporta CSV** da lista atual (separado por ponto e vírgula, abre no Excel).
7. **IA (Claude API)**, para cada lead:
   - **Reescrever mensagem**: uma primeira mensagem que cita algo real do negócio (avaliações, site atual, especialidade).
   - **Prévia do site**: uma página HTML de prévia com o nome, os serviços e os botões de contato do negócio, salva em `data/previews/`. Abra ou baixe o HTML para publicar e mandar o link.
   - **Prompt do site**: o briefing para colar numa ferramenta de IA e construir o site oficial quando o cliente fechar (seções, SEO local, perguntas frequentes e llms.txt, regras da profissão, checklist).

   A IA usa só dados públicos do negócio e segue as regras de publicidade de cada profissão (OAB, CFC, CFP). Ela nunca inventa depoimentos, números ou preços.
8. **Página de Contatos**: todos que já foram contatados, com o total por status e filtros por status, nicho e nome. Voltar um contato para "Novo" devolve ele para a lista de prospecção.
9. **Dashboard** (página inicial): para os últimos 7, 30 ou 90 dias ou todo o período, comparado com o período anterior:
   - indicadores: leads encontrados, leads contatados, taxa de resposta, fechados, buscas da SerpAPI e chamadas de IA;
   - gráfico de atividade por dia (contatados e respostas), com visão em tabela;
   - funil de conversão, situação atual dos contatos e resultado por nicho;
   - histórico de buscas e últimas mudanças de status.

   Cada busca, mudança de status e chamada de IA fica salva em `data/events.jsonl`. Contatos salvos antes desse histórico existir contam pela data da última atualização.

![Dashboard com dados de exemplo](docs/dashboard.jpg)

![Página de Contatos com dados de exemplo](docs/contatos.jpg)

## 🚀 Como rodar

Precisa do **Node.js 22+**. Não há dependências para instalar.

```bash
cp .env.example .env   # depois preencha SERP_API_KEY e SENDER_NAME
npm start              # http://127.0.0.1:3000
```

| Variável | Obrigatória | Padrão | Descrição |
|---|---|---|---|
| `SERP_API_KEY` | ✅ | | Chave da SerpAPI |
| `SENDER_NAME` | | `Davi` | Nome usado na primeira mensagem |
| `CITY` | | `Manaus AM` | Adicionado a todas as buscas |
| `MAPS_COORDS` | | `-3.1190,-60.0217` | Centro do mapa da busca |
| `ANTHROPIC_API_KEY` | | | Chave da Claude API; sem ela os botões de IA ficam escondidos |
| `AI_MODEL` | | `claude-haiku-5-5` | Modelo para mensagens e prompts do site |
| `AI_PREVIEW_MODEL` | | `claude-sonnet-5-5` | Modelo para as prévias |
| `PORT` / `HOST` | | `3000` / `127.0.0.1` | Endereço do servidor |

```bash
npm run dev   # reinicia ao salvar arquivos
npm test      # node:test, sem precisar de internet
```

## 💸 Uso da SerpAPI

Cada especialidade × página é uma busca da SerpAPI. O app mostra quantas buscas a pesquisa vai usar antes de você clicar em **Buscar leads**. Buscar "todas as especialidades" de um nicho com 1 página usa de 3 a 5 buscas.

## 🤖 Uso da Claude API

Cada botão de IA é uma chamada à Claude API, cobrada pela Anthropic por uso (separada dos planos do app do Claude). A primeira ação de IA em um lead também busca até cinco avaliações do Google, o que gasta mais uma busca da SerpAPI; as avaliações ficam guardadas até o servidor reiniciar.

## 🧱 Estrutura

```
server.js              ponto de entrada
src/
  config.js            .env e configurações
  server.js            servidor HTTP: arquivos estáticos + API JSON
  leads.js             busca → remove duplicados → confere site → score
  serpapi.js           busca no Google Maps pela SerpAPI
  site-check.js        verificação dos sites
  score.js             score e motivos
  contacts.js          status dos contatos em data/contacts.json
  events.js            histórico de buscas, mudanças de status e chamadas de IA (data/events.jsonl)
  dashboard.js         números da página Dashboard, calculados a partir do histórico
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
    dom.js             listas de nichos agrupadas para os campos de seleção
    api.js             chamadas à API
    niches.js          nichos, especialidades e status (compartilhado com o servidor)
    message.js         primeira mensagem e link do WhatsApp (compartilhado com os testes)
    csv.js             exportação CSV
  modules/
    dashboard/         dashboard.html, dashboard.css, dashboard.js
    prospeccao/        prospeccao.html, prospeccao.css, prospeccao.js
    contatos/          contatos.html, contatos.css, contatos.js
test/                  testes com node:test
```

### Como criar uma página nova

Crie `public/modules/<nome>/` com `<nome>.html`, `<nome>.css` e `<nome>.js`, adicione `<nome>` em `MODULES` no `shared/router.js` e um link no menu do `index.html`. O JS exporta `mount(root, { config })` e pode devolver uma função de limpeza. Comece cada regra do CSS do módulo pela classe raiz dele (ex.: `.contatos`), para o estilo de uma página não vazar para outra.

### API

| Método | Rota | Descrição |
|---|---|---|
| `GET` | `/api/config` | Nichos, status e se a chave está configurada |
| `GET` | `/api/leads?niche=&specialty=&pages=` | Faz a busca (`specialty=all` para todas, `pages` de 1 a 3) |
| `GET` | `/api/contacts` | Status de contato salvos |
| `GET` | `/api/dashboard?days=` | Dados do dashboard para 7, 30 ou 90 dias (qualquer outro valor: todo o período) |
| `PUT` | `/api/contacts` | `{ id, status, name, phone, niche }`; o status `novo` apaga o registro |
| `POST` | `/api/ai/message` | `{ lead }` → `{ text }` |
| `POST` | `/api/ai/preview` | `{ lead }` → `{ url }` |
| `POST` | `/api/ai/site-prompt` | `{ lead }` → `{ text }` |
| `GET` | `/previews/<arquivo>.html` | Prévia gerada, servida com uma CSP que bloqueia scripts e formulários |

## 📝 Observações

- Os status de contato ficam em `data/contacts.json`, na máquina que roda o servidor. Se várias pessoas forem prospectar, usem uma instância só ou compartilhem esse arquivo.
- As prévias ficam em `data/previews/`, na máquina que roda o servidor. Para mandar uma para o lead, publique antes o HTML baixado em algum lugar público.
- A verificação do site lê só a primeira página de cada site, com limite de 6 segundos.
- As mensagens nunca prometem resultado. Páginas de advogados e psicólogos precisam seguir as regras de publicidade da OAB e do CFP.
