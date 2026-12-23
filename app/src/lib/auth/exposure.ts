/**
 * BA-13 exposure model: what a given compromise level can actually do.
 * Kept small and explicit so the UI never overstates or understates the risk.
 */
export type Exposure = 'none' | 'db-read' | 'db-read-and-secret' | 'db-write';

/** Hijacking a session requires the raw token AND the signing secret (or DB write access). */
export function canHijack(exposure: Exposure): boolean {
	return exposure === 'db-read-and-secret' || exposure === 'db-write';
}

export function mitigationFor(exposure: Exposure): string {
	switch (exposure) {
		case 'none': return 'Nenhuma ação necessária.';
		case 'db-read': return 'Manter o secret fora do banco e dos backups; expiração curta; monitorar leitura anômala.';
		case 'db-read-and-secret': return 'Rotacionar o secret, revogar sessões e investigar o vazamento.';
		case 'db-write': return 'Revogar sessões, rotacionar o secret e restaurar de backup verificado.';
	}
}
