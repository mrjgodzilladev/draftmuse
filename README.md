# Draftmuse

**A commission workspace for artists and studios.** Draftmuse brings commissions, clients, services and capacity, requests, briefings, versioned proposals, deliveries and revisions, a read-only client portal, settings and backup into one workspace.

> **Status: pre-alpha.** This is a development snapshot, not a release. Nothing here is production-ready, and no data from real clients should be used with it. Authentication is **not** promoted; the application interface runs on synthetic in-memory fixtures, and an experimental, guarded laboratory route exercises PostgreSQL persistence.

## What works

- A SvelteKit 3 / Svelte 5 application with 19 navigable product routes.
- The ten MVP areas: Commission Board, Clients, Services & Slots, Requests, Briefings, Versioned Proposals, Deliveries & Revisions, Client Portal, Security & Settings, Backup & Portability.
- Eight integrated journeys (`/journeys`).
- A design system of 38 component families and 133 design tokens with a live gallery (`/design/components`).
- Three design directions over the same functional base: **E1 Precision Workspace**, **E2 Creative Atelier** and **E3 Draftmuse Signature**, selected at runtime with `PUBLIC_DRAFTMUSE_VARIANT`.
- Client portal states (active, expired, revoked, unknown) without leaking workspace data.
- Local JSON export for backup. Amounts in different currencies are never summed.
- PT-BR and EN catalogs through Paraglide (migration partial).
- A guarded laboratory route (`/lab/flow`) exercising PostgreSQL persistence, workspace-scoped authorization, concurrent capacity reservation, and persisted clients/commissions/projects with optimistic versioning and audit events. It returns 404 in production builds and is not part of the product experience.

## What is not real yet

- The product screens have no database, no persistence, no real uploads, no payments, no e-mail and no client accounts.
- Authentication and authorization are not integrated into the running product. An in-house candidate exists in the laboratory only and is **blocked** pending independent human security review, MFA and deployment TLS.
- Docker Compose has never run on a real daemon.
- No production deployment, no field performance data, no screen-reader or disabled-user validation.
- All data is synthetic. No commercial claim is based on it.

## Stack

SvelteKit 3 · Svelte 5 · TypeScript (strict) · Vite 8 · adapter-node 6 · Paraglide 3.5 (i18n) · Lucide icons · Drizzle ORM · PostgreSQL 18 · Vitest · Playwright · axe-core.

## Repository layout

```text
app/            the application (SvelteKit, tests, migrations, scripts)
.github/        CI workflow
docs/           public documentation
```

## Getting started

```bash
cd app
npm ci
npm run dev          # http://127.0.0.1:5173
```

Production build:

```bash
npm run build
PORT=3000 HOST=127.0.0.1 node build
```

Design direction (default `d1`):

```bash
PORT=3001 HOST=127.0.0.1 PUBLIC_DRAFTMUSE_VARIANT=e1 node build
PORT=3002 HOST=127.0.0.1 PUBLIC_DRAFTMUSE_VARIANT=e2 node build
PORT=3003 HOST=127.0.0.1 PUBLIC_DRAFTMUSE_VARIANT=e3 node build
```

## Tests

```bash
cd app
npm run check             # svelte-check
npx vitest run            # unit tests
npm run test:integration  # PostgreSQL tests (needs a disposable database)
npx playwright test       # e2e (needs Playwright browsers)
```

PostgreSQL for the integration tests can be a disposable container:

```bash
podman run -d --name draftmuse-pg \
  -e POSTGRES_USER=dm_admin -e POSTGRES_PASSWORD=synthetic-only -e POSTGRES_DB=draftmuse \
  -p 127.0.0.1:5432:5432 docker.io/library/postgres:18-alpine
export DM_ENV=test DM_PGHOST=127.0.0.1 DM_PGPORT=5432 DM_PGUSER=dm_admin \
  DM_PGPASSWORD=synthetic-only DM_DATABASE=draftmuse
npm run db:migrate && npm run db:seed && npm run test:integration
```

Never point these scripts at a real database: the seed truncates tables.

## Documentation

- `docs/ARCHITECTURE.md` — modules, data model, authorization and testing.
- `ROADMAP.md` — what is planned and what blocks it.
- `SECURITY.md` — security posture and how to report a vulnerability.
- `CONTRIBUTING.md` — how work is done in this repository.

## License and naming

Code is licensed under Apache-2.0 (`LICENSE`). "Draftmuse" is a working name: no trademark clearance or registration has been done, and the license does not grant rights to the name or logo. See `NOTICE`.
