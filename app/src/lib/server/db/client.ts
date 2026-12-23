import pg from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import { loadConfig, type CoreConfig } from '../config';
import * as schema from './schema';

export type Database = ReturnType<typeof createDatabase>;

export function createDatabase(config: CoreConfig = loadConfig()) {
	const pool = new pg.Pool({
		host: config.database.host,
		port: config.database.port,
		user: config.database.user,
		password: config.database.password,
		database: config.database.database,
		max: config.poolMax
	});
	const db = drizzle(pool, { schema });
	// A pool without an error listener crashes the process when an idle client dies (e.g. DB restart).
	pool.on('error', (error) => console.error('database pool error:', error.message));
	// Clients checked out of the pool also emit 'error' when the connection is terminated
	// mid-transaction; without a listener that event crashes the process. Queries still reject.
	pool.on('connect', (client) => client.on('error', (error) => console.error('database client error:', error.message)));
	return { pool, db, config };
}

let singleton: Database | undefined;

/** Lazy singleton: importing this module never opens a connection. */
export function getDatabase(): Database {
	singleton ??= createDatabase();
	return singleton;
}

export async function closeDatabase(): Promise<void> {
	if (!singleton) return;
	await singleton.pool.end();
	singleton = undefined;
}
