export type BackupLike = { id: string; integrity: 'ok' | 'failed' };

/** Restoring a failed/unverified backup is never allowed, even with confirmation. */
export function canRestore(item: BackupLike, confirmed: boolean): boolean {
	return item.integrity === 'ok' && confirmed;
}
