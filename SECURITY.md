# Security Policy

Draftmuse is **pre-alpha software**. There is no supported release, no production deployment and no public service. Do not deploy this code with real client data.

## Reporting a vulnerability

Do not open a public issue for a security problem. Use GitHub's private vulnerability reporting (Security → Advisories → "Report a vulnerability") on this repository, or contact the maintainer through a private channel.

Include what you can: affected path or route, reproduction steps, impact, and the commit you inspected. No bounty program exists.

## Security posture (honest summary)

- Authentication and authorization are **not promoted** into the product. An in-house candidate lives in the guarded laboratory only.
- Known blockers before any auth promotion: independent human security review, MFA, deployment TLS validation, real e-mail delivery.
- The product interface uses synthetic in-memory fixtures. No real client data is processed.
- Uploads, payments and external integrations are not implemented.
- All data in tests and labs is synthetic.

## Scope

In scope: the application under `app/`, its domain rules, authorization matrix and database layer.

Out of scope: third-party dependencies (report to their maintainers) and anything requiring access to a private environment.
