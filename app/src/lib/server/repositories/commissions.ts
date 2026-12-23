/**
 * CD-GOV-006B · persisted commission slice.
 * Authorization runs inside the same transaction as every read/write; status
 * changes follow the explicit lifecycle; money stays an integer in minor units.
 */
import { and, desc, eq, ilike, or, sql } from 'drizzle-orm';
import {
	canTransition, isCommissionStatus, normalizeCommissionListQuery, parseCommissionInput,
	type CommissionListQuery, type CommissionStatus
} from '../../domain/commissions';
import { escapeLike } from '../../domain/query';
import type { Database } from '../db/client';
import { auditEvents, clients, commissions } from '../db/schema';
import { duplicateCode, invalidTransition, notFound, validationFailed, versionConflict } from '../db/errors';
import { authorize } from './authorization';

export type CommissionActor = { userId: string };

type CreateInput = { actor: CommissionActor; workspaceId: number; values: Record<string, unknown> };
type UpdateInput = { actor: CommissionActor; workspaceId: number; commissionId: number; expectedVersion: number; values: Record<string, unknown> };
type TransitionInput = { actor: CommissionActor; workspaceId: number; commissionId: number; expectedVersion: number; to: CommissionStatus };

function parsed(values: Record<string, unknown>) {
	const result = parseCommissionInput(values);
	if (!result.ok) throw validationFailed(result.message);
	return result.value;
}

async function requireClient(tx: Parameters<Parameters<Database['db']['transaction']>[0]>[0], workspaceId: number, clientId: number) {
	const row = await tx.select({ id: clients.id }).from(clients)
		.where(and(eq(clients.id, clientId), eq(clients.workspaceId, workspaceId))).limit(1);
	if (!row.length) throw notFound();
}

const isUniqueViolation = (e: unknown) => {
	if (!e || typeof e !== 'object') return false;
	const direct = (e as { code?: string }).code;
	const cause = (e as { cause?: { code?: string } }).cause?.code;
	return direct === '23505' || cause === '23505';
};

async function audit(tx: Parameters<Parameters<Database['db']['transaction']>[0]>[0], input: {
	workspaceId: number; actorUserId: string; action: string; commissionId: number; detail: Record<string, unknown>
}) {
	await tx.insert(auditEvents).values({
		workspaceId: input.workspaceId, actorUserId: input.actorUserId, action: input.action,
		entity: 'commission', entityId: String(input.commissionId), detail: input.detail
	});
}

export async function listCommissions(
	database: Database['db'],
	input: { actor: CommissionActor; workspaceId: number; query?: Partial<CommissionListQuery> }
) {
	const q = normalizeCommissionListQuery(input.query ?? {});
	return database.transaction(async (tx) => {
		await authorize(tx, input.actor.userId, input.workspaceId, 'commission:read');
		const term = q.search ? `%${escapeLike(q.search)}%` : null;
		const where = and(
			eq(commissions.workspaceId, input.workspaceId),
			q.status === 'all' ? undefined : eq(commissions.status, q.status),
			term ? or(ilike(commissions.code, term), ilike(commissions.title, term), ilike(commissions.description, term)) : undefined
		);
		const rows = await tx.select().from(commissions).where(where)
			.orderBy(desc(commissions.id)).limit(q.pageSize).offset((q.page - 1) * q.pageSize);
		const total = (await tx.select({ n: sql<number>`count(*)::int` }).from(commissions).where(where))[0]?.n ?? 0;
		return { rows, total, page: q.page, pageSize: q.pageSize, query: q };
	});
}

export async function createCommission(database: Database['db'], input: CreateInput) {
	const value = parsed(input.values);
	try {
		return await database.transaction(async (tx) => {
			await authorize(tx, input.actor.userId, input.workspaceId, 'commission:write');
			await requireClient(tx, input.workspaceId, value.clientId);
			const [row] = await tx.insert(commissions).values({
				workspaceId: input.workspaceId, clientId: value.clientId, code: value.code, title: value.title,
				description: value.description, dueAt: value.dueAt, amountMinor: value.amountMinor, currency: value.currency
			}).returning();
			await audit(tx, {
				workspaceId: input.workspaceId, actorUserId: input.actor.userId, action: 'commission.created',
				commissionId: row.id, detail: { code: row.code, amountMinor: row.amountMinor, currency: row.currency }
			});
			return row;
		});
	} catch (e) {
		if (isUniqueViolation(e)) throw duplicateCode();
		throw e;
	}
}

export async function updateCommission(database: Database['db'], input: UpdateInput) {
	const value = parsed(input.values);
	try {
		return await database.transaction(async (tx) => {
			await authorize(tx, input.actor.userId, input.workspaceId, 'commission:write');
			await requireClient(tx, input.workspaceId, value.clientId);
			const [row] = await tx.update(commissions).set({
				clientId: value.clientId, code: value.code, title: value.title, description: value.description,
				dueAt: value.dueAt, amountMinor: value.amountMinor, currency: value.currency,
				version: sql`${commissions.version} + 1`
			}).where(and(
				eq(commissions.id, input.commissionId),
				eq(commissions.workspaceId, input.workspaceId),
				eq(commissions.version, input.expectedVersion)
			)).returning();
			if (!row) {
				const exists = await tx.select({ id: commissions.id }).from(commissions)
					.where(and(eq(commissions.id, input.commissionId), eq(commissions.workspaceId, input.workspaceId))).limit(1);
				throw exists.length ? versionConflict() : notFound();
			}
			await audit(tx, {
				workspaceId: input.workspaceId, actorUserId: input.actor.userId, action: 'commission.updated',
				commissionId: row.id, detail: { version: row.version, amountMinor: row.amountMinor, currency: row.currency }
			});
			return row;
		});
	} catch (e) {
		if (isUniqueViolation(e)) throw duplicateCode();
		throw e;
	}
}

export async function transitionCommission(database: Database['db'], input: TransitionInput) {
	if (!isCommissionStatus(input.to)) throw validationFailed('Status inválido.');
	return database.transaction(async (tx) => {
		await authorize(tx, input.actor.userId, input.workspaceId, 'commission:write');
		const [current] = await tx.select({ id: commissions.id, status: commissions.status, version: commissions.version })
			.from(commissions)
			.where(and(eq(commissions.id, input.commissionId), eq(commissions.workspaceId, input.workspaceId))).limit(1);
		if (!current) throw notFound();
		if (current.version !== input.expectedVersion) throw versionConflict();
		if (!isCommissionStatus(current.status) || !canTransition(current.status, input.to)) throw invalidTransition();
		const [row] = await tx.update(commissions)
			.set({ status: input.to, version: sql`${commissions.version} + 1` })
			.where(and(eq(commissions.id, input.commissionId), eq(commissions.workspaceId, input.workspaceId), eq(commissions.version, input.expectedVersion)))
			.returning();
		if (!row) throw versionConflict();
		await audit(tx, {
			workspaceId: input.workspaceId, actorUserId: input.actor.userId, action: 'commission.status_changed',
			commissionId: row.id, detail: { from: current.status, to: row.status, version: row.version }
		});
		return row;
	});
}

export async function commissionHistory(
	database: Database['db'],
	input: { actor: CommissionActor; workspaceId: number; commissionId: number }
) {
	return database.transaction(async (tx) => {
		await authorize(tx, input.actor.userId, input.workspaceId, 'commission:read');
		const exists = await tx.select({ id: commissions.id }).from(commissions)
			.where(and(eq(commissions.id, input.commissionId), eq(commissions.workspaceId, input.workspaceId))).limit(1);
		if (!exists.length) throw notFound();
		return tx.select({
			id: auditEvents.id, action: auditEvents.action, detail: auditEvents.detail,
			actorUserId: auditEvents.actorUserId, createdAt: auditEvents.createdAt
		}).from(auditEvents)
			.where(and(eq(auditEvents.entity, 'commission'), eq(auditEvents.entityId, String(input.commissionId)), eq(auditEvents.workspaceId, input.workspaceId)))
			.orderBy(desc(auditEvents.createdAt), desc(auditEvents.id));
	});
}
