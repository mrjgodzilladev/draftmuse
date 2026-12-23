import { createHash } from 'node:crypto';
import { and, eq, sql } from 'drizzle-orm';
import { canonicalJson } from '../../domain/canonical';
import type { Database } from '../db/client';
import { capacityPools, commissions, slotReservations, auditEvents } from '../db/schema';
import {
	capacityBelowReserved, capacityFull, idempotencyMismatch, invalidCapacity, notFound
} from '../db/errors';
import { authorize } from './authorization';

export type ActorContext = { userId: string };

export const payloadHash = (payload: unknown) =>
	createHash('sha256').update(canonicalJson(payload)).digest('hex');

export type ReserveInput = {
	actor: ActorContext;
	workspaceId: number;
	capacityPoolId: number;
	commissionId: number;
	requestId: string;
	payload: unknown;
};

/**
 * Reserves capacity with an atomic conditional UPDATE inside a transaction.
 * The previously read availability is never an authorization: the UPDATE re-checks
 * `reserved < capacity` under the row lock, and the CHECK constraint backs it.
 */
export async function reserve(db: Database['db'], input: ReserveInput) {
	if (!input.requestId?.trim() || input.requestId.length > 200) throw new Error('INVALID_REQUEST_ID');
	return db.transaction(async (tx) => {
		await authorize(tx, input.actor.userId, input.workspaceId, 'capacity:reserve');

		const pool = await tx.select({ id: capacityPools.id, workspaceId: capacityPools.workspaceId })
			.from(capacityPools).where(eq(capacityPools.id, input.capacityPoolId)).limit(1);
		if (!pool.length || pool[0].workspaceId !== input.workspaceId) throw notFound();
		const commission = await tx.select({ id: commissions.id, workspaceId: commissions.workspaceId, capacityPoolId: commissions.capacityPoolId })
			.from(commissions).where(eq(commissions.id, input.commissionId)).limit(1);
		if (!commission.length || commission[0].workspaceId !== input.workspaceId || commission[0].capacityPoolId !== input.capacityPoolId) throw notFound();

		const hash = payloadHash(input.payload);
		const inserted = await tx.insert(slotReservations).values({
			capacityPoolId: input.capacityPoolId,
			commissionId: input.commissionId,
			requestId: input.requestId,
			payloadHash: hash,
			status: 'held'
		}).onConflictDoNothing({ target: [slotReservations.capacityPoolId, slotReservations.requestId] }).returning();

		if (!inserted.length) {
			const existing = await tx.select().from(slotReservations)
				.where(and(eq(slotReservations.requestId, input.requestId), eq(slotReservations.capacityPoolId, input.capacityPoolId)))
				.limit(1);
			// The key is scoped to the pool: a row from another workspace is never returned.
			if (!existing.length || existing[0].payloadHash !== hash) throw idempotencyMismatch();
			return { outcome: 'duplicate' as const, reservation: existing[0] };
		}

		const updated = await tx.update(capacityPools)
			.set({ reserved: sql`${capacityPools.reserved} + 1`, version: sql`${capacityPools.version} + 1` })
			.where(and(
				eq(capacityPools.id, input.capacityPoolId),
				eq(capacityPools.workspaceId, input.workspaceId),
				sql`${capacityPools.reserved} < ${capacityPools.capacity}`
			))
			.returning({ reserved: capacityPools.reserved, capacity: capacityPools.capacity });
		if (!updated.length) throw capacityFull();

		await tx.insert(auditEvents).values({
			workspaceId: input.workspaceId,
			actorUserId: input.actor.userId,
			action: 'reservation.created',
			entity: 'slot_reservation',
			entityId: String(inserted[0].id),
			detail: { requestId: input.requestId, poolId: input.capacityPoolId }
		});
		return { outcome: 'created' as const, reservation: inserted[0], capacity: updated[0] };
	});
}

export async function cancel(db: Database['db'], input: { actor: ActorContext; workspaceId: number; reservationId: number }) {
	return db.transaction(async (tx) => {
		await authorize(tx, input.actor.userId, input.workspaceId, 'capacity:cancel');
		const row = await tx.select({ id: slotReservations.id, poolId: slotReservations.capacityPoolId })
			.from(slotReservations)
			.innerJoin(capacityPools, eq(capacityPools.id, slotReservations.capacityPoolId))
			.where(and(eq(slotReservations.id, input.reservationId), eq(capacityPools.workspaceId, input.workspaceId)))
			.limit(1);
		if (!row.length) throw notFound();
		const cancelled = await tx.update(slotReservations)
			.set({ status: 'cancelled', cancelledAt: new Date() })
			.where(and(eq(slotReservations.id, input.reservationId), sql`${slotReservations.status} in ('held','confirmed')`))
			.returning({ id: slotReservations.id });
		if (!cancelled.length) return { outcome: 'noop' as const };
		await tx.update(capacityPools)
			.set({ reserved: sql`${capacityPools.reserved} - 1`, version: sql`${capacityPools.version} + 1` })
			.where(and(eq(capacityPools.id, row[0].poolId), sql`${capacityPools.reserved} > 0`));
		await tx.insert(auditEvents).values({
			workspaceId: input.workspaceId, actorUserId: input.actor.userId,
			action: 'reservation.cancelled', entity: 'slot_reservation', entityId: String(input.reservationId)
		});
		return { outcome: 'cancelled' as const };
	});
}

/** Capacity changes contend on the same row as reservations (both UPDATE capacity_pools). */
export async function changeCapacity(db: Database['db'], input: { actor: ActorContext; workspaceId: number; capacityPoolId: number; capacity: number }) {
	if (!Number.isSafeInteger(input.capacity) || input.capacity < 0) throw invalidCapacity();
	return db.transaction(async (tx) => {
		await authorize(tx, input.actor.userId, input.workspaceId, 'capacity:manage');
		const updated = await tx.update(capacityPools)
			.set({ capacity: input.capacity, version: sql`${capacityPools.version} + 1` })
			.where(and(
				eq(capacityPools.id, input.capacityPoolId),
				eq(capacityPools.workspaceId, input.workspaceId),
				sql`${capacityPools.reserved} <= ${input.capacity}`
			))
			.returning({ capacity: capacityPools.capacity, reserved: capacityPools.reserved });
		if (!updated.length) {
			const exists = await tx.select({ id: capacityPools.id }).from(capacityPools)
				.where(and(eq(capacityPools.id, input.capacityPoolId), eq(capacityPools.workspaceId, input.workspaceId)));
			throw exists.length ? capacityBelowReserved() : notFound();
		}
		await tx.insert(auditEvents).values({
			workspaceId: input.workspaceId, actorUserId: input.actor.userId,
			action: 'capacity.changed', entity: 'capacity_pool', entityId: String(input.capacityPoolId),
			detail: { capacity: input.capacity }
		});
		return updated[0];
	});
}

export async function availability(db: Database['db'], input: { actor: ActorContext; workspaceId: number; capacityPoolId: number }) {
	return db.transaction(async (tx) => {
		await authorize(tx, input.actor.userId, input.workspaceId, 'capacity:read');
		const row = await tx.select({ capacity: capacityPools.capacity, reserved: capacityPools.reserved })
			.from(capacityPools)
			.where(and(eq(capacityPools.id, input.capacityPoolId), eq(capacityPools.workspaceId, input.workspaceId)))
			.limit(1);
		if (!row.length) throw notFound();
		return { capacity: row[0].capacity, reserved: row[0].reserved, available: row[0].capacity - row[0].reserved };
	});
}
