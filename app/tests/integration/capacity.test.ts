import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { eq, sql } from 'drizzle-orm';
import { getDatabase, closeDatabase } from '#lib/server/db/client';
import { capacityPools, commissions, slotReservations, auditEvents, users } from '#lib/server/db/schema';
import { reserve, cancel, changeCapacity, availability } from '#lib/server/repositories/capacity';
import { seedFixtures } from '../fixtures/seed';

const database = getDatabase();
const db = database.db;
const ALICE = { userId: 'user-alice' };
const BOB = { userId: 'user-bob' };
const CAROL = { userId: 'user-carol' };
const ERIN = { userId: 'user-erin' };
const DAVE = { userId: 'user-dave' };
const base = { workspaceId: 1, capacityPoolId: 1, commissionId: 1 };

async function resetPool(capacity = 5) {
	await db.execute(sql`TRUNCATE app.slot_reservations, app.audit_events RESTART IDENTITY`);
	await db.update(capacityPools).set({ capacity, reserved: 0, version: 0 }).where(eq(capacityPools.id, 1));
}
async function integrity() {
	const r = (await db.execute(sql`
		SELECT p.capacity, p.reserved,
		       (SELECT count(*)::int FROM app.slot_reservations s WHERE s.capacity_pool_id = p.id AND s.status IN ('held','confirmed')) AS active
		FROM app.capacity_pools p WHERE p.id = 1`)).rows[0];
	return { capacity: Number(r.capacity), reserved: Number(r.reserved), active: Number(r.active),
		ok: Number(r.reserved) >= 0 && Number(r.reserved) <= Number(r.capacity) && Number(r.reserved) === Number(r.active) };
}

beforeAll(async () => { await seedFixtures(db); });
afterAll(async () => { await closeDatabase(); });

describe('capacity invariants', () => {
	it('never exceeds capacity and keeps accounted == active', async () => {
		await resetPool(5);
		const outcomes = [];
		for (let i = 0; i < 6; i++) {
			outcomes.push(await reserve(db, { ...base, actor: ALICE, requestId: `seq-${i}`, payload: { i } }).then((r) => r.outcome).catch((e) => e.code));
		}
		expect(outcomes).toEqual(['created', 'created', 'created', 'created', 'created', 'CAPACITY_FULL']);
		expect(await integrity()).toMatchObject({ capacity: 5, reserved: 5, active: 5, ok: true });
	});

	it('100 concurrent clients get exactly 5 reservations for capacity 5', async () => {
		await resetPool(5);
		const settled = await Promise.allSettled(Array.from({ length: 100 }, (_, i) =>
			reserve(db, { ...base, actor: ALICE, requestId: `conc-${i}`, payload: { i } })));
		const created = settled.filter((s) => s.status === 'fulfilled' && s.value.outcome === 'created').length;
		const full = settled.filter((s) => s.status === 'rejected' && s.reason.code === 'CAPACITY_FULL').length;
		expect(created).toBe(5);
		expect(full).toBe(95);
		expect((await integrity()).ok).toBe(true);
	});

	it('is idempotent and rejects the same key with a different payload', async () => {
		await resetPool(5);
		expect((await reserve(db, { ...base, actor: ALICE, requestId: 'idem-1', payload: { a: 1 } })).outcome).toBe('created');
		expect((await reserve(db, { ...base, actor: ALICE, requestId: 'idem-1', payload: { a: 1 } })).outcome).toBe('duplicate');
		await expect(reserve(db, { ...base, actor: ALICE, requestId: 'idem-1', payload: { a: 2 } })).rejects.toMatchObject({ code: 'IDEMPOTENCY_MISMATCH' });
		expect(await integrity()).toMatchObject({ reserved: 1, active: 1, ok: true });
	});

	it('cancels once and is a no-op afterwards', async () => {
		await resetPool(1);
		const r = await reserve(db, { ...base, actor: ALICE, requestId: 'cancel-1', payload: {} });
		expect((await cancel(db, { actor: ALICE, workspaceId: 1, reservationId: r.reservation.id })).outcome).toBe('cancelled');
		expect((await cancel(db, { actor: ALICE, workspaceId: 1, reservationId: r.reservation.id })).outcome).toBe('noop');
		expect(await integrity()).toMatchObject({ reserved: 0, active: 0, ok: true });
	});

	it('rejects reducing capacity below reserved and accepts an increase', async () => {
		await resetPool(5);
		for (let i = 0; i < 3; i++) await reserve(db, { ...base, actor: ALICE, requestId: `cap-${i}`, payload: {} });
		await expect(changeCapacity(db, { actor: ALICE, workspaceId: 1, capacityPoolId: 1, capacity: 2 })).rejects.toMatchObject({ code: 'CAPACITY_BELOW_RESERVED' });
		expect((await changeCapacity(db, { actor: ALICE, workspaceId: 1, capacityPoolId: 1, capacity: 8 })).capacity).toBe(8);
		expect((await availability(db, { actor: ALICE, workspaceId: 1, capacityPoolId: 1 })).available).toBe(5);
	});

	it('concurrent capacity reduction never leaves reserved > capacity', async () => {
		await resetPool(5);
		await Promise.allSettled([
			...Array.from({ length: 20 }, (_, i) => reserve(db, { ...base, actor: ALICE, requestId: `mix-${i}`, payload: { i } })),
			changeCapacity(db, { actor: ALICE, workspaceId: 1, capacityPoolId: 1, capacity: 2 })
		]);
		const i = await integrity();
		expect(i.reserved).toBeLessThanOrEqual(i.capacity);
		expect(i.ok).toBe(true);
	});

	it('scopes idempotency keys per pool and never returns another workspace reservation', async () => {
		await db.execute(sql`TRUNCATE app.slot_reservations, app.audit_events RESTART IDENTITY`);
		await db.update(capacityPools).set({ capacity: 5, reserved: 0, version: 0 }).where(sql`id in (1,2)`);
		const own = await reserve(db, { ...base, actor: ALICE, requestId: 'shared-scope', payload: { a: 1 } });
		const other = await reserve(db, { workspaceId: 2, capacityPoolId: 2, commissionId: 2, actor: DAVE, requestId: 'shared-scope', payload: { a: 1 } });
		expect(own.outcome).toBe('created');
		expect(other.outcome).toBe('created');
		expect(other.reservation.capacityPoolId).toBe(2);
		await expect(reserve(db, { workspaceId: 2, capacityPoolId: 2, commissionId: 2, actor: DAVE, requestId: 'shared-scope', payload: { a: 2 } }))
			.rejects.toMatchObject({ code: 'IDEMPOTENCY_MISMATCH' });
	});

	it('canonicalizes semantically equivalent payloads and keeps material differences', async () => {
		await resetPool(5);
		expect((await reserve(db, { ...base, actor: ALICE, requestId: 'canon-1', payload: { a: 1, b: { c: 2, d: 3 } } })).outcome).toBe('created');
		expect((await reserve(db, { ...base, actor: ALICE, requestId: 'canon-1', payload: { b: { d: 3, c: 2 }, a: 1 } })).outcome).toBe('duplicate');
		await expect(reserve(db, { ...base, actor: ALICE, requestId: 'canon-1', payload: { a: 1, b: { c: 2, d: 4 } } }))
			.rejects.toMatchObject({ code: 'IDEMPOTENCY_MISMATCH' });
		await expect(reserve(db, { ...base, actor: ALICE, requestId: 'canon-1', payload: { a: 1, b: { c: 2 } } }))
			.rejects.toMatchObject({ code: 'IDEMPOTENCY_MISMATCH' });
		await expect(reserve(db, { ...base, actor: ALICE, requestId: 'canon-1', payload: { a: 1, b: { c: 2, d: 3 }, extra: null } }))
			.rejects.toMatchObject({ code: 'IDEMPOTENCY_MISMATCH' });
	});
});

describe('authorization on the capacity slice', () => {
	beforeAll(async () => { await resetPool(5); });

	it('viewer can read but cannot reserve', async () => {
		expect(await availability(db, { actor: CAROL, workspaceId: 1, capacityPoolId: 1 })).toMatchObject({ capacity: 5 });
		await expect(reserve(db, { ...base, actor: CAROL, requestId: 'viewer-1', payload: {} })).rejects.toMatchObject({ code: 'FORBIDDEN' });
	});

	it('assistant can reserve; manager can manage capacity; owner can manage members-level actions', async () => {
		expect((await reserve(db, { ...base, actor: ERIN, requestId: 'assistant-1', payload: {} })).outcome).toBe('created');
		expect((await changeCapacity(db, { actor: BOB, workspaceId: 1, capacityPoolId: 1, capacity: 6 })).capacity).toBe(6);
		await expect(changeCapacity(db, { actor: ERIN, workspaceId: 1, capacityPoolId: 1, capacity: 7 })).rejects.toMatchObject({ code: 'FORBIDDEN' });
	});

	it('does not leak other workspaces (404) and denies non-members (403)', async () => {
		await expect(reserve(db, { ...base, actor: ALICE, capacityPoolId: 2, commissionId: 2, requestId: 'cross-1', payload: {} }))
			.rejects.toMatchObject({ code: 'NOT_FOUND' });
		await expect(reserve(db, { workspaceId: 2, capacityPoolId: 2, commissionId: 2, actor: ALICE, requestId: 'cross-2', payload: {} }))
			.rejects.toMatchObject({ code: 'FORBIDDEN' });
		await expect(reserve(db, { workspaceId: 1, capacityPoolId: 1, commissionId: 2, actor: ALICE, requestId: 'cross-3', payload: {} }))
			.rejects.toMatchObject({ code: 'NOT_FOUND' });
	});

	it('archived workspace is read-only', async () => {
		expect(await availability(db, { actor: ALICE, workspaceId: 3, capacityPoolId: 3 })).toMatchObject({ capacity: 5 });
		await expect(reserve(db, { workspaceId: 3, capacityPoolId: 3, commissionId: 3, actor: ALICE, requestId: 'arch-1', payload: {} }))
			.rejects.toMatchObject({ code: 'FORBIDDEN' });
		await expect(changeCapacity(db, { actor: ALICE, workspaceId: 3, capacityPoolId: 3, capacity: 6 }))
			.rejects.toMatchObject({ code: 'FORBIDDEN' });
	});

	it('other workspace owner is denied in this workspace', async () => {
		await expect(reserve(db, { ...base, actor: DAVE, requestId: 'dave-1', payload: {} })).rejects.toMatchObject({ code: 'FORBIDDEN' });
	});
});

describe('referential integrity across workspace boundaries', () => {
	const pgCode = (reason: unknown) =>
		(reason as { cause?: { code?: string }; code?: string }).cause?.code ?? (reason as { code?: string }).code;

	it('accepts consistent references and rejects cross-workspace references', async () => {
		await db.insert(capacityPools).values({ id: 41, workspaceId: 1, serviceId: 1, period: '2099-01', capacity: 2 });
		await db.insert(commissions).values({ id: 41, workspaceId: 1, capacityPoolId: 41, code: 'CO-FK-001', title: 'fk' });
		await db.insert(slotReservations).values({ capacityPoolId: 41, commissionId: 41, requestId: 'fk-valid-1', payloadHash: 'x' });

		await expect(db.insert(capacityPools).values({ id: 42, workspaceId: 1, serviceId: 2, period: '2099-02', capacity: 1 }))
			.rejects.toSatisfy((e) => pgCode(e) === '23503');
		await expect(db.insert(commissions).values({ id: 42, workspaceId: 1, capacityPoolId: 2, code: 'CO-FK-002', title: 'fk' }))
			.rejects.toSatisfy((e) => pgCode(e) === '23503');
		await expect(db.insert(slotReservations).values({ capacityPoolId: 1, commissionId: 41, requestId: 'fk-bad-1', payloadHash: 'x' }))
			.rejects.toSatisfy((e) => pgCode(e) === '23503');

		await db.delete(slotReservations).where(eq(slotReservations.requestId, 'fk-valid-1'));
		await db.delete(commissions).where(eq(commissions.id, 41));
		await db.delete(capacityPools).where(eq(capacityPools.id, 41));
	});

	it('enforces under concurrent invalid writes', async () => {
		const results = await Promise.allSettled(
			Array.from({ length: 8 }, (_, i) => db.insert(commissions).values({ id: 100 + i, workspaceId: 1, capacityPoolId: 2, code: `CO-FK-C-${i}`, title: 'x' }))
		);
		expect(results.every((r) => r.status === 'rejected' && pgCode(r.reason) === '23503')).toBe(true);
	});

	it('keeps audit history when the actor is deleted (SET NULL)', async () => {
		await db.insert(users).values({ id: 'fk-actor', email: 'fk-actor@example.test', displayName: 'FK' }).onConflictDoNothing();
		await db.insert(auditEvents).values({ workspaceId: 1, actorUserId: 'fk-actor', action: 'fk.test', entity: 'test' });
		await db.delete(users).where(eq(users.id, 'fk-actor'));
		const rows = await db.select().from(auditEvents).where(eq(auditEvents.action, 'fk.test'));
		expect(rows).toHaveLength(1);
		expect(rows[0].actorUserId).toBeNull();
		await db.delete(auditEvents).where(eq(auditEvents.action, 'fk.test'));
	});
});
