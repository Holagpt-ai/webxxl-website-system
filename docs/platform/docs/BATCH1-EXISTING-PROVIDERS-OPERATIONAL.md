# Batch 1 — Existing providers operational backend completion

**Status:** source on owner-review branch (2026-12-07). **ADR:** not required (composes merged provider adapters and readiness services).

## Providers in scope

Postiz (social), Chatwoot (unified comms), Twilio SMS, Resend email.

## Backend surfaces

| Concern | Service | HTTP |
|---|---|---|
| Cross-provider readiness + pending reconcile counts | `buildBatch1OperationalProviderSummary` | `GET /api/v1/integrations/batch1-operational/summary` |
| Postiz channel discovery | `discoverPostizChannelsForAccount` | `POST /api/v1/social/channels/discover` |
| Postiz publication reconcile | `reconcileSocialPublicationPrisma` | `POST /api/v1/social/publications/{id}/reconcile` |
| Chatwoot tenant sync | `syncChatwootForAccount` | `POST /api/v1/communications/connections/sync` |
| Messaging readiness | `buildMessagingProviderReadiness` | `GET /api/v1/communications/provider-readiness` |
| Delivery status reconcile + persist | `applyCommsDispatchDeliveryReconcile` | `POST /api/v1/communications/dispatch-attempts/{id}/delivery-reconcile` |

## Gates (unchanged)

All live egress flags default **off**. Delivery reconcile performs read-only provider status fetch; no resend, wallet mutation, publishing, or DNS changes without separate owner authorization.

## Tests

`__tests__/platform/batch1-operational-providers.test.ts` plus focused provider integration regressions.