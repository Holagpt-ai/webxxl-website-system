# Integration activation manifest

**Baseline:** GitHub `main` after PRs #155–#158 · **Status:** source implemented, **not activated** · **Secrets:** never stored in this document.

Programmatic source of truth: `lib/platform/integration-execution/activation-manifest.ts` (`INTEGRATION_ACTIVATION_MANIFEST`).

## Pending migrations (do not apply without owner authorization)

1. `20261123120000_batch10a_crm_company_suppression_lift`
2. `20261206180000_integration_execution_campaigns`
3. `20261206200000_int_gap_ai_workforce_durable`

No additional migrations are required for GA4/GBP ingest wiring in this batch (uses existing analytics tables).

## Summary

| Integration | Provider | Source | Activation gate |
|---|---|---|---|
| GSC ingest | Google OAuth + Search Console | Implemented | `ANALYTICS_GSC_LIVE_TRANSPORT_ENABLED` |
| GA4 ingest | Google OAuth + Analytics Data API | Implemented (this batch) | `ANALYTICS_GA4_LIVE_TRANSPORT_ENABLED` |
| GBP ingest | Google OAuth + Business Profile Performance | Implemented (this batch) | `ANALYTICS_GBP_LIVE_TRANSPORT_ENABLED` |
| Postiz channels | Postiz API | Implemented | `POSTIZ_API_ENABLED` |
| Chatwoot | Chatwoot API | Implemented | `CHATWOOT_API_ENABLED` |
| SMS / email | Twilio / Resend | Implemented (flag-gated) | `SMS_SEND_ENABLED` / `EMAIL_SEND_ENABLED` |
| AI inference (Groq) | Groq API | Implemented (flag-gated) | `CUSTOMER_AI_LIVE_INFERENCE_AUTHORIZED` + `GROQ_API_KEY` |
| Payments (Stripe) | Stripe Checkout + webhooks | Implemented (flag-gated) | `COMMERCE_LIVE_PROVIDER_ENABLED` + `STRIPE_*` |

Domain/hosting/business-email automation, Google live production activation for GA4/GSC/GBP, and paid keyword rank are **not** launch activation requirements. See **FUTURE INCLUSION** and `FUTURE_INCLUSION_ACTIVATION_MANIFEST` in TypeScript.

## FUTURE INCLUSION (post-launch — owner decisions 2026-12-07)

| Integration | Provider | Source | Gate |
|---|---|---|---|
| Domain registration and transfers | Deferred registrar adapter | `DEFERRED` | Post-launch vendor + owner gate |
| Customer website hosting automation | Deferred hosting control plane | `DEFERRED` | Post-launch vendor + owner gate |
| Business email hosting / mailbox provisioning | Deferred mailbox adapter | `DEFERRED` | Post-launch vendor + owner gate |
| Google Analytics 4 live activation | Google OAuth + Analytics Data API | Flag-gated source on `main`; live egress `DEFERRED` | Post-launch transport flags |
| Google Search Console live activation | Google OAuth + Search Console API | Flag-gated source on `main`; live egress `DEFERRED` | Post-launch transport flags |
| Google Business Profile live activation | Google OAuth + GBP Performance API | Flag-gated source on `main`; live egress `DEFERRED` | Post-launch transport flags |
| Licensed keyword rank | DataForSEO, Semrush, Ahrefs, Moz | Neutral contract stub (`DEFERRED`) | Post-launch subscription + owner gate |

Native SEO capabilities (stored reads, crawl/opportunity paths, first-party analytics) and Batch 1 operational backends (Postiz, Chatwoot, Twilio, Resend) remain in launch **source** scope with flags default off.

## Batch 1 operational HTTP (existing providers)

| Surface | Method | Path |
|---|---|---|
| Operational readiness summary | GET | `/api/v1/integrations/batch1-operational/summary` |
| Postiz channel discovery (read-only) | POST | `/api/v1/social/channels/discover` |
| Postiz publication reconcile | POST | `/api/v1/social/publications/{id}/reconcile` |
| Chatwoot tenant sync | POST | `/api/v1/communications/connections/sync` |
| Twilio/Resend delivery reconcile (read-only status) | POST | `/api/v1/communications/dispatch-attempts/{id}/delivery-reconcile` |

See `INTEGRATION_ACTIVATION_MANIFEST` and `FUTURE_INCLUSION_ACTIVATION_MANIFEST` for env var lists, OAuth approvals, activation steps, and rollback steps.