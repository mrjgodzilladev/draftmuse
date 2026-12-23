/**
 * Example 10 - portal access policy: time, revocation, scope and resource pinning.
 * Run: node edu/examples/10-portal-policy.ts
 */
import { portalAccess, canApprove, canViewCommission } from '#lib/domain/portal.ts';

const now = new Date('2026-12-21T12:00:00Z');
const active = { state: 'active' as const, expiresAt: '2026-12-28', scope: 'read' as const };
console.log({
	active: portalAccess(active, now),
	expiredByTime: portalAccess({ ...active, expiresAt: '2026-12-01' }, now),
	revoked: portalAccess({ ...active, state: 'revoked' }, now),
	readCannotApprove: canApprove(active, now),
	pinned: canViewCommission('CO-001', 'CO-002')
});
if (portalAccess(active, now) !== 'active' || canApprove(active, now) || canViewCommission('CO-001', 'CO-002')) {
	throw new Error('portal policy broken');
}
