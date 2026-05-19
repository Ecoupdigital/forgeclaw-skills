---
name: contaazul
description: "ERP ContaAzul (gestao financeira para PMEs brasileiras): clientes, fornecedores, vendas, notas fiscais (NF-e/NFS-e), contas a pagar/receber, conciliacao bancaria, contratos e baixas. Use pra integrar caixa/PDV com ERP, sincronizar vendas Shopify/iFood, automatizar emissao de NF, gerar relatorios financeiros ou consultar fluxo de caixa. OAuth2 com refresh token rolling."
tags: [erp, financeiro, br, contaazul, nfe, nfse, accounting]
author: "EcoUp BR Pack"
version: "1.0.0"
license: "MIT"
source: br-pack
mcpDeps: []
---

# ContaAzul API

ContaAzul e um ERP brasileiro voltado pra pequenas e medias empresas. A API REST oferece pessoas (clientes/fornecedores), vendas, financeiro, notas fiscais, contratos e baixas (recebimentos/pagamentos).

## When to use

- Sincronizar vendas de Shopify/iFood/PDV com ERP
- Emitir notas fiscais (NF-e ou NFS-e) automaticamente
- Gerenciar clientes (CPF/CNPJ) e fornecedores
- Lancar contas a pagar e a receber
- Conciliar pagamentos com transacoes bancarias
- Gerar relatorios de fluxo de caixa
- Gestao de contratos recorrentes

## Setup

ContaAzul usa OAuth2 Authorization Code com refresh token rolling (o refresh token muda a cada uso).

```bash
export CONTAAZUL_CLIENT_ID="seu-client-id"
export CONTAAZUL_CLIENT_SECRET="seu-client-secret"
export CONTAAZUL_REDIRECT_URI="https://seu-app.com/oauth/callback"
export CONTAAZUL_ACCESS_TOKEN="..."
export CONTAAZUL_REFRESH_TOKEN="..."
```

Base URL: `https://api.contaazul.com/v1`
URL de auth: `https://api.contaazul.com/auth/authorize`
URL de token: `https://api.contaazul.com/oauth2/token`

### 1) Authorization URL (browser do usuario)

```
https://api.contaazul.com/auth/authorize?
  client_id=$CONTAAZUL_CLIENT_ID
  &redirect_uri=$CONTAAZUL_REDIRECT_URI
  &scope=sales
  &state=<csrf-token>
  &response_type=code
```

### 2) Trocar code por tokens

```bash
curl -X POST "https://api.contaazul.com/oauth2/token" \
  -u "$CONTAAZUL_CLIENT_ID:$CONTAAZUL_CLIENT_SECRET" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "grant_type=authorization_code&code=$CODE&redirect_uri=$CONTAAZUL_REDIRECT_URI"
```

Retorna `{ access_token, refresh_token, expires_in, token_type }`. **Salve refresh_token em DB** — voce vai precisar dele toda vez que o access expirar (1 hora).

### 3) Refresh do token (refresh rolling — refresh_token muda!)

```bash
curl -X POST "https://api.contaazul.com/oauth2/token" \
  -u "$CONTAAZUL_CLIENT_ID:$CONTAAZUL_CLIENT_SECRET" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "grant_type=refresh_token&refresh_token=$REFRESH"
```

Resposta traz novo `refresh_token` — **sempre atualize no DB**, senao a integracao quebra na proxima.

Header em todas as requests autenticadas:

```
Authorization: Bearer $ACCESS_TOKEN
```

## Common operations

### Listar pessoas (clientes/fornecedores)

```bash
curl "https://api.contaazul.com/v1/persons?size=50&page=0" \
  -H "Authorization: Bearer $TOKEN"
```

### Criar venda

```bash
curl -X POST "https://api.contaazul.com/v1/sales" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "emission": "2026-05-19",
    "customer_id": "uuid-cliente",
    "products": [
      { "id": "uuid-produto", "quantity": 1, "value": 100.00 }
    ],
    "payment": {
      "type_payment": "WITHOUT_PAYMENT",
      "due_date": "2026-05-19"
    }
  }'
```

### Listar notas fiscais

```bash
curl "https://api.contaazul.com/v1/invoices?from=2026-01-01&to=2026-05-19" \
  -H "Authorization: Bearer $TOKEN"
```

### Emitir NF-e

```bash
curl -X POST "https://api.contaazul.com/v1/invoices/$SALE_ID/issue" \
  -H "Authorization: Bearer $TOKEN"
```

### Contas a receber

```bash
curl "https://api.contaazul.com/v1/financial-events?type=RECEIVABLE&status=PENDING" \
  -H "Authorization: Bearer $TOKEN"
```

### Lancar baixa (recebimento)

```bash
curl -X POST "https://api.contaazul.com/v1/financial-events/$EVENT_ID/settlements" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "date": "2026-05-19",
    "value": 100.00,
    "bank_account_id": "uuid-conta"
  }'
```

## Pitfalls comuns

1. **Refresh token rolling**: cada refresh retorna NOVO refresh_token. Sempre persistir.
2. **Rate limit**: ~10 req/s por client. Use backoff exponencial em 429.
3. **Validacoes fiscais**: NF-e/NFS-e dependem de CNPJ emitido na SEFAZ. Sandbox nao emite docs reais.
4. **Multitenancy**: cada empresa autorizada tem seu proprio set de tokens. Voce armazena por user_id no seu app.

## References

- Portal dev: https://developers.contaazul.com/
- API reference: https://developers.contaazul.com/reference/
- OAuth setup: https://developers.contaazul.com/docs/oauth
