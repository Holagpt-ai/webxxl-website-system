# Batch 2 — Groq AI + Stripe payments (source only)

**Status:** implementation PR (owner-approved providers 2026-12-07). **ADR:** not required (extends existing provider-neutral seams).

## Groq

- Adapter: `lib/platform/customer-ai-workforce/providers/groq-inference-client.ts`
- Registry: `CUSTOMER_AI_MODEL_PROVIDER_KEY=groq`, `GROQ_API_KEY`, `CUSTOMER_AI_LIVE_INFERENCE_AUTHORIZED`
- Execution: `runProviderNeutralModelInferenceAsync` → `employee-execution-service` MODEL_INFERENCE / STRUCTURED_PREP
- Tests: `__tests__/platform/batch2-groq-stripe.test.ts` (mock HTTP transport only)

## Stripe

- SDK: official `stripe` package via `stripe-client.ts` + `stripe-event-mapper.ts`
- Adapter: `stripe-billing-provider.ts` — checkout (payment/subscription modes), hosted URL, refunds, subscriptions, billing portal, webhook verify (timestamp tolerance + multi-signature)
- Routes (existing): `POST /api/v1/commerce/orders/[id]/checkout` returns `hostedCheckoutUrl`; `POST /api/v1/commerce/webhooks/stripe`
- Financial integrity: unpaid `checkout.session.completed` does not capture; duplicate `payment.captured` idempotent; disputes/refunds audited
- Wallet minting: unchanged `ingestPaymentWebhook` + fulfillment when `COMMERCE_WALLET_MINT_ENABLED`
- Tests: `STRIPE_HTTP_TRANSPORT_MOCK_ENABLED` in-memory SDK shim (no network)

## Groq execution safeguards (completion)

- `reserveCustomerAiModelUsageBudget` / `settle` / `release` in `execution-budget.ts`
- Pre-inference reservation in `employee-execution-service` before Groq HTTP
- Verified usage settlement; missing Groq usage metadata rejected

## Batch 3 activation (staging)

1. Merge pending migrations per owner gate (AI durable migration when authorized).
2. Groq: set secrets → staging flags → smoke one MODEL_INFERENCE with budget ceilings.
3. Stripe: Stripe test mode keys → webhook endpoint → test checkout + `checkout.session.completed` → verify order PAID and wallet ledger (test group).
4. Production: separate owner authorization; rollback via manifest rows above.

## Not activated in Batch 2

No live inference, real charges, production migrations, or wallet mint on production accounts.