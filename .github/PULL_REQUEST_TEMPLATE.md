## Summary

<!-- What changes and why. Link the issue: Closes #123 -->

## How it was verified

- [ ] `npm run check`
- [ ] `npx vitest run`
- [ ] `npm run test:integration` (disposable PostgreSQL, synthetic data)
- [ ] `npx playwright test`
- [ ] `npm run build`

Commands and results:

## Security

- [ ] Uses synthetic data only (no real client data, credentials or personal information)
- [ ] Authorization is enforced on the server, never from client-supplied roles or ids
- [ ] Does not promote authentication or claim production readiness
- [ ] No secrets, dumps, database clusters or `.env` files added

## Notes for reviewers

<!-- Trade-offs, residual risks, what is deliberately not done. -->
