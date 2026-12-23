/**
 * CD-GOV-006A · persisted clients slice.
 *
 * Every operation authorizes against app.workspace_members inside the same
 * transaction as the write. Updates use optimistic concurrency (version) and
 * every accepted mutation appends an audit event.
 */
import { and, desc, eq, ilike, or, sql } from 'drizzle-orm';
import { escapeLike, parseClientInput, isClientStatus, normalizeClientListQuery, type ClientListQuery, type ClientStatus } from '../../domain/clients';
import type { Database } from '../db/client';
import { auditEvents, clients } from '../db/schema';
import { notFound, validationFailed, versionConflict } from '../db/errors';
import { authorize } from './authorization';

export type ClientActor = { userId: string };

type CreateInput = { actor: ClientActor; workspaceId: number; values: Record<string, unknown> };
type MutateInput = { actor: ClientActor; workspaceId: number; clientId: number; expectedVersion: number; values: Record<string, unknown> };
type StatusInput = { actor: ClientActor; workspaceId: number; clientId: number; expectedVersion: number; status: ClientStatus };

function parsed(values: Record<string, unknown>) {
	const result = parseClientInput(values);
	if (!result.ok) throw validationFailed(result.message);
	return result.value;
}

export async function listClients(
	database: Database['db'],
	input: { actor: ClientActor; workspaceId: number; query?: Partial<ClientListQuery> }
) {
	const q = normalizeClientListQuery(input.query ?? {});
	return database.transaction(async (tx) => {
		await authorize(tx, input.actor.userId, input.workspaceId, 'client:read');
		const term = q.search ? `%${escapeLike(q.search)}%` : null;
		const where = and(
			eq(clients.workspaceId, input.workspaceId),
			q.status === 'all' ? undefined : eq(clients.status, q.status),
			term
				? or(
					ilike(clients.name, term),
					ilike(clients.email, term),
					ilike(clients.company, term)
				)
				: undefined
		);
		const rows = await tx.select().from(clients).where(where)
			.orderBy(desc(clients.updatedAt), desc(clients.id))
			.limit(q.pageSize).offset((q.page - 1) * q.pageSize);
		const total = (await tx.select({ n: sql<number>`count(*)::int` }).from(clients).where(where))[0]?.n ?? 0;
		return { rows, total, page: q.page, pageSize: q.pageSize, query: q };
	});
}

/** Audit trail of one client, workspace-scoped and authorized like any read. */
export async function clientHistory(
	database: Database['db'],
	input: { actor: ClientActor; workspaceId: number; clientId: number }
) {
	return database.transaction(async (tx) => {
		await authorize(tx, input.actor.userId, input.workspaceId, 'client:read');
		const exists = await tx.select({ id: clients.id }).from(clients)
			.where(and(eq(clients.id, input.clientId), eq(clients.workspaceId, input.workspaceId))).limit(1);
		if (!exists.length) throw notFound();
		return tx.select({
			id: auditEvents.id, action: auditEvents.action, detail: auditEvents.detail,
			actorUserId: auditEvents.actorUserId, createdAt: auditEvents.createdAt
		}).from(auditEvents)
			.where(and(eq(auditEvents.entity, 'client'), eq(auditEvents.entityId, String(input.clientId)), eq(auditEvents.workspaceId, input.workspaceId)))
			.orderBy(desc(auditEvents.createdAt), desc(auditEvents.id));
	});
}

export async function createClient(database: Database['db'], input: CreateInput) {
	const value = parsed(input.values);
	return database.transaction(async (tx) => {
		await authorize(tx, input.actor.userId, input.workspaceId, 'client:write');
		const [row] = await tx.insert(clients).values({ workspaceId: input.workspaceId, ...value }).returning();
		await tx.insert(auditEvents).values({
			workspaceId: input.workspaceId, actorUserId: input.actor.userId,
			action: 'client.created', entity: 'client', entityId: String(row.id), detail: { name: row.name }
		});
		return row;
	});
}

export async function updateClient(database: Database['db'], input: MutateInput) {
	const value = parsed(input.values);
	return database.transaction(async (tx) => {
		await authorize(tx, input.actor.userId, input.workspaceId, 'client:write');
		const [row] = await tx.update(clients)
			.set({ ...value, version: sql`${clients.version} + 1`, updatedAt: new Date() })
			.where(and(eq(clients.id, input.clientId), eq(clients.workspaceId, input.workspaceId), eq(clients.version, input.expectedVersion)))
			.returning();
		if (!row) {
			const exists = await tx.select({ id: clients.id }).from(clients)
				.where(and(eq(clients.id, input.clientId), eq(clients.workspaceId, input.workspaceId))).limit(1);
			throw exists.length ? versionConflict() : notFound();
		}
		await tx.insert(auditEvents).values({
			workspaceId: input.workspaceId, actorUserId: input.actor.userId,
			action: 'client.updated', entity: 'client', entityId: String(row.id), detail: { version: row.version }
		});
		return row;
	});
}

export async function setClientStatus(database: Database['db'], input: StatusInput) {
	if (!isClientStatus(input.status)) throw validationFailed('Status inválido.');
	return database.transaction(async (tx) => {
		await authorize(tx, input.actor.userId, input.workspaceId, 'client:write');
		const [row] = await tx.update(clients)
			.set({ status: input.status, version: sql`${clients.version} + 1`, updatedAt: new Date() })
			.where(and(eq(clients.id, input.clientId), eq(clients.workspaceId, input.workspaceId), eq(clients.version, input.expectedVersion)))
			.returning();
		if (!row) {
			const exists = await tx.select({ id: clients.id }).from(clients)
				.where(and(eq(clients.id, input.clientId), eq(clients.workspaceId, input.workspaceId))).limit(1);
			throw exists.length ? versionConflict() : notFound();
		}
		await tx.insert(auditEvents).values({
			workspaceId: input.workspaceId, actorUserId: input.actor.userId,
			action: input.status === 'archived' ? 'client.archived' : 'client.restored',
			entity: 'client', entityId: String(row.id), detail: { version: row.version }
		});
		return row;
	});
}
