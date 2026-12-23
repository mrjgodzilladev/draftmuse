// Scenario 17: 4 separate processes (instances) × 25 reservations against capacity 5.
import { spawn } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { eq, sql } from 'drizzle-orm';
import { getDatabase } from '../src/lib/server/db/client';
import { capacityPools } from '../src/lib/server/db/schema';
const { db, pool } = getDatabase();

const HERE = dirname(fileURLToPath(import.meta.url));
await db.execute(sql`TRUNCATE app.slot_reservations, app.audit_events RESTART IDENTITY`);
await db.update(capacityPools).set({ capacity: 5, reserved: 0, version: 0 }).where(eq(capacityPools.id, 1));

const instances = 4;
const perInstance = 25;
const run = (prefix) => new Promise((resolve, reject) => {
	const child = spawn(join(HERE, '..', 'node_modules', '.bin', 'tsx'), [join(HERE, 'd008-worker.ts'), prefix, String(perInstance)], { env: process.env, cwd: join(HERE, '..') });
	let out = '';
	child.stdout.on('data', (d) => (out += d));
	child.stderr.on('data', (d) => (out += d));
	child.on('exit', (code) => (code === 0 ? resolve(JSON.parse(out.trim().split('\n').at(-1))) : reject(new Error(out))));
});

const started = process.hrtime.bigint();
const workers = await Promise.all(Array.from({ length: instances }, (_, i) => run(`inst-${i}`)));
const durationMs = Number(process.hrtime.bigint() - started) / 1e6;
const counts = {};
for (const w of workers) for (const [k, v] of Object.entries(w.counts)) counts[k] = (counts[k] ?? 0) + v;
const integrity = (await db.execute(sql`
	SELECT p.capacity, p.reserved,
	       (SELECT count(*)::int FROM app.slot_reservations r WHERE r.capacity_pool_id = p.id AND r.status IN ('held','confirmed')) AS confirmed
	FROM app.capacity_pools p WHERE p.id = 1`)).rows[0];
const ok = Number(integrity.reserved) === 5 && Number(integrity.confirmed) === 5 && counts.created === 5 && Number(integrity.reserved) <= Number(integrity.capacity);
console.log(JSON.stringify({ scenario: 'multi-instance', instances, perInstance, total: instances * perInstance, durationMs: Number(durationMs.toFixed(1)), counts, integrity, ok }, null, 2));
await pool.end();
if (!ok) process.exit(1);
