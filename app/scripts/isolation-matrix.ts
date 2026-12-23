// CD-GOV-006 · Frente B · isolation & idempotency matrix (12 scenarios), verified in PostgreSQL.
import { mkdirSync, writeFileSync } from 'node:fs';
import { eq, sql } from 'drizzle-orm';
import { getDatabase } from '../src/lib/server/db/client';
import { capacityPools } from '../src/lib/server/db/schema';
import { reserve, cancel, availability } from '../src/lib/server/repositories/capacity';
import { seedFixtures } from '../tests/fixtures/seed';

const OUT = process.env.DM_RESULTS_DIR ?? '/tmp/draftmuse';
mkdirSync(OUT, { recursive: true });
const { db, pool } = getDatabase();
await seedFixtures(db);
const results: { id: string; title: string; pass: boolean; observed: unknown }[] = [];
const record = (id: string, title: string, pass: boolean, observed: unknown) => {
	results.push({ id, title, pass, observed });
	console.log(`${pass ? 'PASS' : 'FAIL'} ${id} ${title} :: ${JSON.stringify(observed).slice(0, 300)}`);
};
const ALICE = { userId: 'user-alice' }; // ws1 owner
const CAROL = { userId: 'user-carol' }; // ws1 viewer
const DAVE = { userId: 'user-dave' }; // ws2 owner
const base = { workspaceId: 1, capacityPoolId: 1, commissionId: 1 };

async function reset() {
	await db.execute(sql`TRUNCATE app.slot_reservations, app.audit_events RESTART IDENTITY`);
	await db.update(capacityPools).set({ capacity: 5, reserved: 0, version: 0 }).where(sql`id in (1,2)`);
}
async function state(poolId = 1) {
	const row = (await pool.query('SELECT capacity, reserved FROM app.capacity_pools WHERE id=$1', [poolId])).rows[0];
	const active = (await pool.query("SELECT count(*)::int AS n FROM app.slot_reservations WHERE capacity_pool_id=$1 AND status IN ('held','confirmed')", [poolId])).rows[0].n;
	const total = (await pool.query('SELECT count(*)::int AS n FROM app.slot_reservations WHERE capacity_pool_id=$1', [poolId])).rows[0].n;
	const audit = (await pool.query('SELECT count(*)::int AS n FROM app.audit_events WHERE workspace_id=$1', [poolId === 1 ? 1 : 2])).rows[0].n;
	return { capacity: row.capacity, reserved: row.reserved, active, total, audit, ok: row.reserved === active && row.reserved <= row.capacity };
}
const outcome = (p: Promise<{ outcome: string }>) => p.then((r) => r.outcome).catch((e) => e.code ?? e.message);

// 1 · authorized reservation
await reset();
const s1 = await reserve(db, { ...base, actor: ALICE, requestId: 'm1', payload: { a: 1 } });
record('ISO-01', 'Authorized reservation', s1.outcome === 'created' && (await state()).reserved === 1, { outcome: s1.outcome, db: await state() });

// 2 · unauthorized reservation
await reset();
const s2 = await outcome(reserve(db, { ...base, actor: CAROL, requestId: 'm2', payload: {} }));
record('ISO-02', 'Unauthorized reservation is denied and writes nothing', s2 === 'FORBIDDEN' && (await state()).total === 0, { outcome: s2, db: await state() });

// 3 · two workspaces, same idempotency key
await reset();
const s3a = await reserve(db, { ...base, actor: ALICE, requestId: 'shared', payload: { a: 1 } });
const s3b = await reserve(db, { workspaceId: 2, capacityPoolId: 2, commissionId: 2, actor: DAVE, requestId: 'shared', payload: { a: 1 } });
record('ISO-03', 'Two workspaces may use the same key without seeing each other', s3a.outcome === 'created' && s3b.outcome === 'created' && s3b.reservation.capacityPoolId === 2, { ws1: s3a.outcome, ws2: s3b.outcome, returnedPool: s3b.reservation.capacityPoolId, db1: await state(1), db2: await state(2) });

// 4 · same workspace, equivalent payload (key order)
await reset();
await reserve(db, { ...base, actor: ALICE, requestId: 'eq', payload: { a: 1, b: { c: 2, d: 3 } } });
const s4 = await reserve(db, { ...base, actor: ALICE, requestId: 'eq', payload: { b: { d: 3, c: 2 }, a: 1 } });
record('ISO-04', 'Equivalent payload returns duplicate without double increment', s4.outcome === 'duplicate' && (await state()).reserved === 1, { outcome: s4.outcome, db: await state() });

// 5 · same key, incompatible payload
await reset();
await reserve(db, { ...base, actor: ALICE, requestId: 'bad', payload: { a: 1 } });
const s5 = await outcome(reserve(db, { ...base, actor: ALICE, requestId: 'bad', payload: { a: 2 } }));
record('ISO-05', 'Incompatible payload is rejected', s5 === 'IDEMPOTENCY_MISMATCH' && (await state()).reserved === 1, { outcome: s5, db: await state() });

// 6 · pool from another workspace
await reset();
const s6 = await outcome(reserve(db, { workspaceId: 1, capacityPoolId: 2, commissionId: 2, actor: ALICE, requestId: 'm6', payload: {} }));
record('ISO-06', 'Foreign pool is not found and writes nothing', s6 === 'NOT_FOUND' && (await state(2)).total === 0, { outcome: s6, db2: await state(2) });

// 7 · concurrent requests
await reset();
const settled = await Promise.allSettled(Array.from({ length: 50 }, (_, i) => reserve(db, { ...base, actor: ALICE, requestId: `conc-${i}`, payload: { i } })));
const created = settled.filter((s) => s.status === 'fulfilled' && s.value.outcome === 'created').length;
record('ISO-07', 'Concurrent requests never overbook', created === 5 && (await state()).ok, { created, db: await state() });

// 8 · duplicate reservation (sequential retry)
await reset();
const first = await reserve(db, { ...base, actor: ALICE, requestId: 'dup', payload: {} });
const dup = await reserve(db, { ...base, actor: ALICE, requestId: 'dup', payload: {} });
record('ISO-08', 'Duplicate retry returns the same row', dup.outcome === 'duplicate' && dup.reservation.id === first.reservation.id && (await state()).total === 1, { sameId: dup.reservation.id === first.reservation.id, db: await state() });

// 9 · lost response after commit, then retry
await reset();
const lost = await reserve(db, { ...base, actor: ALICE, requestId: 'lost', payload: { x: 1 } });
const retried = await reserve(db, { ...base, actor: ALICE, requestId: 'lost', payload: { x: 1 } });
record('ISO-09', 'Lost response: retry recovers the committed row', retried.outcome === 'duplicate' && retried.reservation.id === lost.reservation.id && (await state()).reserved === 1, { original: lost.reservation.id, retried: retried.reservation.id, db: await state() });

// 10 · retry after cancellation (F-005-10 semantics)
await cancel(db, { actor: ALICE, workspaceId: 1, reservationId: lost.reservation.id });
const afterCancel = await reserve(db, { ...base, actor: ALICE, requestId: 'lost', payload: { x: 1 } });
record('ISO-10', 'Retry after cancel returns the cancelled row as duplicate (documented)', afterCancel.outcome === 'duplicate' && afterCancel.reservation.status === 'cancelled', { outcome: afterCancel.outcome, status: afterCancel.reservation.status, db: await state() });

// 11 · access revoked before the operation
await reset();
await pool.query("INSERT INTO app.users (id,email,display_name) VALUES ('iso-temp','iso-temp@example.test','Temp') ON CONFLICT DO NOTHING");
await pool.query("INSERT INTO app.workspace_members (workspace_id,user_id,role) VALUES (1,'iso-temp','assistant') ON CONFLICT DO NOTHING");
const beforeRevoke = await reserve(db, { ...base, actor: { userId: 'iso-temp' }, requestId: 'rev-1', payload: {} });
await pool.query("DELETE FROM app.workspace_members WHERE workspace_id=1 AND user_id='iso-temp'");
const afterRevoke = await outcome(reserve(db, { ...base, actor: { userId: 'iso-temp' }, requestId: 'rev-2', payload: {} }));
record('ISO-11', 'Revoked access cannot operate', beforeRevoke.outcome === 'created' && afterRevoke === 'FORBIDDEN' && (await state()).reserved === 1, { before: beforeRevoke.outcome, after: afterRevoke, db: await state() });

// 12 · read/act by an incompatible identity
const foreignCancel = await outcome(cancel(db, { workspaceId: 2, actor: DAVE, reservationId: beforeRevoke.reservation.id }));
const foreignAvailability = await outcome(availability(db, { workspaceId: 1, capacityPoolId: 1, actor: DAVE }));
const stillHeld = (await pool.query("SELECT status FROM app.slot_reservations WHERE id=$1", [beforeRevoke.reservation.id])).rows[0].status;
record('ISO-12', 'Incompatible identity cannot read or cancel', foreignCancel === 'NOT_FOUND' && foreignAvailability === 'FORBIDDEN' && stillHeld === 'held', { foreignCancel, foreignAvailability, stillHeld });

const payload = {
	operation: 'CD-GOV-006 · isolation matrix',
	generatedAt: new Date().toISOString(),
	database: process.env.DM_DATABASE,
	total: results.length,
	pass: results.filter((r) => r.pass).length,
	fail: results.filter((r) => !r.pass).length,
	results
};
writeFileSync(`${OUT}/isolation-matrix.json`, JSON.stringify(payload, null, 2));
console.log(`\n${payload.pass}/${payload.total} isolation scenarios passed`);
await pool.end();
