/** Included revisions are a hard ceiling; exceeding them requires a change order. */
export function canRequestRevision(included: number, used: number): boolean {
	return used < included;
}

export function revisionsLeft(included: number, used: number): number {
	return Math.max(0, included - used);
}
