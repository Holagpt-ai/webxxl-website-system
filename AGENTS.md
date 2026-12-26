# Webstar Agent Instructions — Mandatory

Scope: this repository and all assistant/coding-agent work on Webstar (product). The GitHub repository may still be named `webxxl-website-system` until a separate rename.

> Rebranded to Webstar Dec 2026. Operational env vars prefer `WEBSTAR_*`; code reads legacy `WEBXXL_*` when the new name is unset.

## Startup

Read `README.md`, `docs/PROJECT_MEMORY.md`, `docs/SESSION_HANDOFF.md`, `docs/platform/docs/00-SESSION-START.md`, `docs/platform/docs/01-MASTER-TAD.md`, and the relevant domain file(s). When proposing a change, first verify live GitHub `main` and affected source; treat repository docs as context, not proof of deploy status.

Start with a compact status: current source SHA, active batch, known production evidence or UNVERIFIED, changed ownership surfaces, explicit exclusions. A successful Vercel production deployment records that SHA only. It does not prove migrations, flags, or provider activation.

## Evidence hierarchy (CONTINUITY-02)

1. **GitHub** — source code, commits, pull requests, and versioned documentation in the repository.
2. **Vercel** — deployed application SHA and deployment records (SHA only unless separately verified).
3. **Repository documentation** — must align with verified GitHub/Vercel facts; never silently reconciled from chat memory.
4. **ChatGPT / v0.app** — coordination and handoff only; not proof of merge, deploy, migration, or activation.

Cursor performs repository documentation and Git edits. v0.app does not edit backend or continuity files. Correct documentation drift before unrelated development. `docs/PROJECT_MEMORY.md` and `docs/SESSION_HANDOFF.md` share one **canonical checkpoint** block (six fields: checkpoint, GitHub SHA + active PR, production deployment, last updated, next task/platform, open blockers). Update both together in the same commit when checkpoint facts change.

## Binding constraints

1. Cursor owns backend, schema/Prisma/Supabase, workers, APIs, integration logic, tests, documentation/CI, Git and deployment automation. v0.app owns UI/UX for public, customer and admin experiences. No overlapping file edits.
2. Preserve existing portal screens, localization (English and Spanish), account/project memberships, deployment-specific approval, separate owner-content approval and independent DNS cutover authorization.
3. Operational tenant boundary = `CustomerAccount`. `BillingGroup` is permitted payer aggregation only, never sibling customer-data access. Do not cross business consent, CRM, provider or data scopes.
4. Existing `docs/platform/` Master TAD is canonical approved design. Operational docs here summarize/link; do not independently change TAD requirements, pricing or policy.
5. Do not invent events, analytics, AI execution, provider capabilities, approval, or deployment state. Use explicit UNKNOWN/UNVERIFIED and evidence links.
6. Never run production migrations, flags, live sends, billing, external-account connection, schedules, provisioning, public publishing or DNS cutovers without separate explicit owner authorization.
7. Do not introduce parallel worker engines, duplicate payment ownership or a replacement CRM architecture without an approved ADR and bounded proof.
8. Cursor uses large cohesive, non-overlapping implementation batches, focused tests, and owner-review PRs. Do not expand into recurring broad audits or infrastructure troubleshooting unless a release gate requires it.
9. For consequential architecture/vendor/security/commercial changes, check legacy ADR-001..017 in `docs/platform/docs/15-DECISIONS-CHANGELOG.md` and new `docs/adr/INDEX.md`; create a new PROPOSED ADR only if no existing decision covers the change. No ADR can be marked APPROVED without explicit owner approval evidence and canonical log update. Never turn a proposed ADR into implementation authorization.

## Mandatory change housekeeping

Every significant architecture PR must cite its ADR ID (or a legacy decision ID), and ordinary PRs must state when an ADR is not required. Each PR must update only impacted operational docs. Source-impact matrix: route/nav → `ROUTE_MAP`; provider/data/worker → `DATA_AND_SERVICES`; decision/scope → `PROJECT_MEMORY` and existing `docs/platform/docs/15-DECISIONS-CHANGELOG.md`; release → `DEPLOYMENT_STATUS` only after evidence; defect/defer → `ISSUE_REGISTER`; every completed batch → `CHANGELOG` and `SESSION_HANDOFF`.

End each session with one copyable handoff: exact repo, branch, SHA, PR, merged/production/flag/migration states, changed files, tests, blockers, next action, owner and prohibited actions. Do not describe unmerged code as shipped.

## Cross-session commands

**WEBXXL HANDOFF** is the command for the final session record. Include the verified GitHub `main` SHA; branch, pull request, head SHA, and merge status; last completed batch; changes and validations; deployment, migration, feature-activation, and provider states; new architectural or owner decisions; blockers, pending issues, and deliberate deferrals; the exact next assignment and responsible platform; and repository synchronization status. Cursor updates the affected living-blueprint files in the working pull request before reporting engineering completion. An open pull request is not merged.

At session start run **`pnpm continuity:start`**; after material PR/merge/deploy transitions run **`pnpm continuity:checkpoint`**; before handoff run **`pnpm continuity:close`** (read-only). All three share one engine and return **SYNCHRONIZED**, **PENDING_REPOSITORY_SYNC**, or **CONFLICT** with `reasonCode` and evidence-as-of timestamps. Fix deterministic **CONFLICT** in the same pull request before declaring engineering complete. See [`docs/CONTINUITY-04-SESSION-LIFECYCLE.md`](docs/CONTINUITY-04-SESSION-LIFECYCLE.md).

**PENDING REPOSITORY SYNC** marks a material decision, status change, or implementation handoff that exists in ChatGPT or v0.app and is not yet in GitHub. Each item names what must be synchronized, the repository file that receives it, the responsible platform, and the next action. Clear the marker only after that update is committed and the pull request or merge is recorded.

Cursor owns repository documentation and Git synchronization. v0.app supplies an exact UI delivery handoff with edited paths and verification evidence, and Cursor reconciles it into GitHub. ChatGPT coordinates, identifies discrepancies, and writes handoffs. ChatGPT does not claim that a session end wrote the repository or that session end was detected automatically. No overlapping Cursor and v0.app file edits.

## Cursor Cloud Workforce (supervised V1)

Five on-demand Cursor Cloud Agent roles (Project Manager, Engineer, QA Reviewer, Documentation, Operations) are defined in [`docs/cursor-cloud-workforce/README.md`](docs/cursor-cloud-workforce/README.md). They extend these instructions and AGENT-03; they do not enable live workforce execution, schedules, or automations until a separate owner gate.
