# Batch 2 — Groq AI + Stripe payments (source only)

**Status:** implementation PR (owner-approved providers 2026-12-07). **ADR:** not required (extends existing provider-neutral seams).

## Groq

- Adapter: `lib/platform/customer-ai-workforce/providers/groq-inference-client.ts`
- Registry: `CUSTOMER_AI_MODEL_PROVIDER_KEY=groq`, `GROQ_API_KEY`, `CUSTOMER_AI_LIVE_INFERENCE_AUTHORIZED`
- Execution: `runProviderNeutralModelInferenceAsync` → `employee-execution-service` MODEL_INFERENCE / STRUCTURED_PREP
- Tests: `__tests__/platform/batch2-groq-stripe.test.ts` (mock HTTP transport only)

## Stripe

- Adapter: `lib/platform/commerce/providers/stripe-billing-provider.ts` wired via `getBillingProvider('stripe')`
- Routes (existing): `POST /api/v1/commerce/orders/[id]/checkout`, `POST /api/v1/commerce/webhooks/stripe` (`stripe-signature` header)
- Wallet minting: unchanged `ingestPaymentWebhook` + fulfillment path when `COMMERCE_WALLET_MINT_ENABLED`
- Tests: mock transport + synthetic signed webhook fixtures (no external Stripe API)

## Batch 3 activation (staging)

1. Merge pending migrations per owner gate (AI durable migration when authorized).
2. Groq: set secrets → staging flags → smoke one MODEL_INFERENCE with budget ceilings.
3. Stripe: Stripe test mode keys → webhook endpoint → test checkout + `checkout.session.completed` → verify order PAID and wallet ledger (test group).
4. Production: separate owner authorization; rollback via manifest rows above.

## Not activated in Batch 2

No live inference, real charges, production migrations, or wallet mint on production accounts.