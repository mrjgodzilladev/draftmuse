export type GrantLike = { state: 'active' | 'expired' | 'revoked'; expiresAt: string; scope: 'read' | 'approve' };
export type PortalAccess = 'active' | 'expired' | 'revoked' | 'unavailable';

/** A grant is active only if not revoked, not expired by state, and not expired by time. */
export function portalAccess(grant: GrantLike | undefined, now: Date = new Date(), commissionMatches = true): PortalAccess {
	if (!grant || !commissionMatches) return 'unavailable';
	if (grant.state === 'revoked') return 'revoked';
	if (grant.state === 'expired') return 'expired';
	if (new Date(grant.expiresAt).getTime() <= now.getTime()) return 'expired';
	return 'active';
}

export function canApprove(grant: GrantLike | undefined, now: Date = new Date()): boolean {
	return portalAccess(grant, now) === 'active' && grant?.scope === 'approve';
}

/** The portal may only ever see the commission pinned to its grant. */
export function canViewCommission(grantCommissionId: string | undefined, requestedId: string): boolean {
	return Boolean(grantCommissionId) && grantCommissionId === requestedId;
}
