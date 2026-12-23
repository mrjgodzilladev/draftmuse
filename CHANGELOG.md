# Changelog

All notable changes to Draftmuse. The project is pre-alpha: no release version has been tagged. Format follows Keep a Changelog; versions will use Semantic Versioning when releases begin.

## [Unreleased]

### Added

- Protected experimental vertical flow with JSON API and form actions over PostgreSQL, server-side workspace authorization and concurrency-safe capacity reservation.
- Drizzle schema, idempotent migrations, synthetic seed and disposable-database tooling.
- Integration, isolation-matrix, recovery and vertical-slice test harnesses.
- In-house authentication candidate with scrypt hashing, session rotation, reuse detection, absolute expiry and database-backed rate limiting (laboratory only, **not promoted**).
- Persisted clients, commissions and projects with optimistic versioning and audit events.
- Local CI workflow covering checks, catalogs, unit tests, build and PostgreSQL integration.

### Changed

- Workspace-scoped code uniqueness for commissions replaces the global unique index.
- Registration, login and password-reset responses made uniform against enumeration and third-party lockout.
- Repository hygiene: database clusters, service env, private storage and generated i18n cache are excluded from version control.

### Security

- Better Auth 1.7.31 reproduced 5 failing requirements (15/20) and was not promoted.
- Authentication remains **blocked**: independent human review, MFA and deployment TLS are still missing. See `SECURITY.md`.
