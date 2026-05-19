---
name: ifood
description: "Integracao com Marketplace iFood (Brasil): merchant management, pedidos (orders), catalogo (produtos/cardapio), eventos via polling/webhook, pagamentos e financeiro. Use pra automatizar restaurante/loja no iFood, sincronizar cardapio com PDV/ERP, processar pedidos em tempo real, gerar relatorios de vendas ou disparar acoes em mudancas de status de pedido (PLACED, CONFIRMED, DISPATCHED, DELIVERED, CANCELLED)."
tags: [delivery, ifood, br, food, restaurant, marketplace, orders]
author: "EcoUp BR Pack"
version: "1.0.0"
license: "MIT"
source: br-pack
mcpDeps: []
---

# iFood API (Merchant)

API oficial do iFood para integracao de lojistas (restaurantes, supermercados, farmacias) com o marketplace. Permite gerenciar pedidos, catalogo, financeiro e configuracoes da loja.

## When to use

- Sincronizar cardapio com PDV/ERP
- Processar pedidos automaticamente (confirm, dispatch, cancel)
- Receber eventos de mudanca de status (polling ou webhook)
- Gerar relatorios financeiros (taxas iFood, repasse)
- Disponibilidade da loja (abrir/fechar, pausar entrega)
- Promocoes e descontos

## Setup

```bash
export IFOOD_CLIENT_ID="seu-client-id"
export IFOOD_CLIENT_SECRET="seu-client-secret"
export IFOOD_MERCHANT_ID="uuid-da-loja"
```

Base URL: `https://merchant-api.ifood.com.br`

### Autenticacao (OAuth2 client credentials)

```bash
curl -X POST "https://merchant-api.ifood.com.br/authentication/v1.0/oauth/token" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "grantType=client_credentials&clientId=$IFOOD_CLIENT_ID&clientSecret=$IFOOD_CLIENT_SECRET"
```

Resposta: `{ "accessToken": "...", "type": "bearer", "expiresIn": 21600 }` (token vale ~6h).

Use em todas as chamadas:

```
Authorization: Bearer $TOKEN
```

## Common operations

### Listar merchants

```bash
curl "https://merchant-api.ifood.com.br/merchant/v1.0/merchants" \
  -H "Authorization: Bearer $TOKEN"
```

### Status da loja

```bash
curl "https://merchant-api.ifood.com.br/merchant/v1.0/merchants/$MERCHANT_ID/status" \
  -H "Authorization: Bearer $TOKEN"
```

Retorna `{ available, state, operation }`. `available=false` significa loja fechada.

### Polling de eventos

Eventos sao consumidos via polling (ou webhook se configurado). Polling minimo a cada 30s:

```bash
# 1. Buscar eventos
curl "https://merchant-api.ifood.com.br/order/v1.0/events:polling" \
  -H "Authorization: Bearer $TOKEN"

# Resposta: [{ id, code: 'PLACED'|'CFM'|'DSP'|'CON'|'CAN'|..., orderId, createdAt, correlationId }]

# 2. Acknowledge (importante!) — senao o iFood manda dnv
curl -X POST "https://merchant-api.ifood.com.br/order/v1.0/events/acknowledgment" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '[{"id":"event-id-1"},{"id":"event-id-2"}]'
```

Codigos de evento principais:

| Code | Significado |
|---|---|
| `PLC` | Pedido novo (PLACED) |
| `CFM` | Pedido confirmado (CONFIRMED) |
| `RPR` | Em preparo (READY_FOR_PICKUP) |
| `DSP` | Saiu pra entrega (DISPATCHED) |
| `CON` | Concluido (CONCLUDED) |
| `CAN` | Cancelado (CANCELLED) |

### Detalhes do pedido

```bash
curl "https://merchant-api.ifood.com.br/order/v1.0/orders/$ORDER_ID" \
  -H "Authorization: Bearer $TOKEN"
```

Retorna shape completo: customer, items, payments, delivery (address + person), benefits (descontos), totais.

### Confirmar pedido

```bash
curl -X POST "https://merchant-api.ifood.com.br/order/v1.0/orders/$ORDER_ID/confirm" \
  -H "Authorization: Bearer $TOKEN"
```

### Despachar pedido (saiu pra entrega)

```bash
curl -X POST "https://merchant-api.ifood.com.br/order/v1.0/orders/$ORDER_ID/dispatch" \
  -H "Authorization: Bearer $TOKEN"
```

### Cancelar pedido

```bash
curl -X POST "https://merchant-api.ifood.com.br/order/v1.0/orders/$ORDER_ID/requestCancellation" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"reason":"Item indisponivel","cancellationCode":"501"}'
```

Codigos de cancelamento em https://developer.ifood.com.br/docs/references/order/cancellationCodes

### Catalogo (categorias e produtos)

```bash
# Listar catalogos
curl "https://merchant-api.ifood.com.br/catalog/v2.0/merchants/$MERCHANT_ID/catalogs" \
  -H "Authorization: Bearer $TOKEN"

# Atualizar disponibilidade de produto
curl -X PATCH "https://merchant-api.ifood.com.br/catalog/v2.0/merchants/$MERCHANT_ID/items" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"item":{"id":"$ITEM_ID","status":"AVAILABLE","price":{"value":29.90}}}'
```

## Rate limits

- Polling de eventos: minimo 30s entre chamadas. Polling abusivo (1s) pode resultar em banimento temporario.
- Catalogo: ~600 req/h. Use batch endpoints onde possivel.

## Errors comuns

| HTTP | Significado |
|---|---|
| 401 | Token expirado — pegue novo via /authentication/v1.0/oauth/token |
| 403 | Merchant nao tem permissao para esse recurso |
| 404 | OrderId/ItemId nao existe |
| 409 | Estado invalido (ex: tentar confirmar pedido ja confirmado) |
| 429 | Rate limit |

## References

- Portal do dev: https://developer.ifood.com.br/
- Catalog docs: https://developer.ifood.com.br/docs/references/catalog
- Order docs: https://developer.ifood.com.br/docs/references/order
- Merchant docs: https://developer.ifood.com.br/docs/references/merchant
