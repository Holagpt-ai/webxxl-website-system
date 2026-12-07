# Data, Providers, Workers, and Flags

Specifications: [`03-DATA-MODEL`](platform/docs/03-DATA-MODEL.md), [`04-API-INTEGRATIONS`](platform/docs/04-API-INTEGRATIONS.md), [`12-INFRA-OPERATIONS`](platform/docs/12-INFRA-OPERATIONS.md), [`16-PROVIDER-REGISTER`](platform/docs/16-PROVIDER-REGISTER.md).

| Capability | In-repo entry | External system | Source state | Activation |
|---|---|---|---|---|
| Identity and tenancy | Auth.js, Prisma `CustomerAccount`, `lib/platform/account-isolation.ts` | Supabase/PostgreSQL | MERGED | Production schema level UNVERIFIED |
| Preview and review | Projects, immutable versions, owner approvals | GitHub, Vercel deployment ids | MERGED | Per-site approval is data, not a code flag |
| CRM | `lib/platform/crm/**`, `/api/v1/crm/*`, `lib/crm-ui/**`, `components/crm/**` | Twenty adapter returns not configured until flags and mapping exist. Batch 17A HTTP and 17B/17C UI merged on `main` | MERGED | `CRM_BACKEND_ENABLED` off; external sync not inferred |
| Communications | `lib/platform/comms/**`, `lib/comms-ui/**`, `components/communications/**`, `/api/v1/communications/provider-readiness`, `POST .../dispatch-attempts/[id]/delivery-reconcile` | Chatwoot mapping + Batch 35 gateway; Batch 1 delivery reconcile persist (`applyCommsDispatchDeliveryReconcile`) | IN PR Batch 1 2026-12-07 on `f5001e2` baseline | No live send; flags default OFF |
| Integration execution / Batch 1 ops | `lib/platform/integration-execution/batch1-operational-providers.ts`, `GET /api/v1/integrations/batch1-operational/summary` | Cross-provider readiness (Postiz, Chatwoot, Twilio, Resend) + pending reconcile counts | IN PR Batch 1 2026-12-07 | Read-only; live egress blocked |
| Social / Postiz | `lib/platform/social/postiz-tenant-channel-sync.ts`, `POST /api/v1/social/channels/discover` | Tenant-scoped Postiz channel discovery (read-only) | IN PR Batch 1 2026-12-07 | `POSTIZ_API_ENABLED` default OFF |
| Communications integration execution | `lib/platform/comms/{dispatch,campaign,chatwoot-sync}-service.ts`, campaign + dispatch + sync HTTP | Durable campaign tables (migration source only); wallet-gated dispatch when outbound flags on | **IN PR** branch `feat/consolidated-integration-execution-2026-12-06` ([#156](https://github.com/Holagpt-ai/webxxl-website-system/pull/156)) | `COMMUNICATIONS_OUTBOUND_ENABLED`, `SMS_SEND_ENABLED`, `EMAIL_SEND_ENABLED`, `CHATWOOT_API_ENABLED` default OFF |
| Communications & messaging wallet (Batch 4) | `lib/platform/comms-execution/**`, `GET /api/v1/communications/execution/summary`, guarded prepare via intents | Composes CRM consent/sender, Chatwoot/messaging readiness, durable wallet reserve/settle/release | MERGED PR #125 @ `c27c6810` (Issue #109) | Preparation-only; no live send/funding/activation |
| Commerce & managed services (Batch 5) | `lib/platform/commerce-execution/**`, `GET /api/v1/commerce/execution/summary`, managed-service lifecycle mapper | Composes COMMERCE-11/12 + Batch 32 + infra registry; BillingGroup payer; money≠wallet | MERGED PR #126 @ `dd109204` (Issue #109) | Preparation-only; no live checkout/provisioning |
| AI workforce & automation (Batch 6 + INT-GAP-AI) | `lib/platform/ai-workforce-execution/**` (Prisma port when `AI_WORKFORCE_EXECUTION_DURABLE_ENABLED`), `customer-ai-workforce/employee-execution-service.ts`, `ai-tools/tool-runtime.ts`, AUTO-10 worker heartbeats | OPEN-001 gates; staff approvals; durable orchestration **IN PR**; `CUSTOMER_AI_EXECUTION_ENABLED` default off; no paid model provider wired | IN PR INT-GAP-AI | Preparation + gated execution persistence; no live inference activation without owner gate |
| Platform admin operations (Batch 7) | `lib/platform/admin-operations/**`, `GET /api/v1/admin/operations/summary` | Staff-only composition of platform queues + optional account execution attachments | MERGED PR #128 @ `8585d93` | Read-only; staff composition; managed-site tenant verify |
| Platform admin + AI readiness UI (Batch 7B) | `components/admin/operations-summary.tsx`, `lib/admin-ui/operations.ts`, `components/ai-employees/execution-readiness.tsx`, `lib/ai-employees-ui/execution.ts`, admin + customer admin pages, `app/[locale]/dashboard/ai-employees/page.tsx` | Client fetch to Batch 7 summary + Batch 6 AI execution summary; staff `prisma.managedSite.findMany` for site selector | MERGED PR #129 @ `627f9d6` | Readiness UI only; EN/ES dictionaries |
| Public conversion + responsive UI (Batch 7C) | `components/blocks/pricing-cards.tsx`, `app/[locale]/get-started/page.tsx`, `components/forms/{contact-form,project-wizard}.tsx`, responsive tweaks on readiness/dashboard cards | `getPlanActionHref` → Get Started; existing `submitContact` / `submitProjectIntake` backends unchanged | Batch 7C integration PR (owner review); v0 @ `5b3ff52` | `checkoutNote` — no live checkout; `hello@webbxxl.com` placeholder (Batch 8 verify) |
| Marketing and social | `lib/platform/marketing/**`, `lib/marketing-studio-ui/**`, `components/marketing-studio/**`, `/api/v1/marketing/*`, `/api/v1/social/*` | Postiz adapter; Batch 18A list APIs + Batch 18B/18C Marketing Studio UI on `main` | MERGED | Publishing off until authorized |
| Social integration execution | `lib/platform/social/scheduling-gateway-prisma.ts`, OAuth connect, publication reconcile routes | Postiz schedule/reconcile + signed OAuth state when flags on | **IN PR** branch `feat/consolidated-integration-execution-2026-12-06` ([#156](https://github.com/Holagpt-ai/webxxl-website-system/pull/156)) | `POSTIZ_LIVE_PUBLISHING_ENABLED`, `SOCIAL_OAUTH_CONNECT_ENABLED` default OFF |
| SEO and analytics | `lib/platform/seo/**`, `lib/platform/analytics/**`, `lib/local-seo-ui/**`, `components/local-seo/**` | GSC, GA4, GBP, rank vendor | MERGED 19A backend + 19B+19C Local SEO UI on `main` | See flags below |
| SEO integration execution | Google OAuth connect, crawl execute, GSC ingest transport, opportunity lifecycle | Live provider paths gated | **IN PR** branch `feat/consolidated-integration-execution-2026-12-06` ([#156](https://github.com/Holagpt-ai/webxxl-website-system/pull/156)) | `SEO_GOOGLE_OAUTH_ENABLED`, `SEO_CRAWLER_ENABLED`, `SEO_GSC_API_ENABLED`, `ANALYTICS_GSC_LIVE_TRANSPORT_ENABLED` default OFF |
| Wallet and commerce | `lib/platform/wallet/**`, `lib/platform/commerce/**` | No processor selected as the system of record | MERGED | No live charge inferred |
| Workflow | `lib/platform/workflow/**`, legacy notification worker | AUTO-10 is Prisma-first; Hatchet is not provisioned | MERGED | `WORKFLOW_*` default off in the AUTO-10 contract |
| AI workforce | `lib/platform/workforce/**`, `lib/platform/customer-ai-workforce/**`, pilot prep (`pilot-*`), [`docs/cursor-cloud-workforce/`](cursor-cloud-workforce/README.md) | Paperclip is a candidate adapter; Batch 36 @ `f620e4f` (PR #87); Batch 37 durable pilot @ `8c2e5df` (PR #89); Cloud Workforce docs @ `3a33e54` (PR #88) | MERGED (Batches 36–37 + PR #88) | `CUSTOMER_AI_*` execution/outbound OFF; `CUSTOMER_AI_PILOT_DURABLE_ENABLED` OFF; `WORKFLOW_*` OFF |
| Business command center overview | `lib/platform/business-overview/**`, `GET /api/v1/business/overview` | Record-scoped destinations (CRM, marketing reviews, campaigns, project approvals/dependencies/change requests/support); `GET /api/v1/marketing/reviews/:id` for off-page review load | MERGED 27A/27A.2 @ `ccbca6b`; Batch **9A** [#135] + **9B** [#136] on `main` | Read-only overview; portal mutations via existing `lib/portal/actions` |
| Customer operations engine (Batch 1) | `lib/platform/customer-operations/**`, `GET /api/v1/customer-operations/summary` | Composes business overview + lead pipeline + site→CRM→project lineage | MERGED PR #112 @ `52e6bb6` | Read-only; reuses OPEN-001 CRM gates; no intake activation |
| Per-site SEO & analytics intelligence (Batch 2) | `lib/platform/site-intelligence/**`, `GET /api/v1/site-intelligence/sites/[siteId]/summary` | Composes SEO overview + analytics overview + Google readiness per managed site | MERGED PR #115 @ `9f3fc66` | Read stored data; provenance preserved; no live Google fetch |
| Local SEO intelligence HTTP (Batch 13) | `lib/platform/seo/*-intelligence-service.ts`, `lib/platform/google/oauth-handoff-contract.ts`, `GET /api/v1/seo/sites/[siteId]/{keywords/intelligence,crawl-runs,competitors/...}` | Stored GSC rows, crawl status, competitor detail, OAuth handoff contract | MERGED PR #150 @ `e7f51fe` | No live OAuth/crawl/rank |
| Communications & analytics HTTP (Batch 14) | `lib/platform/comms/http.ts`, `lib/platform/analytics/{measurements-read,conversion-detail}-service.ts`, dashboard handoffs | Inbox detail, connections authorization, CRM comms handoff, analytics drill-down | MERGED PR #151 @ `061113b` | No live dispatch; flags OFF |
| API auth alignment (Batch 15) | `lib/platform/{crm,social}/http.ts`, route `*RouteError` wiring | Stable 401 on AuthError; social OPEN-001 before backend flag | MERGED PR #152 @ `2c770628` | No flag/eligibility changes |
| Marketing & social execution summary (Batch 3) | `lib/platform/marketing-execution/**`, `GET /api/v1/marketing/execution/summary` | Guarded workflow counts, review evidence, CRM audience planning, Postiz readiness slices | MERGED PR #118 / #120 | Planning-only; no publish/send/charge |
| Business command center UI | `app/[locale]/dashboard/business/**`, `components/business/**`, `lib/business-ui/**` | Client overview via session-scoped API | MERGED Batch 27C @ `828ac12` | — |
| Managed-site lead intake | `lib/platform/site-leads/**`, `/api/v1/site-leads/**` | Signed site intake + CRM qualification inbox + funnel report | MERGED 28A–30A.1 @ `cb8d785` | `SITE_LEAD_INTAKE_ENABLED` default OFF; migrations in Git only |
| Managed-site form connector | `lib/platform/site-leads/connector/**` | Server-side HMAC submit to intake | MERGED 29A/29A.1 @ `3905994` | No customer site wiring |
| Lead funnel reporting (30A) | `lib/platform/site-leads/funnel-*`, `GET /api/v1/site-leads/funnel-report`, CRM slice in business overview | Read-only `ManagedSiteLead` aggregates | MERGED Batch 30A @ `cb8d785` | Reporting does not require intake activation |
| Lead funnel dashboard UI (30C) | `components/crm/lead-funnel-*`, `lib/crm-ui/lead-funnel.ts`, `/dashboard/crm/leads/funnel` | Customer CRM funnel charts wired to 30A API | MERGED Batch 30C @ `3a7d011` | UI only; not production acceptance |
| Controlled staging / pilot readiness (31) | `lib/platform/pilot/*`, `scripts/migration-rehearsal.ts`, `scripts/synthetic-customer-pilot-report.ts` | Migration matrix, staging assess, synthetic workflow | MERGED Batch 31 + 31.1 @ `93e3010` | No staging DB provisioned |
| Staging pilot tenant fixture plan (41) | `lib/platform/pilot/staging-pilot-fixture-plan.ts`, `scripts/staging-pilot-fixture-plan.ts` | Dry-run planner for `acct_pilot_staging_a` / `_b` | MERGED Batch 41 @ `9d32717` (PR #102) | `pnpm pilot:staging-fixture-plan`; no DB writes |
| Staging pilot fixture provision (42) | `lib/platform/pilot/staging-pilot-fixture-{inspect,reconcile,execute,provision}.ts`, `staging-pilot-operator-checklist.ts`, `scripts/staging-pilot-fixture-provision.ts` | Guarded apply + inventory on staging ref `vcgibefnhneaqhcguhnt` | MERGED Batch 42 @ `bb7165f` (PR #103) | `pnpm pilot:staging-fixture-provision` (default dry-run); apply needs owner env + `--confirm-staging-provision` |
| Staging pilot provision safeguards (43) | `staging-pilot-fixture-collision.ts`, Batch 43 tests | Collision preflight + execute/guard test coverage | MERGED Batch 43 @ `19b935a` (PR #104) | PRE-001..003 on `main`. Live apply still owner-gated |
| CRM page entitlement (Issue #105) | `lib/platform/crm/page-entitlement.ts`, `app/[locale]/dashboard/crm/layout.tsx`, `components/crm/crm-locked-state.tsx`, [`CRM-PAGE-ENTITLEMENT-CONTRACT.md`](platform/docs/CRM-PAGE-ENTITLEMENT-CONTRACT.md) | OPEN-001 page decision + gated CRM layout. CRM HTTP gate unchanged | [PR #106](https://github.com/Holagpt-ai/webxxl-website-system/pull/106) **MERGED** @ `e37f0a0` | No flag change. Pilot A/B core acceptance passed; Issue #105 other tests remain open |
| Release readiness / staging acceptance (38) | `lib/platform/pilot/release-*`, `staging-rollout-checklist.ts`, `scripts/release-readiness.ts` | Ordering safeguards, AI/workflow guardrails, rollout checklist | MERGED Batch 38 @ `2656eeb` (PR #90) | `pnpm release:readiness`; no production migrate |
| Commerce wallet fulfillment integrity (32) | `lib/platform/commerce/reconciliation-report.ts`, `lib/platform/commerce/financial-boundaries.ts`, admin reconciliation route | Bounded reconciliation read model; no live checkout | MERGED Batch 32 @ `b8e58df` | Corrective wallet/commerce mutations remain gated |
| Google SEO/analytics connection readiness (33) | `lib/platform/google/*`, `/api/v1/seo/sites/*/google/readiness`, `/api/v1/analytics/accounts/*/google/readiness` | GSC/GA4/GBP stored connection assess; reuses `SiteAnalyticsConnection` | MERGED Batch 33 @ `1ae7c0a` | `GOOGLE_PROVIDER_READINESS_ENABLED` default OFF; no live OAuth |

## Analytics flags on this source tree

From `config/analytics-backend.ts` and `config/features.ts`, read on 2026-10-25:

| Flag | Source default |
|---|---|
| `features.analyticsBackend` | `false` |
| `ANALYTICS_BACKEND_ENABLED` | off |
| `ANALYTICS_INGESTION_ENABLED` | off |
| `ANALYTICS_FIRST_PARTY_CAPTURE_ENABLED` | off |
| `ANALYTICS_PROVIDER_FETCH_ENABLED` | off |
| `ANALYTICS_GSC_LIVE_TRANSPORT_ENABLED` | off |

Production environment values were not read. Do not describe these as activated.

## CRM, Marketing, Social, and SEO flags on this source tree

Read from `config/crm-backend.ts`, `config/mkt-backend.ts`, `config/social-marketing.ts`, and `config/seo-backend.ts` on 2026-10-26. The customer UI contract is [`platform/docs/BATCH16-CUSTOMER-BUSINESS-WORKSPACE-CONTRACT.md`](platform/docs/BATCH16-CUSTOMER-BUSINESS-WORKSPACE-CONTRACT.md). Production values were not read.

| Flag | Source default |
|---|---|
| `CRM_BACKEND_ENABLED`, `CRM_IMPORT_ENABLED`, `CRM_EXPORT_ENABLED`, `CRM_EXTERNAL_SYNC_ENABLED`, `CRM_AI_ACTIONS_ENABLED` | off |
| `MKT_BACKEND_ENABLED`, `MKT_DRAFT_PREPARATION_ENABLED`, `MKT_APPROVAL_WORKFLOW_ENABLED`, `MKT_LEAD_MONITOR_ENABLED`, `MKT_AI_GENERATION_ENABLED`, `MKT_EXTERNAL_HANDOFF_ENABLED`, `MKT_AUTOMATED_EXECUTION_ENABLED` | off |
| `SOCIAL_MARKETING_ENABLED`, `POSTIZ_API_ENABLED`, `POSTIZ_LIVE_PUBLISHING_ENABLED`, `SOCIAL_AUTOMATED_APPROVAL_ENABLED`, `SOCIAL_OAUTH_CONNECT_ENABLED` | off |
| `TWILIO_LIVE_TRANSPORT_ENABLED`, `RESEND_LIVE_TRANSPORT_ENABLED` | off |
| `SEO_BACKEND_ENABLED`, `SEO_CRAWLER_ENABLED`, `SEO_GSC_API_ENABLED`, `SEO_GOOGLE_OAUTH_ENABLED`, `SEO_GA4_API_ENABLED`, `SEO_GBP_API_ENABLED`, `SEO_PLACES_API_ENABLED`, `SEO_RANK_PROVIDER_ENABLED`, `SEO_AI_EXECUTION_ENABLED` | off |

OPEN-001 **RESOLVED** (**SUBSCRIBER_ONLY** on `main` @ `c6d122` via `lib/platform/open001/`). Module APIs require qualifying website subscription evidence per `CustomerAccount` even when backend flags are on. **`ALL_SIGNUPS`** / **`HYBRID`** remain inactive future options. This table does not enable any flag.

## CRM customer HTTP (Batch 17A)

Session-scoped `CustomerAccount`; gates via `requireCrmApiActor` (`CRM_BACKEND_ENABLED` + entitlement + permission).

| Method | Path | Permission | Notes |
|---|---|---|---|
| GET | `/api/v1/crm/contacts` | `crm.read` | Optional `q`/`search`, `cursor`, `take`; response `{ contacts, nextCursor? }` |
| PATCH | `/api/v1/crm/deals/[id]/stage` | `crm.write` | Body `{ stageId }`; transactional stage history |
| PATCH | `/api/v1/crm/tasks/[id]` | `crm.write` | Task lifecycle; assignee change owner/staff only |
| GET | `/api/v1/crm/contacts/[id]/consent` | `crm.read` | Consent history + suppressions |
| POST | `/api/v1/crm/contacts/[id]/consent` | `crm.consent.manage` | Append consent; `GRANTED` requires evidence |
| POST | `/api/v1/crm/contacts/[id]/suppression` | `crm.consent.manage` | Append suppression; does not auto-clear on new consent |

UI binding contract: [`platform/docs/BATCH17B-CRM-UI-INTEGRATION-CONTRACT.md`](platform/docs/BATCH17B-CRM-UI-INTEGRATION-CONTRACT.md).

## Customer dashboard context (Batch 10B)

Contract: [`platform/docs/BATCH10B-CUSTOMER-DASHBOARD-INTEGRATION.md`](platform/docs/BATCH10B-CUSTOMER-DASHBOARD-INTEGRATION.md). Services: `lib/platform/customer-dashboard/*`, `lib/portal/active-managed-site.ts`, `lib/portal/dashboard-revalidate.ts`.

| Method | Path | Auth | Notes |
|---|---|---|---|
| GET | `/api/v1/portal/dashboard-context` | `requireCustomerMembership` | Module handoffs + active project/site selection; optional `customerAccountId` must match session |

## CRM company / custom fields / suppression lift (Batch 10A)

Contract: [`platform/docs/BATCH10A-CRM-COMPANY-CUSTOM-FIELDS.md`](platform/docs/BATCH10A-CRM-COMPANY-CUSTOM-FIELDS.md). **MERGED** PR #146 @ `142395b`. Flags unchanged. Migration `20261123120000_batch10a_crm_company_suppression_lift` in Git only.

| Method | Path | Permission | Notes |
|---|---|---|---|
| GET | `/api/v1/crm/companies/[id]` | `crm.read` | Tenant-scoped company, linked contacts, recent deals |
| PATCH | `/api/v1/crm/companies/[id]` | `crm.write` | Company fields + scalar `customFields` |
| POST | `/api/v1/crm/companies/[id]/contacts` | `crm.write` | Same-account contact link; idempotent |
| DELETE | `/api/v1/crm/companies/[id]/contacts/[contactId]` | `crm.write` | Unlink only |
| PATCH | `/api/v1/crm/contacts/[id]` | `crm.write` | Also accepts `customFields` |
| POST | `/api/v1/crm/contacts/[id]/suppression/lift` | `crm.consent.manage` | Deactivates suppression; does not grant consent |

## CRM data operations (Batch 23)

Services: `lib/platform/crm/import-analysis.ts`, `import-export-service.ts`, `export-pagination.ts`, `segment-engine.ts`, `segment-service.ts`, `dedup-service.ts`. Flags unchanged (`CRM_IMPORT_ENABLED`, `CRM_EXPORT_ENABLED` default off).

| Method | Path | Permission | Notes |
|---|---|---|---|
| POST | `/api/v1/crm/imports/preview` | `crm.import` | Row-level dispositions, in-file/existing duplicate detection, normalized preview rows |
| POST | `/api/v1/crm/imports/commit` | `crm.import` | Idempotent commit; returns `{ committed, skipped, rejected, duplicates, jobId }`; no consent grants |
| POST | `/api/v1/crm/exports` | `crm.export` | Stable ascending `id` cursor pages; CSV formula escape preserved |
| GET | `/api/v1/crm/segments/[id]` | `crm.read` | Evaluate saved segment; matched + account summaries |
| PATCH | `/api/v1/crm/segments/[id]` | `crm.admin` | Update name/filter |
| DELETE | `/api/v1/crm/segments/[id]` | `crm.admin` | Delete segment + members |
| GET | `/api/v1/crm/merge-proposals` | `crm.read` | List pending merge proposals |
| POST | `/api/v1/crm/merge-proposals` | `crm.admin` | Create merge proposal |
| POST | `/api/v1/crm/merge-proposals/[id]` | `crm.admin` | Body `{ action: "approve" \| "reject" }`; account-scoped merge audit |

## Marketing customer HTTP (MKT-08 + Batch 18A + Batch 11 handoffs)

Session-scoped `CustomerAccount`; gates via `requireMktApiActor` (`MKT_BACKEND_ENABLED` + entitlement + permission). Contract: [`platform/docs/BATCH11-MARKETING-ARTIFACTS-REVIEWS.md`](platform/docs/BATCH11-MARKETING-ARTIFACTS-REVIEWS.md).

| Method | Path | Permission | Notes |
|---|---|---|---|
| GET | `/api/v1/marketing/artifacts` | `marketing.read` | Account-wide list; filters + cursor; each row `destination`; response `navigation` workspaces |
| GET | `/api/v1/marketing/reviews` | `marketing.read` | Approval inbox; `effectiveStatus`, `allowedActions`, `destination`; `navigation` workspaces |
| GET | `/api/v1/marketing/reviews/[id]` | `marketing.read` | Review detail + `destination` |
| GET | `/api/v1/marketing/requests/[id]/artifacts` | `marketing.read` | Request-scoped list (unchanged) |
| GET | `/api/v1/marketing/artifacts/[id]` | `marketing.read` | Detail + revisions (unchanged) |
| POST | `/api/v1/marketing/artifacts/[id]/submit-review` | `marketing.artifact.review` | Requires `MKT_APPROVAL_WORKFLOW_ENABLED`; atomic with artifact status |
| POST | `/api/v1/marketing/reviews/[id]/decide` | `marketing.artifact.review` | Human-only; transactional CAS |

UI binding contract: [`platform/docs/BATCH18B-MARKETING-UI-INTEGRATION-CONTRACT.md`](platform/docs/BATCH18B-MARKETING-UI-INTEGRATION-CONTRACT.md).

## SEO customer HTTP (SEO-07 + Batch 19A)

Session-scoped `CustomerAccount`; gates via `requireSeoApiActor` (`SEO_BACKEND_ENABLED` + entitlement + permission). Stored reads only — no live Google on GET.

| Method | Path | Permission | Notes |
|---|---|---|---|
| GET | `/api/v1/seo/sites/[siteId]/overview` | `seo.read` | `SeoSiteOverviewDto`; GSC section from `loadGscStoredSiteBundle` + `buildGscPerformanceFromObservations` |
| GET | `/api/v1/seo/sites/[siteId]/performance` | `seo.read` | `{ gsc, limitations }` aggregate |
| GET | `/api/v1/seo/sites/[siteId]/keywords` | `seo.read` | Per-query stored rows; cursor + search; shared GSC context |
| GET | `/api/v1/seo/sites/[siteId]/opportunities` | `seo.read` | Cursor pagination; optional state/severity/confidence filters |
| GET | `/api/v1/seo/sites/[siteId]/google/readiness` | `seo.read` | Batch 33 stored GSC/GA4/GBP readiness (`GOOGLE_PROVIDER_READINESS_ENABLED`) |
| POST | `/api/v1/seo/sites/[siteId]/google/readiness/assess` | `seo.configure` | Bounded readiness operation; client `Idempotency-Key` (8–128 chars); tenant-scoped sync key; no live Google fetch |

Shared loader: `lib/platform/seo/gsc-site-read.ts` (connection + latest matching `SeoSnapshot` + keyword window). Marketing create validates `seoOpportunityId` against account and site in `request-service.ts`.

UI binding contract: [`platform/docs/BATCH19B-LOCAL-SEO-UI-INTEGRATION-CONTRACT.md`](platform/docs/BATCH19B-LOCAL-SEO-UI-INTEGRATION-CONTRACT.md).

Batch 15 (merged as PR #51) adds signed capture (`POST /api/v1/analytics/capture/events`), authenticated sync worker (`x-automation-worker-secret`), PostgreSQL capture rate windows, and honest provider sync states (no fabricated `COMPLETED`). Live GSC HTTP requires SEO flags plus `ANALYTICS_PROVIDER_FETCH_ENABLED`, `WORKFLOW_EXTERNAL_EFFECTS_ENABLED`, and `ANALYTICS_GSC_LIVE_TRANSPORT_ENABLED`. Those flags stay off in source. The merge does not show a production migration or a connected provider.

## Migrations in the repository

`prisma/migrations/` includes `20261021120000_analytics14_foundation`, `20261025120000_analytics15_ingestion`, and `20261025180000_analytics151_rate_limit`. A folder in Git is not an applied production migration.

## Secrets

Record secret names, environment, owner, and the time of verification. Do not record token values, query-string secrets, or customer content in this file.
