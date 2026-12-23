import { sql } from 'drizzle-orm';
import { getDatabase } from '../src/lib/server/db/client';
const { db, pool } = getDatabase();

const row = (await db.execute(sql`
	SELECT p.capacity, p.reserved,
	       (SELECT count(*)::int FROM app.slot_reservations r WHERE r.capacity_pool_id = p.id AND r.status IN ('held','confirmed')) AS confirmed,
	       (SELECT count(*)::int FROM app.slot_reservations r WHERE r.capacity_pool_id = p.id AND r.request_id = 'persist-1') AS persisted
	FROM app.capacity_pools p WHERE p.id = 1`)).rows[0];
const ok = Number(row.reserved) === Number(row.confirmed) && Number(row.reserved) <= Number(row.capacity) && Number(row.persisted) === 1;
console.log(JSON.stringify({ recovery: { ...row }, ok }));
await pool.end();
if (!ok) process.exit(1);
