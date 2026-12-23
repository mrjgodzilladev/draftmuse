# Roadmap

This is a working roadmap, not a promise of dates. Draftmuse is pre-alpha.

## Now

- Keep the build, tests and documentation reproducible.
- Keep authentication blocked until independent human review, MFA and deployment TLS exist.
- Decide the open product questions: design direction (D1/E1/E2/E3), logo, retention policy, name clearance.

## Next

- Persist the product screens (clients, commissions, projects) behind a feature flag, without promoting authentication.
- Real file uploads with private storage, then deliveries and revisions on that storage.
- Minimum financial record keeping (amounts per currency, never summed across currencies).

## Later

- Dashboard, search, filters, history, notifications, export, settings.
- Internationalisation completion (PT-BR/EN catalogs are partially migrated).
- Design-system refinement, motion and micro-interactions after the functional core.

## Known limitations that block a release

- Authentication not promoted; independent review, MFA and deployment TLS missing.
- No database in the product screens; uploads simulated.
- WebKit, screen readers and disabled-user testing not done.
- Docker Compose never validated on a real daemon.

## Decision log

Open decisions are tracked privately by the owner and will be reflected here when resolved.
