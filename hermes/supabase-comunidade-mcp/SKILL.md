---
id: supabase-comunidade-mcp
name: supabase-comunidade-mcp
description: "MCP para interagir com o banco Supabase da comunidade Dominando AutoIA. Permite inserir, listar, atualizar e deletar registros. Usado por skills que precisam persistir dados na comunidade (radar, cursos, membros)."
version: 1.0.0
license: MIT
author: Jonathan Renan
tags:
  - Supabase
  - Database
  - Community
  - MCP
  - Persistence
mcpDeps:
  - supabase-comunidade
---

# MCP supabase-comunidade

MCP dedicado para acessar o banco Supabase da comunidade Dominando AutoIA.

## Configuracao MCP

Este skill requer um MCP server configurado no ForgeClaw com nome `supabase-comunidade`:

### mcp_servers.json (ForgeClaw config)

Adicionar ao arquivo de configuracao de MCP servers do ForgeClaw:

```json
{
  "supabase-comunidade": {
    "command": "npx",
    "args": ["-y", "@supabase/mcp-server"],
    "env": {
      "SUPABASE_URL": "https://ivuxvmhonxlnmosqtlnq.supabase.co",
      "SUPABASE_SERVICE_ROLE_KEY": "${SUPABASE_COMUNIDADE_SERVICE_ROLE_KEY}"
    }
  }
}
```

A service_role key deve estar configurada como variavel de ambiente no servidor ForgeClaw. Projeto Supabase: `ivuxvmhonxlnmosqtlnq`.

## Tools Disponiveis

Apos configurar o MCP, as seguintes tools ficam acessiveis via `@supabase/mcp-server`:

### Operacoes na tabela radar_posts

**Inserir post:**
- Tool: `supabase-comunidade.query` (ou equivalente do MCP Supabase oficial)
- SQL: `INSERT INTO radar_posts (source, source_url, source_author, title, summary, ai_commentary, tags, category, relevance_score, status) VALUES (...)`
- Campos obrigatorios: source, source_url, title, summary
- Campos opcionais: source_author, ai_commentary, tags (text[]), category, relevance_score (1-10), status ('published'|'draft')

**Verificar duplicata (antes de inserir):**
- SQL: `SELECT id FROM radar_posts WHERE source_url = $1 LIMIT 1`
- Se retornar registro, NAO inserir (deduplicacao por URL)

**Listar posts:**
- SQL: `SELECT * FROM radar_posts ORDER BY created_at DESC LIMIT 50`

**Atualizar post:**
- SQL: `UPDATE radar_posts SET ... WHERE id = $1`

**Deletar post:**
- SQL: `DELETE FROM radar_posts WHERE id = $1`

## Uso por Outras Skills

Este MCP e reutilizavel. Qualquer skill do ForgeClaw que precise acessar dados da comunidade pode usar `supabase-comunidade` como dependencia MCP. Exemplos futuros: gerenciar cursos, consultar membros, atualizar configuracoes.
