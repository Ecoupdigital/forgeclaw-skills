---
name: asaas
description: "Cobrancas, NFS-e, antecipacao de recebiveis e clientes via API Asaas (gateway de pagamentos brasileiro). Use pra criar cobranca PIX/boleto/cartao, listar pagamentos, emitir nota fiscal de servico, gerenciar clientes (CPF/CNPJ), configurar webhooks de pagamento ou consultar saldo. Cobre tambem subcontas, splits, parcelamentos, links de pagamento e Pix automatico."
tags: [billing, payments, br, asaas, pix, boleto, nfse, fintech]
author: "EcoUp BR Pack"
version: "1.0.0"
license: "MIT"
source: br-pack
mcpDeps: []
---

# Asaas API

API REST da Asaas para pagamentos, cobranca e financeiro de empresas brasileiras. Suporta PIX, boleto bancario, cartao de credito (one-shot, parcelado, recorrente), notas fiscais de servico (NFS-e), antecipacao de recebiveis, transferencias bancarias, subcontas e webhooks.

## When to use

- Criar cobranca PIX, boleto ou cartao
- Listar pagamentos recebidos/pendentes
- Emitir NFS-e
- Gerenciar clientes (CPF, CNPJ, endereco)
- Configurar webhooks de payment events
- Trabalhar com assinaturas (cobranca recorrente)
- Pagar contas (boleto/utility) via API
- Consultar saldo e extrato bancario
- Subcontas, splits de pagamento, escrow

## Setup

```bash
# Variavel de ambiente (sandbox = ambiente de testes)
export ASAAS_API_KEY="$aact_YOUR_KEY_HERE"
```

Base URLs:

| Ambiente | URL |
|---|---|
| Sandbox | `https://api-sandbox.asaas.com/v3` |
| Producao | `https://api.asaas.com/v3` |

Autenticacao via header em todas as requests:

```
access_token: $aact_...
```

Obs: a Asaas usa o header `access_token` (nao `Authorization: Bearer`).

## Common operations

### Criar cliente

```bash
curl -X POST "$ASAAS_BASE/customers" \
  -H "access_token: $ASAAS_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Cliente Exemplo",
    "cpfCnpj": "00000000000",
    "email": "cliente@exemplo.com.br"
  }'
```

### Criar cobranca PIX

```bash
curl -X POST "$ASAAS_BASE/payments" \
  -H "access_token: $ASAAS_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "customer": "cus_000000000001",
    "billingType": "PIX",
    "value": 100.00,
    "dueDate": "2026-12-31",
    "description": "Servico exemplo"
  }'
```

`billingType` aceita: `PIX`, `BOLETO`, `CREDIT_CARD`, `DEBIT_CARD`, `UNDEFINED` (deixa cliente escolher).

### Obter QR Code PIX da cobranca

```bash
curl "$ASAAS_BASE/payments/$PAYMENT_ID/pixQrCode" \
  -H "access_token: $ASAAS_API_KEY"
```

Retorna `payload` (string copia-e-cola) + `encodedImage` (base64 PNG).

### Listar pagamentos

```bash
curl "$ASAAS_BASE/payments?status=RECEIVED&limit=50" \
  -H "access_token: $ASAAS_API_KEY"
```

Status: `PENDING`, `RECEIVED`, `CONFIRMED`, `OVERDUE`, `REFUNDED`, `RECEIVED_IN_CASH`, `REFUND_REQUESTED`, `REFUND_IN_PROGRESS`, `CHARGEBACK_REQUESTED`, `CHARGEBACK_DISPUTE`, `AWAITING_CHARGEBACK_REVERSAL`, `DUNNING_REQUESTED`, `DUNNING_RECEIVED`, `AWAITING_RISK_ANALYSIS`.

### Emitir NFS-e

```bash
curl -X POST "$ASAAS_BASE/invoices" \
  -H "access_token: $ASAAS_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "payment": "pay_000000000001",
    "serviceDescription": "Servico de consultoria",
    "value": 100.00,
    "deductions": 0
  }'
```

### Webhook de pagamentos

Configure URL em `/webhooks` (POST). Eventos enviados:

- `PAYMENT_CREATED`
- `PAYMENT_UPDATED`
- `PAYMENT_CONFIRMED`
- `PAYMENT_RECEIVED`
- `PAYMENT_OVERDUE`
- `PAYMENT_REFUNDED`
- `PAYMENT_DELETED`

Body sempre traz `{ event, payment: {...} }`. Valide com `asaas-access-token` header se configurado.

## Rate limits

- 200 requisicoes/minuto por API key (producao).
- Sandbox tem limites mais brandos pra testes.

## Errors comuns

| HTTP | Significado |
|---|---|
| 400 | Validacao falhou — leia `errors[]` no body |
| 401 | API key invalida ou ausente |
| 404 | Recurso nao existe |
| 429 | Rate limit excedido — backoff exponencial |

## References

- Docs oficiais: https://docs.asaas.com/
- API reference: https://docs.asaas.com/reference/
- Comunidade: https://comunidade.asaas.com/
