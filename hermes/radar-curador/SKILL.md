---
id: radar-curador
name: radar-curador
description: "Agente curador de noticias de IA para a comunidade Dominando AutoIA. Executa a cada 6h via cron. Scrape GitHub (repos trending de IA), Twitter/X (feed do Jonathan via x-timeline-scraper), Product Hunt (API GraphQL, tags AI/ML). Filtra, resume em PT-BR, categoriza, atribui score de relevancia e insere no banco via MCP supabase-comunidade."
version: 1.0.0
license: MIT
author: Jonathan Renan
tags:
  - Radar
  - Curadoria
  - IA
  - GitHub
  - Twitter
  - Product Hunt
  - Cron
mcpDeps:
  - supabase-comunidade
  - github
---

# Skill: radar-curador

Agente curador automatico de noticias de IA para a comunidade Dominando AutoIA.

## Execucao

- **Frequencia:** Cron a cada 6 horas (4x/dia)
- **Trigger:** Cron do ForgeClaw spawna agente com esta skill
- **Destino:** Posts inseridos na tabela `radar_posts` via MCP `supabase-comunidade`

## Fluxo do Agente

### Passo 1: Coletar de 3 Fontes

#### 1A. GitHub — Repos Relevantes

Usar o MCP `github` (search repositories) com as seguintes queries:

```
Queries (uma por vez, sorted by stars desc, created nos ultimos 3 dias):
- "claude-code" — stars>100
- "mcp-server" — stars>100
- "ai-agent" — stars>100
- "vibe-coding" — stars>50
- "llm-tool" — stars>100
```

Para cada repo, extrair: `full_name`, `html_url`, `description`, `stargazers_count`, `language`, `topics`, `owner.login`.

Filtros: ignorar repos sem descricao. Ignorar repos com < 50 stars.

#### 1B. Twitter/X — Feed do Jonathan

Usar a skill `x-timeline-scraper` para coletar os ultimos tweets do feed autenticado do Jonathan. O feed ja e curado (Jonathan segue contas de IA, Claude Code, ferramentas dev).

Extrair tweets das ultimas 6 horas. Para cada tweet relevante a IA/automacao:
- `text` (conteudo do tweet)
- `user.screen_name` (autor)
- `url` (link do tweet)
- URLs mencionados no tweet (links para repos, artigos, lancamentos)

Filtros: ignorar retweets puros sem contexto. Ignorar tweets sobre assuntos nao-IA (politica, esporte, etc).

**NOTA:** Se x-timeline-scraper nao estiver disponivel, pular esta fonte e logar warning. A skill deve funcionar com 2 de 3 fontes.

#### 1C. Product Hunt — Posts de IA

Usar web_fetch para chamar a API GraphQL do Product Hunt:

```
Endpoint: https://api.producthunt.com/v2/api/graphql
Headers:
  Authorization: Bearer ${PRODUCTHUNT_ACCESS_TOKEN}
  Content-Type: application/json

Query GraphQL:
{
  posts(order: VOTES, postedAfter: "<ISO 3 dias atras>", topic: "artificial-intelligence") {
    edges {
      node {
        id
        name
        tagline
        description
        url
        votesCount
        website
        topics {
          edges {
            node {
              name
            }
          }
        }
        makers {
          name
        }
      }
    }
  }
}
```

Extrair: name, tagline+description, url, votesCount, topics, makers.

Filtros: apenas posts com tags contendo AI, ML, Developer Tools, Automation, ou LLM.

**NOTA:** Se PRODUCTHUNT_ACCESS_TOKEN nao estiver configurado, pular esta fonte e logar warning.

### Passo 2: Deduplicar

Antes de processar, verificar cada source_url contra o banco:
```sql
SELECT id FROM radar_posts WHERE source_url = '<url>' LIMIT 1
```

Se ja existe, pular. Usar o MCP supabase-comunidade para esta verificacao.

### Passo 3: Processar e Curar

Para cada candidato NAO duplicado, gerar:

1. **title** — Titulo conciso em portugues (ou manter original se for nome de repo/produto)
2. **summary** — Resumo de 2-3 frases em portugues brasileiro explicando o que e e como funciona
3. **ai_commentary** — Secao "Por que importa" de 1-2 frases explicando o impacto pratico para quem usa IA no dia a dia
4. **category** — UMA das: `modelos`, `ferramentas`, `claude-code`, `agentes`, `negocios`, `papers`
5. **tags** — 2-4 tags relevantes em portugues (array)
6. **relevance_score** — Score de 1-10 baseado em:
   - 9-10: Lancamento importante de modelo/ferramenta que muda workflow
   - 7-8: Feature nova relevante, repo util, integracao interessante
   - 5-6: Interessante mas nao impactante
   - 1-4: Pouco relevante (NAO inserir, filtrar)

**Filtro de qualidade:** NAO inserir posts com relevance_score < 5. Priorizar qualidade sobre quantidade. Maximo 10 posts por execucao.

### Passo 4: Inserir no Banco

Para cada post aprovado (score >= 5), inserir via MCP supabase-comunidade:

```sql
INSERT INTO radar_posts (source, source_url, source_author, title, summary, ai_commentary, tags, category, relevance_score, status)
VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'published')
```

Mapear `source`:
- GitHub repos: `'github'`
- Tweets: `'twitter'`
- Product Hunt: `'producthunt'`

### Passo 5: Reportar

Ao finalizar, reportar:
- Quantos candidatos encontrados por fonte
- Quantos duplicados filtrados
- Quantos posts inseridos (com scores)
- Erros encontrados

## Variaveis de Ambiente Necessarias

- `SUPABASE_COMUNIDADE_SERVICE_ROLE_KEY` — service_role key do projeto ivuxvmhonxlnmosqtlnq
- `PRODUCTHUNT_ACCESS_TOKEN` — token da API Product Hunt (opcional, pula fonte se ausente)
- GitHub MCP ja configurado no ForgeClaw (usa github MCP nativo)

## Categorias Validas

| Categoria | Quando usar |
|-----------|-------------|
| modelos | Lancamentos de LLMs, benchmarks, fine-tuning |
| ferramentas | SDKs, CLIs, frameworks, bibliotecas |
| claude-code | Tudo relacionado a Claude Code, Anthropic, MCP |
| agentes | Frameworks de agentes, multi-agentes, automacao |
| negocios | IA aplicada a negocios, produtividade, monetizacao |
| papers | Artigos academicos, pesquisas, descobertas cientificas |
