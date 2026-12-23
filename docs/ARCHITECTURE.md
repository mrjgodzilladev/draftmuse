# Architecture

Draftmuse is a modular monolith: one SvelteKit application with explicit internal boundaries instead of separate services.

## Layers

```text
app/src/routes/            HTTP boundary: loads, form actions, JSON endpoints
app/src/lib/components/    design-system components (38 families)
app/src/lib/domain/        pure rules: authorization, lifecycle, validation, money, canonical JSON
app/src/lib/server/db/     Drizzle schema, database client, domain errors
app/src/lib/server/repositories/  transactional use cases; authorization happens here
app/src/lib/server/experimental/  guarded laboratory identity and services
app/drizzle/               SQL migrations (applied in order)
```

The rule is that a route may parse and present, but it never decides authorization or invariants. Repositories read the actor's role and workspace state from the database inside the same transaction as the write.

## Data model (PostgreSQL, schema `app`)

| Table | Purpose |
|---|---|
| `users` | identity mirror; authentication is not part of the product yet |
| `workspaces` / `workspace_members` | tenancy and roles (`owner`, `manager`, `assistant`, `viewer`) |
| `services` / `capacity_pools` | offered services and monthly capacity |
| `commissions` | client work with status lifecycle, exact money (minor units + currency) |
| `slot_reservations` | capacity holds/confirmations with idempotency keys |
| `clients` | client records with optimistic `version`, archive status |
| `projects` / `project_tasks` | project work; progress is derived from task states |
| `audit_events` | append-only trail for sensitive mutations |

Composite foreign keys include `workspace_id`, so a row cannot reference a record from another workspace even if an id is guessed. Money is stored as `bigint` minor units plus a 3-letter currency; floating point is rejected at the boundary.

## Authorization

`domain/authorization.ts` is a pure default-deny matrix over actions and roles. `repositories/authorization.ts` loads the real role and archive state from the database and calls the matrix. Portal actors have separate, least-privilege scopes. Archived workspaces are read-only.

## Lifecycles

Commissions (`draft → quoted → active → in_review → delivered → closed`, plus `cancelled`) and projects (`planned → active → paused → completed`, plus `cancelled`) use explicit transition tables. A no-op is not a transition. Completed projects cannot hide open tasks.

## Experimental isolation

`/lab/flow` and its sub-routes are gated by `DM_EXPERIMENTAL_IDENTITY=1` **and** a non-production environment. The guard is evaluated per request and throws 404 otherwise; it is proven by tests in both modes. The laboratory identity is a synthetic in-house candidate and is not promoted authentication.

## Testing strategy

- Pure unit tests for domain rules (Vitest).
- PostgreSQL integration tests against a disposable database: authorization, isolation, concurrency, referential integrity, optimistic conflicts, derived progress.
- Playwright E2E over the product routes, including axe accessibility checks.
- Catalog consistency, secret scanning and a build check.

Deterministic tests use synthetic fixtures only. Never run the seed against a real database: it truncates tables.
