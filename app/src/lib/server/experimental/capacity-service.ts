/**
 * CD-GOV-006 · experimental capacity service used by the form actions and the JSON API.
 * Authorization always runs in the server repository against the database; nothing
 * here trusts a role, workspace or user id coming from the client.
 */
import { getDatabase } from '../db/client';
import { DomainError } from '../db/errors';
import { reserve, availability } from '../repositories/capacity';
import type { ApiResult, ReserveRequest } from './contracts';

const db = () => getDatabase().db;

export type CapacityView = { capacity: number; reserved: number; available: number; version: number };
export type ReservationView = { id: number; status: string; requestId: string; payloadHash: string; createdAt: string; capacityPoolId: number };
export type ReserveOutcome = { outcome: 'created' | 'duplicate'; reservation: ReservationView; capacity: CapacityView };

function mapError(e: unknown): ApiResult<never> {
	if (e instanceof DomainError) return { ok: false, code: e.code, status: e.httpStatus, message: e.message };
	return { ok: false, code: 'INTERNAL_ERROR', status: 500, message: 'Falha inesperada; nada foi aplicado.' };
}

export async function workspacesFor(userId: string) {
	const { pool } = getDatabase();
	const r = await pool.query(
		`SELECT w.id, w.name, w.archived_at, m.role
		   FROM app.workspace_members m JOIN app.workspaces w ON w.id = m.workspace_id
		  WHERE m.user_id = $1 ORDER BY w.id`,
		[userId]
	);
	return r.rows.map((row) => ({ id: Number(row.id), name: row.name as string, archived: Boolean(row.archived_at), role: row.role as string }));
}

export async function poolsFor(userId: string, workspaceId: number) {
	const { pool } = getDatabase();
	// The join with workspace_members is the authorization boundary for this listing.
	const r = await pool.query(
		`SELECT p.id, p.period, p.capacity, p.reserved, s.title AS service, c.id AS commission_id, c.code, c.title AS commission
		   FROM app.capacity_pools p
		   JOIN app.workspace_members m ON m.workspace_id = p.workspace_id AND m.user_id = $2
		   JOIN app.services s ON s.id = p.service_id
		   JOIN app.commissions c ON c.capacity_pool_id = p.id
		  WHERE p.workspace_id = $1 ORDER BY p.id`,
		[workspaceId, userId]
	);
	return r.rows.map((row) => ({ id: Number(row.id), period: row.period as string, capacity: Number(row.capacity), reserved: Number(row.reserved), service: row.service as string, commissionId: Number(row.commission_id), code: row.code as string, commission: row.commission as string }));
}

export async function capacityFor(userId: string, workspaceId: number, capacityPoolId: number): Promise<ApiResult<CapacityView>> {
	try {
		const view = await availability(db(), { actor: { userId }, workspaceId, capacityPoolId });
		const { pool } = getDatabase();
		const version = (await pool.query('SELECT version FROM app.capacity_pools WHERE id=$1', [capacityPoolId])).rows[0]?.version ?? 0;
		return { ok: true, data: { ...view, version } };
	} catch (e) {
		return mapError(e);
	}
}

export async function reservationsFor(userId: string, workspaceId: number, capacityPoolId: number, limit = 8): Promise<ApiResult<ReservationView[]>> {
	try {
		// availability() authorizes (capacity:read) before anything is listed.
		await availability(db(), { actor: { userId }, workspaceId, capacityPoolId });
		const { pool } = getDatabase();
		const r = await pool.query(
			`SELECT r.id, r.status, r.request_id, r.payload_hash, r.created_at, r.capacity_pool_id
			   FROM app.slot_reservations r JOIN app.capacity_pools p ON p.id = r.capacity_pool_id
			  WHERE p.workspace_id = $1 AND r.capacity_pool_id = $2
			  ORDER BY r.id DESC LIMIT $3`,
			[workspaceId, capacityPoolId, limit]
		);
		return { ok: true, data: r.rows.map((row) => ({ id: Number(row.id), status: row.status, requestId: row.request_id, payloadHash: row.payload_hash, createdAt: new Date(row.created_at).toISOString(), capacityPoolId: Number(row.capacity_pool_id) })) };
	} catch (e) {
		return mapError(e);
	}
}

export async function reserveFor(userId: string, input: ReserveRequest): Promise<ApiResult<ReserveOutcome>> {
	try {
		const result = await reserve(db(), {
			actor: { userId },
			workspaceId: input.workspaceId,
			capacityPoolId: input.capacityPoolId,
			commissionId: input.commissionId,
			requestId: input.requestId,
			payload: { brief: input.brief }
		});
		// Confirmation is read back from PostgreSQL, never assumed from the mutation result.
		const { pool } = getDatabase();
		const poolRow = (await pool.query('SELECT capacity, reserved, version FROM app.capacity_pools WHERE id=$1', [input.capacityPoolId])).rows[0];
		const row = result.reservation;
		return {
			ok: true,
			data: {
				outcome: result.outcome,
				reservation: { id: Number(row.id), status: row.status, requestId: row.requestId, payloadHash: row.payloadHash, createdAt: new Date(row.createdAt).toISOString(), capacityPoolId: Number(row.capacityPoolId) },
				capacity: { capacity: poolRow.capacity, reserved: poolRow.reserved, available: poolRow.capacity - poolRow.reserved, version: poolRow.version }
			}
		};
	} catch (e) {
		return mapError(e);
	}
}
