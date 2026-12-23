/**
 * CD-GOV-006 · EXPERIMENTAL identity adapter for the protected vertical flow.
 *
 * NOT the definitive authentication of the product. It is only reachable when
 * DM_EXPERIMENTAL_IDENTITY=1 AND the environment is not production (see guard.ts).
 * It reuses the candidate C service from the CD-GOV-006 laboratory; no crypto is
 * implemented here and no test identity provider is exposed to the product.
 */
import pg from 'pg';
import { AuthService, type User } from './auth/auth.ts';

export const DEMO_IDENTITIES = [
	{ email: 'owner@draftmuse.test', label: 'Owner do estúdio' },
	{ email: 'viewer@draftmuse.test', label: 'Viewer (sem permissão de reserva)' },
	{ email: 'outsider@draftmuse.test', label: 'Dono de outro workspace' }
] as const;

let pool: pg.Pool | undefined;
let service: AuthService | undefined;

function getService(): AuthService {
	if (!service) {
		pool = new pg.Pool({
			host: process.env.DM_PGHOST ?? '127.0.0.1',
			port: Number(process.env.DM_PGPORT ?? 5432),
			user: process.env.DM_PGUSER ?? 'dm_admin',
			password: process.env.DM_PGPASSWORD ?? process.env.PGPASSWORD,
			database: process.env.DM_DATABASE,
			max: 5
		});
		pool.on('error', (error) => console.error('experimental identity pool error:', error.message));
		service = new AuthService(pool, async () => {});
	}
	return service;
}

export async function identityFromToken(token: string | undefined, ip: string): Promise<User | null> {
	if (!token) return null;
	try {
		return await getService().validate(token, ip);
	} catch {
		return null;
	}
}

/** Test-only sign-in: only pre-provisioned demo identities are accepted; no password is handled. */
export async function signInDemo(email: string, ip: string): Promise<string> {
	const allowed = DEMO_IDENTITIES.some((d) => d.email === email);
	if (!allowed) throw new Error('DEMO_IDENTITY_NOT_ALLOWED');
	const row = (await getService().pool.query('SELECT id FROM auth.users WHERE lower(email)=$1', [email.toLowerCase()])).rows[0];
	if (!row) throw new Error('DEMO_IDENTITY_NOT_PROVISIONED');
	return (await getService().createSession(row.id, ip)).token;
}

export async function signOut(token: string | undefined): Promise<void> {
	if (token) await getService().logout(token);
}
