/**
 * CD-GOV-006 · gate for the experimental identity provider.
 * It can never be enabled in a production environment, regardless of env vars.
 */
export function experimentalIdentityEnabled(environment: string, source: NodeJS.ProcessEnv = process.env): boolean {
	if (environment === 'production') return false;
	return source.DM_EXPERIMENTAL_IDENTITY === '1';
}
