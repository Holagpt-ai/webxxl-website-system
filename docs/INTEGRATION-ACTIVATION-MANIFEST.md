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
| AI inference | Owner-selected LLM | Partial (mock + config seam) | `CUSTOMER_AI_LIVE_INFERENCE_AUTHORIZED` |
| Payments | Unselected processor | Implemented (neutral) | `COMMERCE_LIVE_PROVIDER_ENABLED` |
| Infra services | Unselected vendors | Partial (neutral contracts) | `COMMERCE_PROVISIONING_ENABLED` |
| Keyword rank | Licensed vendor | **BLOCKED** | `SEO_RANK_PROVIDER_KEY` + subscription |

See the TypeScript manifest for env var lists, OAuth approvals, activation steps, and rollback steps per integration.