# Contributing

Draftmuse is in a single-owner pre-alpha phase. External contributions are not open yet; this document records how the work is done so it stays reproducible.

## Ground rules

- Use synthetic data only. Never commit real client data, credentials, database clusters, storage directories or `.env` files.
- Do not promote authentication or claim production readiness.
- Preserve evidence and history: no force push, no history rewrite.

## Local setup

```bash
cd app
npm ci
npm run dev
```

PostgreSQL-backed experiments need a disposable database; see the README. Never point them at a real database.

## Checks before committing

```bash
cd app
npm run check
npx vitest run
npm run check:catalogs
npm run audit:secrets
npm run build
```

Integration tests (`npm run test:integration`) require a disposable PostgreSQL instance and synthetic fixtures.

## Commit style

Conventional Commits, scoped and honest about what was verified:

```
fix(auth): enforce session revocation
feat(projects): implement lifecycle validation
test(database): cover concurrent updates
docs: document pre-alpha limitations
```

A change that cannot be verified is reported as such instead of being declared complete.
