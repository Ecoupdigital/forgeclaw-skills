---
name: uazapi
description: "API nao-oficial de WhatsApp (uazapi.com) para envio/recebimento de mensagens em massa, suporte a grupos, midia (audio/video/imagem/documento), bot multi-instancia, webhooks de eventos. Use pra automatizar atendimento, broadcast, gateway de chatbots, integracao com CRM ou comunicacao com clientes via WhatsApp sem precisar do API oficial Meta Business. Cada instancia mantem uma conexao QR-code com WhatsApp Web."
tags: [whatsapp, br, messaging, chatbot, automation, uazapi]
author: "EcoUp BR Pack"
version: "1.0.0"
license: "MIT"
source: br-pack
mcpDeps: []
---

# Uazapi (WhatsApp Gateway nao-oficial)

Uazapi e um gateway de WhatsApp que conecta via WhatsApp Web (QR code) e expoe uma API REST + webhooks pra mandar/receber mensagens, gerenciar grupos, midia e botoes. Alternativa pratica e barata ao WhatsApp Business API oficial (que exige aprovacao Meta + custo por conversa).

## When to use

- Atendimento via WhatsApp (chatbots, suporte)
- Broadcast / disparo em massa (sob risco de ban — sempre opt-in)
- Integrar WhatsApp com CRM/ERP/Helpdesk
- Notificacoes transacionais (boletos, lembretes, status de pedido)
- Recebimento de midia (audio voice, imagem, documento) com transcricao posterior
- Bot com botoes interativos / listas

## Setup

```bash
export UAZAPI_BASE_URL="https://free.uazapi.com"  # ou https://app.uazapi.com (paid)
export UAZAPI_TOKEN="seu-token-de-instancia"
export UAZAPI_ADMIN_TOKEN="admin-token-pra-criar-instancia"   # opcional
```

Cada instancia tem seu proprio `token`. Voce cria uma instancia via dashboard ou API admin, conecta com QR code, e usa o token nos requests.

Header padrao:

```
token: $UAZAPI_TOKEN
Content-Type: application/json
```

## Common operations

### Criar instancia

```bash
curl -X POST "$UAZAPI_BASE_URL/instance/init" \
  -H "admintoken: $UAZAPI_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"minha-instancia","systemName":"meu-bot"}'
```

### Conectar (gera QR code)

```bash
curl "$UAZAPI_BASE_URL/instance/connect" \
  -H "token: $UAZAPI_TOKEN"
```

Retorna base64 do QR. Renderize e leia no app do WhatsApp do telefone gestor. Conexao persiste enquanto o telefone tiver internet.

### Status da instancia

```bash
curl "$UAZAPI_BASE_URL/instance/status" \
  -H "token: $UAZAPI_TOKEN"
```

`connected: true` = pronto pra enviar.

### Enviar texto

```bash
curl -X POST "$UAZAPI_BASE_URL/send/text" \
  -H "token: $UAZAPI_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "number": "5511999999999",
    "text": "Ola! Sua cobranca esta disponivel."
  }'
```

Numero em formato `<ddi><ddd><numero>` sem `+`, `-` ou `()`.

### Enviar imagem

```bash
curl -X POST "$UAZAPI_BASE_URL/send/media" \
  -H "token: $UAZAPI_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "number": "5511999999999",
    "type": "image",
    "file": "https://exemplo.com/boleto.png",
    "text": "Seu boleto"
  }'
```

`type` aceita: `image`, `video`, `audio`, `document`, `ptt` (push-to-talk / audio voice).

### Enviar audio (voice)

```bash
curl -X POST "$UAZAPI_BASE_URL/send/media" \
  -H "token: $UAZAPI_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "number": "5511999999999",
    "type": "ptt",
    "file": "https://exemplo.com/audio.ogg"
  }'
```

`ptt` renderiza como mensagem de voz (bolinha azul). `audio` renderiza como anexo.

### Botoes interativos

```bash
curl -X POST "$UAZAPI_BASE_URL/send/buttons" \
  -H "token: $UAZAPI_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "number": "5511999999999",
    "text": "Como posso ajudar?",
    "choices": ["Pedido", "Suporte", "Falar com atendente"]
  }'
```

WhatsApp limita a 3 botoes. Pra mais opcoes, use list message.

### Listar mensagens recebidas

```bash
curl "$UAZAPI_BASE_URL/message/get?phone=5511999999999&limit=50" \
  -H "token: $UAZAPI_TOKEN"
```

### Webhook (recomendado pra producao)

Configure URL na dashboard ou via API:

```bash
curl -X POST "$UAZAPI_BASE_URL/webhook" \
  -H "token: $UAZAPI_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://seu-app.com/webhook/uazapi",
    "events": ["messages","connection","messages_update"]
  }'
```

Eventos POST chegam no seu endpoint com body:

```json
{
  "event": "messages",
  "instance": "minha-instancia",
  "data": {
    "key": { "remoteJid": "5511999999999@s.whatsapp.net", "fromMe": false, "id": "..." },
    "message": { "conversation": "texto recebido" },
    "messageTimestamp": 1716120000,
    "pushName": "Nome do contato"
  }
}
```

Para audio (voice): `data.message.audioMessage` com `url` ou pra baixar `/message/download`.

## Grupos

```bash
# Listar grupos
curl "$UAZAPI_BASE_URL/group/list" -H "token: $UAZAPI_TOKEN"

# Enviar mensagem em grupo
curl -X POST "$UAZAPI_BASE_URL/send/text" \
  -H "token: $UAZAPI_TOKEN" -H "Content-Type: application/json" \
  -d '{"number":"120363000000000000@g.us","text":"Aviso geral"}'
```

JID de grupo termina em `@g.us`. JID de contato em `@s.whatsapp.net`.

## Pitfalls

1. **Ban por spam**: WhatsApp bane numeros que disparam em massa sem consentimento. Use opt-in, rate limiting (1 msg/s/numero), templates personalizados.
2. **QR refresh**: o QR muda a cada ~20s. Cache curto na sua tela de admin.
3. **Sessao caduca**: se o telefone gestor ficar offline >14 dias, voce precisa re-escanear QR.
4. **Encripta E2E**: voce envia texto plano via API, uazapi cifra internamente. Logs do uazapi podem ter o texto — nao mande dados sensiveis.
5. **API nao-oficial**: WhatsApp pode mudar o protocolo a qualquer momento. Uazapi (e similares Baileys/WPPConnect) tem inerentemente risco de quebra.

## Compliance

Pra uso em escala/B2B, considere migrar pra:

- WhatsApp Business API oficial (Meta) — aprovacao + template HSM + custo por conversa
- 360dialog, Twilio, Zenvia (resellers oficiais)

Uazapi e otimo pra MVP, pequenos volumes (<10k msg/dia), e fluxos onde voce controla os dois lados (suporte interno, atendimento solicitado).

## References

- Docs: https://docs.uazapi.com/
- Dashboard: https://app.uazapi.com/
- Free tier: https://free.uazapi.com/
