import { getDatabase } from '../src/lib/server/db/client';
const { pool } = getDatabase();

const c = await pool.connect();
await c.query('BEGIN');
await c.query('UPDATE app.capacity_pools SET reserved = reserved + 1 WHERE id = 1');
console.log('INCREMENTED (uncommitted)');
await new Promise((r) => setTimeout(r, 12000));
try {
	await c.query('COMMIT');
	console.log('COMMITTED');
} catch (e) {
	console.log('COMMIT FAILED', e.code);
}
await pool.end().catch(() => {});
