/**
 * Runtime configuration for the Draftmuse core (CD-GOV-004D).
 * Validated once at the server boundary; no secret is logged.
 */
export type Environment = 'development' | 'test' | 'production';

export type CoreConfig = {
	environment: Environment;
	database: { host: string; port: number; user: string; password: string; database: string };
	poolMax: number;
};

const env = (name: string): string | undefined => process.env[name];

export function loadConfig(source: NodeJS.ProcessEnv = process.env): CoreConfig {
	const environment = (source.DM_ENV ?? 'development') as Environment;
	if (!['development', 'test', 'production'].includes(environment)) {
		throw new Error('DM_ENV must be development, test or production');
	}
	const password = source.DM_PGPASSWORD ?? source.PGPASSWORD;
	if (!password) throw new Error('database password is required (DM_PGPASSWORD or PGPASSWORD)');
	const database = source.DM_DATABASE;
	if (!database) throw new Error('DM_DATABASE is required');
	if (environment === 'production' && source.DM_ALLOW_PRODUCTION_DB !== '1') {
		throw new Error('production database access requires DM_ALLOW_PRODUCTION_DB=1');
	}
	const port = Number(source.DM_PGPORT ?? 5432);
	if (!Number.isSafeInteger(port) || port < 1 || port > 65535) throw new Error('DM_PGPORT must be a valid port');
	const poolMax = Number(source.DM_POOL_MAX ?? 10);
	if (!Number.isSafeInteger(poolMax) || poolMax < 1) throw new Error('DM_POOL_MAX must be a positive integer');
	return {
		environment,
		database: {
			host: source.DM_PGHOST ?? '127.0.0.1',
			port,
			user: source.DM_PGUSER ?? 'dm_admin',
			password,
			database
		},
		poolMax
	};
}
