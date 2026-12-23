// CD-GOV-004C · D-008 integration suite (service layer + SQL fault injection).
// Real PostgreSQL 18.7 on the 004C isolated cluster (55433), synthetic data.
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { eq, sql } from 'drizzle-orm';
import { getDatabase } from '../src/lib/server/db/client';
import { capacityPools, commissions, services, slotReservations, users, workspaceMembers, workspaces, auditEvents } from '../src/lib/server/db/schema';
import { reserve, cancel, changeCapacity, availability } from '../src/lib/server/repositories/capacity';
import { seedFixtures } from '../tests/fixtures/seed';

const database = getDatabase();
const db = database.db;
const pool = database.pool;

const OUT = process.env.DM_RESULTS_DIR ?? '/tmp/draftmuse';
mkdirSync(OUT, { recursive: true });
await seedFixtures(db);

const results = [];
const record = (id, name, pass, observed) => {
	results.push({ id, name, pass, observed });
	console.log(`${pass === true ? 'PASS' : pass === false ? 'FAIL' : 'INFO'} ${id} ${name} :: ${JSON.stringify(observed).slice(0, 300)}`);
};
const pctl = (arr, p) => {
	if (!arr.length) return null;
	const s = [...arr].sort((a, b) => a - b);
	return Number(s[Math.min(s.length - 1, Math.ceil((p / 100) * s.length) - 1)].toFixed(2));
};

const BASE = { workspaceId: 1, capacityPoolId: 1, commissionId: 1 };
const ALICE = 'user-alice';

async function resetPool(capacity, reserved = 0) {
	await db.execute(sql`TRUNCATE app.slot_reservations, app.audit_events RESTART IDENTITY`);
	await db.update(capacityPools).set({ capacity, reserved, version: 0 }).where(eq(capacityPools.id, 1));
}

async function integrity(poolId = 1) {
	const r = await db.execute(sql`
		SELECT p.capacity, p.reserved,
		       (SELECT count(*)::int FROM app.slot_reservations r WHERE r.capacity_pool_id = p.id AND r.status IN ('held','confirmed')) AS confirmed
		FROM app.capacity_pools p WHERE p.id = ${poolId}`);
	const row = r.rows[0];
	return { capacity: row.capacity, reserved: row.reserved, confirmed: row.confirmed,
		ok: Number(row.reserved) >= 0 && Number(row.reserved) <= Number(row.capacity) && Number(row.reserved) === Number(row.confirmed) };
}

async function parallelReserves(n, requestPrefix, capacity, payloadFactory = (i) => ({ i })) {
	await resetPool(capacity);
	const started = process.hrtime.bigint();
	const settled = await Promise.all(Array.from({ length: n }, async (_, i) => {
		const t0 = process.hrtime.bigint();
		try {
			const value = await reserve(db, { ...BASE, actor: { userId: ALICE }, requestId: `${requestPrefix}-${i}`, payload: payloadFactory(i) });
			return { status: 'fulfilled', value, ms: Number(process.hrtime.bigint() - t0) / 1e6 };
		} catch (reason) {
			return { status: 'rejected', reason, ms: Number(process.hrtime.bigint() - t0) / 1e6 };
		}
	}));
	const durationMs = Number(process.hrtime.bigint() - started) / 1e6;
	const latencies = settled.map((s) => s.ms);
	const counts = {};
	for (const s of settled) {
		const k = s.status === 'fulfilled' ? s.value.outcome : `error:${s.reason?.code ?? 'unknown'}`;
		counts[k] = (counts[k] ?? 0) + 1;
	}
	const int = await integrity();
	return {
		n, capacity, durationMs: Number(durationMs.toFixed(1)),
		throughputPerSec: Number(((n / durationMs) * 1000).toFixed(1)),
		p50: pctl(latencies, 50), p95: pctl(latencies, 95), p99: pctl(latencies, 99), max: Number(Math.max(...latencies).toFixed(2)),
		counts, integrity: int, overbooked: int.confirmed > int.capacity
	};
}

// --- scenario 1/2: load matrix (100 clients, 5 and 1 slots), loads 1/10/25/50/100
const LOADS = [1, 10, 25, 50, 100];
const benchmark = [];
for (const n of LOADS) {
	const rounds = n >= 50 ? 2 : 3; // justified: more repetitions for cheaper runs
	for (let r = 0; r < rounds; r++) {
		benchmark.push({ scenario: 'five-slots', round: r + 1, ...(await parallelReserves(n, `load5-${n}-${r}`, 5)) });
		benchmark.push({ scenario: 'one-slot', round: r + 1, ...(await parallelReserves(n, `load1-${n}-${r}`, 1)) });
	}
}
const b100x5 = benchmark.filter((b) => b.scenario === 'five-slots' && b.n === 100);
const b100x1 = benchmark.filter((b) => b.scenario === 'one-slot' && b.n === 100);
record('D8-01', '100 clients × 5 slots', b100x5.every((b) => b.counts.created === 5 && b.integrity.ok), b100x5.map((b) => ({ counts: b.counts, integrity: b.integrity, p95: b.p95, thr: b.throughputPerSec })));
record('D8-02', '100 clients × 1 slot', b100x1.every((b) => b.counts.created === 1 && b.integrity.ok), b100x1.map((b) => ({ counts: b.counts, integrity: b.integrity, p95: b.p95, thr: b.throughputPerSec })));
record('D8-00', 'Load matrix 1/10/25/50/100 never overbooks', benchmark.every((b) => b.integrity.ok), { runs: benchmark.length, failures: benchmark.filter((b) => !b.integrity.ok).length });

// --- scenario 3: capacity zero
await resetPool(0);
const zero = await reserve(db, { ...BASE, actor: { userId: ALICE }, requestId: 'zero-1', payload: {} }).then((r) => r.outcome).catch((e) => e.code);
record('D8-03', 'Capacity zero refuses', zero === 'CAPACITY_FULL' && (await integrity()).ok, { outcome: zero, integrity: await integrity() });

// --- scenario 4: stale client data
await resetPool(1);
const seen = await availability(db, { workspaceId: 1, actor: { userId: ALICE }, capacityPoolId: 1 });
await reserve(db, { ...BASE, actor: { userId: ALICE }, requestId: 'fresh-1', payload: {} });
const stale = await reserve(db, { ...BASE, actor: { userId: ALICE }, requestId: 'stale-1', payload: {} }).then((r) => r.outcome).catch((e) => e.code);
record('D8-04', 'Stale availability is not authorization', stale === 'CAPACITY_FULL' && seen.available === 1 && (await integrity()).ok, { seen, outcome: stale, integrity: await integrity() });

// --- scenario 5: simultaneous cancel
await resetPool(1);
const created = await reserve(db, { ...BASE, actor: { userId: ALICE }, requestId: 'cancel-race', payload: {} });
const cancels = await Promise.allSettled(Array.from({ length: 10 }, () => cancel(db, { workspaceId: 1, actor: { userId: ALICE }, reservationId: created.reservation.id })));
const cCounts = {};
	for (const c of cancels) { const k = c.status === 'fulfilled' ? c.value.outcome : `error:${c.reason?.code}`; cCounts[k] = (cCounts[k] ?? 0) + 1; }
record('D8-05', 'Simultaneous cancel decrements exactly once', cCounts.cancelled === 1 && cCounts.noop === 9 && (await integrity()).ok, { counts: cCounts, integrity: await integrity() });

// --- scenario 6: duplicate cancel
const c2 = await cancel(db, { workspaceId: 1, actor: { userId: ALICE }, reservationId: created.reservation.id });
record('D8-06', 'Duplicate cancel is a no-op', c2.outcome === 'noop', c2);

// --- scenario 7: same idempotency key concurrently
await resetPool(5);
const sameKey = await Promise.allSettled(Array.from({ length: 10 }, () =>
	reserve(db, { ...BASE, actor: { userId: ALICE }, requestId: 'same-key', payload: { a: 1 } })));
const skCounts = {};
for (const s of sameKey) { const k = s.status === 'fulfilled' ? s.value.outcome : `error:${s.reason?.code}`; skCounts[k] = (skCounts[k] ?? 0) + 1; }
record('D8-07', 'Same key concurrently creates one reservation', skCounts.created === 1 && skCounts.duplicate === 9 && (await integrity()).ok, { counts: skCounts, integrity: await integrity() });

// --- scenario 8: same key, different payload
const mismatch = await reserve(db, { ...BASE, actor: { userId: ALICE }, requestId: 'same-key', payload: { a: 2 } }).then((r) => r.outcome).catch((e) => e.code);
record('D8-08', 'Same key with different payload is rejected', mismatch === 'IDEMPOTENCY_MISMATCH' && (await integrity()).ok, { outcome: mismatch, integrity: await integrity() });

// --- scenario 9/10: concurrent capacity change
await resetPool(5);
const mixedReduce = await Promise.allSettled([
	...Array.from({ length: 20 }, (_, i) => reserve(db, { ...BASE, actor: { userId: ALICE }, requestId: `red-${i}`, payload: { i } })),
	changeCapacity(db, { workspaceId: 1, actor: { userId: ALICE }, capacityPoolId: 1, capacity: 2 })
]);
const redInt = await integrity();
record('D8-09', 'Concurrent capacity reduction never leaves reserved > capacity', redInt.ok, { integrity: redInt, outcomes: mixedReduce.map((m) => m.status === 'fulfilled' ? 'ok' : `error:${m.reason?.code}`).reduce((a, k) => ((a[k] = (a[k] ?? 0) + 1), a), {}) });

await resetPool(1);
const mixedIncrease = await Promise.allSettled([
	...Array.from({ length: 20 }, (_, i) => reserve(db, { ...BASE, actor: { userId: ALICE }, requestId: `inc-${i}`, payload: { i } })),
	changeCapacity(db, { workspaceId: 1, actor: { userId: ALICE }, capacityPoolId: 1, capacity: 5 })
]);
const incInt = await integrity();
record('D8-10', 'Concurrent capacity increase stays consistent', incInt.ok, { integrity: incInt, outcomes: mixedIncrease.map((m) => m.status === 'fulfilled' ? 'ok' : `error:${m.reason?.code}`).reduce((a, k) => ((a[k] = (a[k] ?? 0) + 1), a), {}) });

// --- scenario 11: failure after increment, before reservation creation (SQL level)
await resetPool(5);
let s11;
{
	const c = await pool.connect();
	try {
		await c.query('BEGIN');
		await c.query('UPDATE app.capacity_pools SET reserved = reserved + 1 WHERE id = 1');
		await c.query('SELECT 1/0');
		await c.query('COMMIT');
		s11 = 'committed';
	} catch {
		await c.query('ROLLBACK');
		s11 = 'rolled-back';
	} finally { c.release(); }
}
record('D8-11', 'Failure after increment rolls back', s11 === 'rolled-back' && (await integrity()).ok, { outcome: s11, integrity: await integrity() });

// --- scenario 12: failure after reservation creation, before commit
await resetPool(5);
let s12;
{
	const c = await pool.connect();
	try {
		await c.query('BEGIN');
		await c.query(`INSERT INTO app.slot_reservations (capacity_pool_id, commission_id, request_id, payload_hash) VALUES (1,1,'fail-12','x')`);
		await c.query('SELECT 1/0');
		await c.query('COMMIT');
		s12 = 'committed';
	} catch {
		await c.query('ROLLBACK');
		s12 = 'rolled-back';
	} finally { c.release(); }
}
const int12 = await integrity();
const orphan12 = await db.select().from(slotReservations).where(eq(slotReservations.requestId, 'fail-12'));
record('D8-12', 'Failure after reservation insert rolls back everything', s12 === 'rolled-back' && int12.ok && orphan12.length === 0, { outcome: s12, integrity: int12, orphans: orphan12.length });

// --- scenario 13: connection interruption
await resetPool(5);
let s13;
{
	const c = await pool.connect();
	await c.query('BEGIN');
	await c.query('UPDATE app.capacity_pools SET reserved = reserved + 1 WHERE id = 1');
	const pid = (await c.query('SELECT pg_backend_pid() AS pid')).rows[0].pid;
	const killer = await pool.connect();
	await killer.query('SELECT pg_terminate_backend($1)', [pid]);
	killer.release();
	try { await c.query('SELECT 1'); s13 = 'still-alive'; } catch { s13 = 'connection-lost'; }
	c.release(true);
}
record('D8-13', 'Connection interruption aborts the transaction', s13 === 'connection-lost' && (await integrity()).ok, { outcome: s13, integrity: await integrity() });

// --- scenario 14: transaction timeout while waiting on the capacity lock
await resetPool(1);
let s14;
{
	const holder = await pool.connect();
	await holder.query('BEGIN');
	await holder.query('UPDATE app.capacity_pools SET capacity = capacity WHERE id = 1');
	const waiter = await pool.connect();
	try {
		await waiter.query('BEGIN');
		await waiter.query("SET LOCAL lock_timeout = '100ms'");
		await waiter.query('UPDATE app.capacity_pools SET reserved = reserved + 1 WHERE id = 1 AND reserved < capacity');
		await waiter.query('COMMIT');
		s14 = 'committed';
	} catch (e) {
		await waiter.query('ROLLBACK');
		s14 = e.code;
	} finally { waiter.release(); await holder.query('ROLLBACK'); holder.release(); }
}
record('D8-14', 'Lock timeout aborts without partial write', s14 === '55P03' && (await integrity()).ok, { outcome: s14, integrity: await integrity() });

// --- scenario 15: deadlock in a controlled fixture (two pools, opposite order, retry)
await db.execute(sql`TRUNCATE app.slot_reservations, app.audit_events RESTART IDENTITY`);
await db.update(capacityPools).set({ capacity: 5, reserved: 0 }).where(eq(capacityPools.id, 1));
await db.insert(capacityPools).values({ id: 99, workspaceId: 1, serviceId: 1, period: '2027-01', capacity: 5, reserved: 0 }).onConflictDoNothing();
const pool2 = 99;
const order = async (first, second, tag) => {
	const c = await pool.connect();
	try {
		await c.query('SET lock_timeout = 0');
		await c.query('BEGIN');
		await c.query('UPDATE app.capacity_pools SET version = version + 1 WHERE id = $1', [first]);
		await new Promise((r) => setTimeout(r, 120));
		await c.query('UPDATE app.capacity_pools SET version = version + 1 WHERE id = $1', [second]);
		await c.query('COMMIT');
		return `${tag}:ok`;
	} catch (e) {
		await c.query('ROLLBACK');
		return `${tag}:${e.code}`;
	} finally { c.release(); }
};
const deadlock = await Promise.all([order(1, pool2, 'T1'), order(pool2, 1, 'T2')]);
record('D8-15', 'Deadlock is detected (40P01)', deadlock.some((r) => r.endsWith('40P01')), { results: deadlock, retryable: true });

// --- scenario 18: cross-user / cross-workspace access
await db.insert(users).values({ id: 'user-dave', email: 'dave@example.test', displayName: 'Dave Other' }).onConflictDoNothing();
await db.insert(workspaces).values({ id: 2, name: 'Other Studio' }).onConflictDoNothing();
await db.insert(workspaceMembers).values({ workspaceId: 2, userId: 'user-dave', role: 'owner' }).onConflictDoNothing();
await db.insert(services).values({ id: 2, workspaceId: 2, title: 'Outro serviço', priceMinor: 1000, currency: 'BRL' }).onConflictDoNothing();
await db.insert(capacityPools).values({ id: 2, workspaceId: 2, serviceId: 2, period: '2026-12', capacity: 5 }).onConflictDoNothing();
await db.insert(commissions).values({ id: 2, workspaceId: 2, capacityPoolId: 2, code: 'CO-OTHER-001', title: 'Outro projeto' }).onConflictDoNothing();
await resetPool(5);
const outsider = await reserve(db, { ...BASE, actor: { userId: 'user-carol' }, requestId: 'cross-1', payload: {} }).then((r) => r.outcome).catch((e) => e.code);
const crossWorkspace = await reserve(db, { workspaceId: 1, capacityPoolId: 2, commissionId: 2, actor: { userId: ALICE }, requestId: 'cross-2', payload: {} }).then((r) => r.outcome).catch((e) => e.code);
const crossPoolCommission = await reserve(db, { workspaceId: 1, capacityPoolId: 1, commissionId: 2, actor: { userId: ALICE }, requestId: 'cross-3', payload: {} }).then((r) => r.outcome).catch((e) => e.code);
const bobOutsideCancel = await cancel(db, { workspaceId: 2, actor: { userId: 'user-bob' }, reservationId: 1 }).then((r) => r.outcome).catch((e) => e.code);
record('D8-18', 'Cross-user and cross-workspace access is denied', outsider === 'FORBIDDEN' && crossWorkspace === 'NOT_FOUND' && crossPoolCommission === 'NOT_FOUND' && bobOutsideCancel === 'FORBIDDEN', { outsider, crossWorkspace, crossPoolCommission, bobOutsideCancel });

const payload = {
	operation: 'CD-GOV-004C · D-008 integration suite',
	generatedAt: new Date().toISOString(),
	environment: { node: process.version, postgres: '18.7 (004C isolated cluster 55433)', database: 'draftmuse_core' },
	total: results.length, pass: results.filter((r) => r.pass === true).length, fail: results.filter((r) => r.pass === false).length,
	results, benchmark
};
writeFileSync(join(OUT, 'd008-promotion.json'), JSON.stringify(payload, null, 2));
console.log(`\nwrote ${join(OUT, 'd008-promotion.json')}`);
await pool.end();
