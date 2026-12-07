# Route and Navigation Register

**Inventory date:** 2026-10-29 · **Source:** integration branch over `main` `69981c4c9576e8cc43ebe83aa2b486f27db5a6f3` · **Checker:** `scripts/validate-routes.mjs`

Locales are `en` (unprefixed) and `es` (`/es/...`), via `proxy.ts` and `app/[locale]`. A nav href is unprefixed. The checker strips `[locale]` and requires an exact `page.tsx`. Dynamic segments such as `[siteId]` are real routes; they are not treated as broken links.

Registered navigation sources:

- `config/navigation.ts` — public header
- `lib/portal/modules.ts` — customer dashboard
- `components/admin/shell.tsx` — admin shell

## Public pages

| Path | Source page | Indexing | State |
|---|---|---|---|
| `/` | `app/[locale]/page.tsx` | Sitemap static path | MERGED |
| `/solutions`, `/solutions/[slug]` | `app/[locale]/solutions` | Index in sitemap; slugs come from content | MERGED |
| `/industries`, `/industries/[slug]` | `app/[locale]/industries` | Index in sitemap | MERGED |
| `/crm` | `app/[locale]/crm/page.tsx` | Public marketing page, not the CRM API | MERGED |
| `/hosting`, `/domains` | matching `page.tsx` | Sitemap static paths | MERGED |
| `/case-studies`, `/blog` and `[slug]` | matching pages | Sitemap; slugs from content | MERGED |
| `/pricing`, `/about`, `/contact`, `/get-started` | matching pages | Sitemap static paths | MERGED |
| `/support` | `app/[locale]/support/page.tsx` | Added to the sitemap only when `features.support` is on (it is `true` in source) | MERGED |
| `/privacy`, `/terms`, `/accessibility` | matching pages | Added from `content/legal`, not the static array | MERGED |
| `/login` | `app/[locale]/login/page.tsx` | `noindex`; `robots.ts` disallows `/login` | MERGED |
| catch-all | `app/[locale]/[...rest]/page.tsx` | Not a sitemap target | MERGED |

## Customer dashboard

All of these exist as `app/[locale]/dashboard/**/page.tsx`. They are authenticated and `noindex` from `app/[locale]/dashboard/layout.tsx`. State: MERGED in source and included in production SHA `c0a21db`. Activation of module data is separate.

`/dashboard`, `/dashboard/project`, `/dashboard/sites`, `/dashboard/sites/[siteId]`, `/dashboard/files`, `/dashboard/messages`, `/dashboard/approvals`, `/dashboard/requests`, `/dashboard/review`, `/dashboard/support`, `/dashboard/services`, `/dashboard/marketplace`, `/dashboard/billing`, `/dashboard/analytics`, `/dashboard/ai-employees`, `/dashboard/notifications`, `/dashboard/settings/notifications`, `/dashboard/infrastructure`, `/dashboard/infrastructure/domains`, `/dashboard/infrastructure/email`, `/dashboard/infrastructure/hosting`.

**Batch 16 customer workspaces (MERGED on `main`, PR #54):** 25 locked routes under `/dashboard/crm/**` (9 pages), `/dashboard/marketing/**` (10 pages), and `/dashboard/seo/**` (6 pages). English unprefixed and Spanish `/es/dashboard/...` variants resolve via `app/[locale]/dashboard/`. Dynamic segments: `/dashboard/crm/contacts/[contactId]`, `/dashboard/crm/companies/[companyId]` (**Batch 10A UI**, MERGED PR **#153**), `/dashboard/marketing/requests/[requestId]`, `/dashboard/marketing/deliverables/[artifactId]`, `/dashboard/marketing/campaigns/[campaignId]`. `/dashboard/social` is not part of Batch 16. **Batch 28C:** `/dashboard/crm/leads` (Lead Inbox UI). **Batch 30C:** `/dashboard/crm/leads/funnel` (Lead Funnel reporting UI; EN unprefixed, ES `/es/dashboard/crm/leads/funnel`). CRM workspace subnav: Website Leads → Lead Funnel.

**Consolidated v0 UI Batches 10A–14 (MERGED PR #153 @ `f52ed8f`):** Dashboard shell **managed-site switcher** (Batch 10B); CRM company detail + custom fields + suppression lift UI (10A); marketing artifact/review/campaign handoffs (11–12); SEO intelligence panels + Google readiness (13); communications provider readiness + contact handoff + analytics acquisition/measurement/conversion drill-downs on `/dashboard/analytics` (14). Shared entitlement: `CRM_DASHBOARD_PAGE_PATHS` includes `/dashboard/crm/companies/[companyId]`. Record: [`BATCH10-14-V0-CONSOLIDATED-INTEGRATION.md`](BATCH10-14-V0-CONSOLIDATED-INTEGRATION.md).

**Batch 24B CRM workflow UI (MERGED PR #68):** `/dashboard/crm/merges` (merge review); Contacts links to merges. Import and Segments pages extended for Batch 23 API contracts (v0 @ `bc531bb`).

**Batch 25 + 25.1 CRM audience planning APIs (MERGED PR #69, PR #70):** `GET /api/v1/marketing/crm-segments`, `POST /api/v1/marketing/crm-segments/[segmentId]/audience-preview`; `POST /api/v1/marketing/requests` accepts `crmSegmentId` with `CAMPAIGN_PREPARATION`. Contract: [`docs/platform/docs/MKT-25-CRM-AUDIENCE-PLANNING-API-CONTRACT.md`](platform/docs/MKT-25-CRM-AUDIENCE-PLANNING-API-CONTRACT.md).

**Batch 26B CRM audience planning UI (MERGED PR #71):** Marketing Studio **Requests** and **Request detail** wire segment list, audience preview, and segment-linked `CAMPAIGN_PREPARATION` drafts (v0 Batch 26A @ `110c071c`).

**Batch 27A/27A.2 Business Command Center backend (MERGED on `main`):** `GET /api/v1/business/overview` — read-only cross-module action summary. Contract: [`docs/platform/docs/BATCH27A-BUSINESS-COMMAND-CENTER-API-CONTRACT.md`](platform/docs/BATCH27A-BUSINESS-COMMAND-CENTER-API-CONTRACT.md). Does not replace `/dashboard` project Action Center.

**Batch 27B/27C Business Command Center UI (MERGED PR #74):** `/dashboard/business` (EN), `/es/dashboard/business` (ES) — v0 @ `25220431`; uses overview API and `{ value, scope }` summary metrics. Project overview remains `/dashboard`.

**Batch 20C communications workspace (MERGED PR #62):** `/dashboard/communications`, `/dashboard/communications/conversations/[id]`, `/dashboard/communications/connections` (v0 Batch 20B UI + Cursor nav). Project messaging remains `/dashboard/messages`.

`getDashboardNavModules()` includes CRM → `/dashboard/crm`, **Communications** → `/dashboard/communications`, Marketing Studio → `/dashboard/marketing`, and Local SEO → `/dashboard/seo`, plus the overview, project, core portal, marketplace, billing, analytics, and AI employees routes. Infrastructure and notification links are present in source because `infrastructureManagement` and `automationNotifications` are `true` in `config/features.ts`. Registry keys such as `scheduler` have no `route` and are not pages. Nav visibility is not authorization; CRM, Marketing, and SEO APIs remain flag-disabled at source defaults.

**Issue #105 CRM page entitlement:** `resolveCrmPageEntitlement()` in `lib/platform/crm/page-entitlement.ts` is the server decision for `/dashboard/crm` and the nested pages under it (English unprefixed, Spanish `/es/...`). Direct nested URLs use the same decision via `crmPageGateForPath`. v0.app still has to consume that decision in `app/[locale]/dashboard/crm/layout.tsx`. Until that layout change, the route files themselves are unchanged. Contract: [`docs/platform/docs/CRM-PAGE-ENTITLEMENT-CONTRACT.md`](platform/docs/CRM-PAGE-ENTITLEMENT-CONTRACT.md).

## Admin

`noindex` from `app/[locale]/admin/layout.tsx`. Shell links resolve to pages: `/admin`, `/admin/customers`, `/admin/leads`, `/admin/service-orders`, `/admin/commerce`, `/admin/infrastructure`, `/admin/automation`, `/admin/projects`, `/admin/sites`, `/admin/approvals`, `/admin/requests`, `/admin/support`. Detail routes (`[customerId]`, `[leadId]`, `[projectId]`, `[siteId]`, `[orderId]`) and `/admin/onboarding` exist and are not top-level shell hrefs.

## API families

Route handlers under `app/api`, MERGED, not indexed:

| Family | Path prefix |
|---|---|
| Auth | `/api/auth/[...nextauth]` |
| Workers | `/api/automation/worker`, `/api/automation/workflow-worker`, `/api/v1/analytics/sync/worker` |
| Analytics | `/api/v1/analytics/accounts/[accountId]/{overview,properties,traffic,search,local,conversions,trends,sync-status}` |
| Commerce and wallet | `/api/v1/commerce/*`, `/api/v1/admin/commerce/*`, `/api/v1/billing-groups/*`, `/api/v1/wallet/*` |
| CRM, marketing, social, SEO | `/api/v1/crm/*`, `/api/v1/marketing/*`, `/api/v1/social/*`, `/api/v1/seo/*` |
| Business overview (Batch 27A) | `/api/v1/business/overview` |
| Customer operations summary (Batch 1) | `GET /api/v1/customer-operations/summary` — [`BATCH1-CUSTOMER-OPERATIONS-API-CONTRACT.md`](platform/docs/BATCH1-CUSTOMER-OPERATIONS-API-CONTRACT.md) |
| Marketing execution summary (Batch 3) | `GET /api/v1/marketing/execution/summary` — [`BATCH3-MARKETING-EXECUTION-API-CONTRACT.md`](platform/docs/BATCH3-MARKETING-EXECUTION-API-CONTRACT.md) |
| Site intelligence summary (Batch 2) | `GET /api/v1/site-intelligence/sites/[siteId]/summary` — [`BATCH2-SITE-INTELLIGENCE-API-CONTRACT.md`](platform/docs/BATCH2-SITE-INTELLIGENCE-API-CONTRACT.md) |
| Business Command Center UI (Batch 27C) | `/dashboard/business` |
| Managed-site lead intake (Batch 28A) | `POST /api/v1/site-leads/intake` |
| Managed-site lead inbox (Batch 28A) | `/api/v1/site-leads`, `/api/v1/site-leads/summary`, `/api/v1/site-leads/[id]/*` |
| Managed-site lead funnel report (Batch 30A) | `GET /api/v1/site-leads/funnel-report` — [`BATCH30A-LEAD-FUNNEL-REPORTING-API-CONTRACT.md`](platform/docs/BATCH30A-LEAD-FUNNEL-REPORTING-API-CONTRACT.md) |

Batch 18A Marketing extensions (backend; UI in Batch 18B): `GET /api/v1/marketing/artifacts` (account-wide list, cursor pagination), `GET /api/v1/marketing/reviews` (approval inbox). Existing per-request artifact and decide routes unchanged.

Batch 19A SEO extensions (backend MERGED PR #59): `GET /api/v1/seo/sites/[siteId]/keywords` (stored GSC per-query rows, cursor + search); overview and performance reuse `loadGscStoredSiteBundle`; opportunities list adds cursor and optional `state`/`severity`/`confidence` filters.

Batch 13 SEO intelligence (MERGED PR #150): `GET .../keywords/intelligence`, `GET .../competitors/[competitorId]`, `GET .../crawl-runs`, `GET .../crawl-runs/[runId]`, `GET .../google/oauth-handoff`; connections GET adds `authorization` contract. UI panels: consolidated v0 PR.

Consolidated integration execution (MERGED PR #156 @ `77b214f`; provider completion PR #159 @ `f5001e2`): Social `POST /api/v1/social/campaigns/[id]/schedule`, `POST /api/v1/social/publications/[id]/reconcile`, `POST /api/v1/social/channels/discover` (Postiz read-only), OAuth `GET|POST /api/v1/social/connections/oauth/{start,callback}`; SEO `POST /api/v1/seo/sites/[siteId]/connect/[source]`, `GET /api/v1/seo/sites/[siteId]/google/oauth/callback`, `POST .../crawl-runs/[runId]/execute`, opportunity lifecycle on `.../opportunities/[opportunityId]`; Comms `POST /api/v1/communications/intents/[id]/dispatch`, `GET|POST /api/v1/communications/campaigns` + `[id]` approve/dispatch/cancel, `POST /api/v1/communications/connections/sync`, `POST /api/v1/communications/dispatch-attempts/[attemptId]/delivery-reconcile`; Integrations `GET /api/v1/integrations/batch1-operational/summary`. Execution flags default off.

Batch 19B+19C Local SEO UI (MERGED PR #60): `/dashboard/seo`, `/dashboard/seo/keywords`, `/dashboard/seo/opportunities` wired to 19A APIs via `lib/local-seo-ui/**` and `components/local-seo/**` (v0 commit `59315094`).

Batch 17A CRM extensions (backend merged; UI wired in Batch 17B/17C integration PR): `GET /api/v1/crm/contacts` (`q`, `cursor`, `take`), `PATCH /api/v1/crm/deals/[id]/stage`, `PATCH /api/v1/crm/tasks/[id]`, `GET|POST /api/v1/crm/contacts/[id]/consent`, `POST /api/v1/crm/contacts/[id]/suppression`.

Batch 10A CRM company / custom fields / suppression lift (MERGED @ `142395b`): `GET|PATCH /api/v1/crm/companies/[id]`, `POST /api/v1/crm/companies/[id]/contacts`, `DELETE /api/v1/crm/companies/[id]/contacts/[contactId]`, contact `PATCH` `customFields`, `POST /api/v1/crm/contacts/[id]/suppression/lift`. Contract: [`BATCH10A-CRM-COMPANY-CUSTOM-FIELDS.md`](platform/docs/BATCH10A-CRM-COMPANY-CUSTOM-FIELDS.md).

Batch 10B customer dashboard context (MERGED @ `b2e2d4a`): `GET /api/v1/portal/dashboard-context`; server actions `switchManagedSiteAction`; cookies `webxxl_active_managed_site`. Contract: [`BATCH10B-CUSTOMER-DASHBOARD-INTEGRATION.md`](platform/docs/BATCH10B-CUSTOMER-DASHBOARD-INTEGRATION.md).

Batch 11 marketing list handoffs (MERGED PR #148): list rows `destination.path`; `navigation` on `GET /api/v1/marketing/artifacts` and `reviews`; dashboard-context `marketingWorkspaces`. UI wiring: consolidated v0 PR. Contract: [`BATCH11-MARKETING-ARTIFACTS-REVIEWS.md`](platform/docs/BATCH11-MARKETING-ARTIFACTS-REVIEWS.md).

Batch 23 CRM data operations (backend; open PR): enriched `POST /api/v1/crm/imports/preview` and `POST /api/v1/crm/imports/commit` outcomes; stable `POST /api/v1/crm/exports` cursor pages; `GET|PATCH|DELETE /api/v1/crm/segments/[id]`; `GET|POST /api/v1/crm/merge-proposals` and `POST /api/v1/crm/merge-proposals/[id]` (`approve`/`reject`).
| Communications and workflows | `/api/v1/communications/*` (incl. Batch 4 `GET /api/v1/communications/execution/summary`), `/api/v1/workflows/*` |
| Customer AI | `/api/v1/customer-ai/accounts/[accountId]/*` |
| AI workforce execution (Batch 6) | `GET /api/v1/ai-workforce/execution/summary`, `POST /api/v1/ai-workforce/execution/preparations`, `POST .../preparations/[preparationId]/approval-issue`, `POST .../preparations/[preparationId]/approval`, `POST /api/v1/ai-workforce/execution/pause` — OPEN-001 `core.crm` + `core.marketing-studio`; staff for issue/bind/pause; [`BATCH6-AI-WORKFORCE-AUTOMATION-API-CONTRACT.md`](platform/docs/BATCH6-AI-WORKFORCE-AUTOMATION-API-CONTRACT.md) |
| Platform admin operations (Batch 7) | `GET /api/v1/admin/operations/summary` — staff-only; optional `customerAccountId` + `managedSiteId` (site must belong to account; mismatch **404**); staff read-only composition context (no borrowed membership); attaches Batches 4–6 execution summaries; [`BATCH7-PLATFORM-ADMIN-OPERATIONS-API-CONTRACT.md`](platform/docs/BATCH7-PLATFORM-ADMIN-OPERATIONS-API-CONTRACT.md) |
| Admin unified operations UI (Batch 7B) | `/admin`, `/es/admin` — `AdminOperationsSummary` → summary API; `/admin/customers/[customerId]` — same API + tenant-scoped managed-site selector | v0 components; Cursor integration tests | [`BATCH7B-ADMIN-UI-INTEGRATION-CONTRACT.md`](platform/docs/BATCH7B-ADMIN-UI-INTEGRATION-CONTRACT.md) |
| AI Employees execution readiness UI (Batch 7B) | `/dashboard/ai-employees`, `/es/dashboard/ai-employees` — `ExecutionReadiness` → `GET /api/v1/ai-workforce/execution/summary` | Slice-gated; disclosure banner; no live-execution claims | [`BATCH6-AI-WORKFORCE-AUTOMATION-API-CONTRACT.md`](platform/docs/BATCH6-AI-WORKFORCE-AUTOMATION-API-CONTRACT.md) |
| Public pricing → intake (Batch 7C) | `/pricing` → `getPlanActionHref` → `/get-started?plan=`; quote CTA via `config/ctas` | Plan/intent/industry query continuity; no checkout route | [`BATCH7B-ADMIN-UI-INTEGRATION-CONTRACT.md`](platform/docs/BATCH7B-ADMIN-UI-INTEGRATION-CONTRACT.md) § Batch 7C |
| Files | `/api/files/[fileId]` |

Planned screens in [`docs/platform/docs/05-SITEMAP-WIREFRAMES.md`](platform/docs/05-SITEMAP-WIREFRAMES.md) are targets until a `page.tsx` exists. The checker does not invent those paths.

Batch 16A contract: [`docs/platform/docs/BATCH16-CUSTOMER-BUSINESS-WORKSPACE-CONTRACT.md`](platform/docs/BATCH16-CUSTOMER-BUSINESS-WORKSPACE-CONTRACT.md). Implementation is on the Batch 16B + 16C integration pull request (open for owner review).
