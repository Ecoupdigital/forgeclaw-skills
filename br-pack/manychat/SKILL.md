---
name: manychat
description: "API REST do ManyChat (Messenger, Instagram, WhatsApp, SMS, Telegram). Use pra criar/atualizar subscribers (PSID-based), disparar flows automatizados, mandar mensagens (texto/media/cards), buscar custom fields, gerenciar tags e subscribers, integrar com Shopify/HubSpot/Mailchimp via webhook ou API direta. Popular pra chatbots de marketing BR. Plano Pro libera API access."
tags: [chatbot, manychat, br, messenger, whatsapp, instagram, automation, marketing]
author: "EcoUp BR Pack"
version: "1.0.0"
license: "MIT"
source: br-pack
mcpDeps: []
---

# ManyChat API

ManyChat e uma plataforma de chatbots no-code popular no Brasil para Messenger, Instagram, WhatsApp, SMS, Email e Telegram. A API publica permite integracoes server-to-server (cadastro de subscriber, disparo de flow, atualizacao de custom fields, etc).

## When to use

- Sincronizar leads de landing pages com ManyChat
- Disparar flows quando algo acontece no seu sistema (compra, abandono, evento)
- Atualizar custom fields (CPF, ticket aberto, plano) baseado em dados externos
- Cadastrar subscribers vindo de chat ou social
- Gerenciar tags para segmentacao
- Integrar com Shopify, RD Station, Pipedrive

## Setup

```bash
# Plano Pro requerido para API access
export MANYCHAT_API_KEY="..."   # Settings > API > Generate Token
```

Base URL: `https://api.manychat.com`

Header em todas as chamadas:

```
Authorization: Bearer $MANYCHAT_API_KEY
Content-Type: application/json
```

## Common operations

### Buscar subscriber por user_id

```bash
curl "https://api.manychat.com/fb/subscriber/getInfo?subscriber_id=$PSID" \
  -H "Authorization: Bearer $MANYCHAT_API_KEY"
```

`subscriber_id` e o PSID do Messenger ou o ID interno do ManyChat (visivel na URL do contato).

### Buscar por user_ref (custom external ID)

```bash
curl "https://api.manychat.com/fb/subscriber/findByCustomField?field_id=$FIELD_ID&field_value=cliente-123" \
  -H "Authorization: Bearer $MANYCHAT_API_KEY"
```

### Criar/atualizar custom field

```bash
curl -X POST "https://api.manychat.com/fb/subscriber/setCustomField" \
  -H "Authorization: Bearer $MANYCHAT_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "subscriber_id": "1234567890",
    "field_id": 567890,
    "field_value": "Premium"
  }'
```

### Adicionar tag

```bash
curl -X POST "https://api.manychat.com/fb/subscriber/addTag" \
  -H "Authorization: Bearer $MANYCHAT_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "subscriber_id": "1234567890",
    "tag_id": 789012
  }'
```

### Disparar flow

```bash
curl -X POST "https://api.manychat.com/fb/sending/sendFlow" \
  -H "Authorization: Bearer $MANYCHAT_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "subscriber_id": "1234567890",
    "flow_ns": "content20260519123456_789"
  }'
```

`flow_ns` voce pega na URL do flow (Settings > Flow > Permalink ou via /page/getInfo).

### Mandar texto sem flow

```bash
curl -X POST "https://api.manychat.com/fb/sending/sendContent" \
  -H "Authorization: Bearer $MANYCHAT_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "subscriber_id": "1234567890",
    "data": {
      "version": "v2",
      "content": {
        "messages": [
          { "type": "text", "text": "Sua compra foi confirmada!" }
        ]
      }
    },
    "message_tag": "CONFIRMED_EVENT_UPDATE"
  }'
```

`message_tag` e OBRIGATORIA fora da janela de 24h do Messenger. Tags validas:

- `CONFIRMED_EVENT_UPDATE` (compromissos)
- `POST_PURCHASE_UPDATE` (pos-compra)
- `ACCOUNT_UPDATE` (mudancas de conta)
- `HUMAN_AGENT` (suporte humano em ate 7 dias)

### Listar custom fields da pagina

```bash
curl "https://api.manychat.com/fb/page/getCustomFields" \
  -H "Authorization: Bearer $MANYCHAT_API_KEY"
```

### Webhook (ManyChat -> seu app)

Configurar no flow via External Request. Voce nao recebe webhook automatico de mensagens (ManyChat e canal-centrico). Pra reagir a mensagens, configure trigger no flow + External Request.

## WhatsApp business via ManyChat

Mesma API, mas usar prefixo `/wa/` em alguns endpoints:

```bash
curl "https://api.manychat.com/wa/subscriber/getInfo?subscriber_id=$ID" \
  -H "Authorization: Bearer $MANYCHAT_API_KEY"
```

Plano paid necessario, e WhatsApp exige template HSM aprovado pela Meta pra mensagens fora da janela 24h.

## Rate limits

- 10 req/s por API key.
- 100k requests/dia no plano Pro.

## Pitfalls

1. **24h window (Messenger)**: fora da janela, so com message_tag valida ou Sponsored Message.
2. **WhatsApp templates HSM**: precisam ser aprovados antes pelo Meta Business. Manychat tem editor proprio.
3. **PSID vs ManyChat ID**: o PSID e do Facebook (vem do Messenger); o ManyChat ID e interno. Use o que retornar do `getInfo`.
4. **Field IDs sao numericos e por-pagina**: nao reusa IDs entre paginas/contas.

## References

- Docs: https://api.manychat.com/swagger
- Reference: https://manychat.github.io/dev_docs/
- Comunidade: https://community.manychat.com/
