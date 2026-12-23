# Public backlog

A sanitized view of what is planned. Internal security details and owner decisions stay in the private engineering repository.

## Product

- Persist the product screens (clients, commissions, projects, tasks) behind a feature flag, without promoting authentication.
- Replace simulated uploads with private file storage, then deliveries and revisions on top of it.
- Minimum financial records: amounts per currency, never summed across currencies.
- Dashboard, search, filters, history, notifications and export on persisted data.

## Quality

- Complete the PT-BR/EN catalog migration and decide how generated Paraglide output is managed.
- Validate the interface with WebKit, screen readers, zoom and disabled users.
- Keep the PostgreSQL integration suite and the isolation matrix green on every change.
- Add project and commission screens on top of the tested repositories.

## Security and operations

- Authentication stays blocked until independent human review, MFA and deployment TLS exist. See `SECURITY.md`.
- Validate the Docker Compose template on a real daemon.
- Define data retention and privacy policy before any real client data is accepted.
- Name clearance for "Draftmuse" before any commercial use.

Items are worked on in dependency order. Nothing here is a promise of a date.
