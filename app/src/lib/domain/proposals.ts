export type ProposalLike = { id: string; version: number; accepted: boolean; superseded: boolean };

/** Only the current, unsigned version may be accepted. */
export function isAcceptable(v: ProposalLike): boolean {
	return !v.accepted && !v.superseded;
}

/** Acceptance never mutates the accepted version's content; it flips the append-only flag. */
export function acceptVersion<T extends ProposalLike>(versions: T[], id: string): T[] {
	const target = versions.find((v) => v.id === id);
	if (!target || !isAcceptable(target)) return versions;
	return versions.map((v) => (v.id === id ? { ...v, accepted: true } : v));
}

/** Accepted versions are immutable in the UI; changes go through a change order. */
export function isEditable(v: ProposalLike): boolean {
	return !v.accepted;
}
