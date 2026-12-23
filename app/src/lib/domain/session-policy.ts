export type SessionLike = {
	expiresAt: string;
	revokedAt?: string | null;
	tokenIssuedAt?: string;
	privilegeChangedAt?: string;
};

/** Server-side policy: revoked or expired sessions are never usable in the UI either. */
export function isSessionUsable(session: SessionLike, now: Date = new Date()): boolean {
	if (session.revokedAt) return false;
	return new Date(session.expiresAt).getTime() > now.getTime();
}

/** A credential/privilege change invalidates older tokens; they must rotate. */
export function shouldRotate(session: SessionLike): boolean {
	if (!session.privilegeChangedAt || !session.tokenIssuedAt) return false;
	return new Date(session.privilegeChangedAt).getTime() > new Date(session.tokenIssuedAt).getTime();
}
