# Webstar — Website & Business Operations Platform

**Repository:** [`Holagpt-ai/webxxl-website-system`](https://github.com/Holagpt-ai/webxxl-website-system) (GitHub name unchanged) · **Primary branch:** `main` · **Product:** Webstar · **Public site:** [`https://webstar.website`](https://webstar.website) · **Reconciled:** 2026-12-25.

Webstar is a modular, multi-tenant managed-website and business-operations platform. Source on `main` is not the same thing as an enabled provider, an applied migration, or a verified customer workflow.

> Rebranded to Webstar Dec 2026. Older docs may still reference WebXXL, `webbxxl.com`, or `Holagpt-ai/webxxl-website-system` as historical facts.

## First read

1. [`AGENTS.md`](AGENTS.md) — who edits what, and what a session must not assume.
2. [`docs/PROJECT_MEMORY.md`](docs/PROJECT_MEMORY.md) — current decisions and source checkpoint.
3. [`docs/SESSION_HANDOFF.md`](docs/SESSION_HANDOFF.md) — latest batch, evidence, and next assignment.
4. [`docs/platform/docs/00-SESSION-START.md`](docs/platform/docs/00-SESSION-START.md) and [`docs/platform/docs/01-MASTER-TAD.md`](docs/platform/docs/01-MASTER-TAD.md) — approved target architecture. Do not replace that Master TAD.

## Operational index

- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — short system map.
- [`docs/ROUTE_MAP.md`](docs/ROUTE_MAP.md) — route families and the navigation check.
- [`docs/DATA_AND_SERVICES.md`](docs/DATA_AND_SERVICES.md) — data custody, adapters, workers, flags.
- [`docs/DEPLOYMENT_STATUS.md`](docs/DEPLOYMENT_STATUS.md) — deploy SHA, migrations, and activation kept apart.
- [`docs/ISSUE_REGISTER.md`](docs/ISSUE_REGISTER.md) — open defects, deferrals, and blockers.
- [`docs/CHANGELOG.md`](docs/CHANGELOG.md) — merged source milestones.
- [`docs/RELEASE_GATES.md`](docs/RELEASE_GATES.md) — PR, deploy, and activation gates.
- [`docs/CHATGPT_PROJECT_INSTRUCTIONS.md`](docs/CHATGPT_PROJECT_INSTRUCTIONS.md) — copyable ChatGPT project instructions.
- [`docs/cursor-cloud-workforce/README.md`](docs/cursor-cloud-workforce/README.md) — supervised Cursor Cloud Agent roles (PM, Engineer, QA, Documentation, Operations).
- [`docs/adr/INDEX.md`](docs/adr/INDEX.md) and [`docs/adr/README.md`](docs/adr/README.md) — ADR-018+ registry. ADR-001 through ADR-017 stay in the Master TAD decision log.

## Technical quick start

Next.js App Router 16.3.3, React 19, TypeScript, Prisma 6.19.3, Auth.js (NextAuth), PostgreSQL/Supabase. `package.json` declares `pnpm@12.3.4`.

```bash
pnpm install
pnpm exec prisma generate
pnpm dev
```

Use `pnpm typecheck`, `pnpm test`, and `pnpm build` for the change in front of you. `pnpm db:migrate` writes to a database. Do not run it against production without a separate owner authorization. Secrets belong in the environment store. `.env.example` documents names only.

Continuity checks (no install):

```bash
pnpm continuity:start
pnpm continuity:checkpoint
pnpm continuity:close
```

Brand constants live in [`config/brand.ts`](config/brand.ts). Staging database identity env vars use `WEBSTAR_*` names with fallback to legacy `WEBXXL_*` until Vercel env is updated.