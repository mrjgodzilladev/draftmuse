import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { and, eq } from 'drizzle-orm';
import { getDatabase, closeDatabase } from '#lib/server/db/client';
import { clients } from '#lib/server/db/schema';
import {
	commissionHistory, createCommission, listCommissions, transitionCommission, updateCommission
} from '#lib/server/repositories/commissions';
import { seedFixtures } from '../fixtures/seed';

const database = getDatabase();
const db = database.db;
const ALICE = { userId: 'user-alice' };   // owner of workspace 1
const CAROL = { userId: 'user-carol' };   // viewer of workspace 1
const DAVE = { userId: 'user-dave' };     // owner of workspace 2
let aliceClient = 0;
let daveClient = 0;

beforeAll(async () => {
	await seedFixtures(db);
	aliceClient = (await db.select().from(clients).where(eq(clients.workspaceId, 1)))[0].id;
	daveClient = (await db.select().from(clients).where(eq(clients.workspaceId, 2)))[0].id;
});
afterAll(async () => { await closeDatabase(); });

const base = () => ({
	clientId: aliceClient, code: `CO-T-${Math.floor(Math.random() * 1e9)}`, title: 'Comissão de teste',
	description: 'Descrição', dueAt: '2027-03-15', amountMinor: '250000', currency: 'BRL'
});

describe('commissions slice (PostgreSQL + authorization + lifecycle)', () => {
	it('creates with exact money and records an audit event', async () => {
		const row = await createCommission(db, { actor: ALICE, workspaceId: 1, values: { ...base(), code: 'CO-MONEY-001', amountMinor: '999999999' } });
		expect(row).toMatchObject({ workspaceId: 1, clientId: aliceClient, code: 'CO-MONEY-001', amountMinor: 999999999, currency: 'BRL', status: 'draft', version: 0 });
		expect(row.dueAt).toBe('2027-03-15');
		const history = await commissionHistory(db, { actor: ALICE, workspaceId: 1, commissionId: row.id });
		expect(history.map((h) => h.action)).toContain('commission.created');
	});

	it('rejects invalid money and code before touching rows', async () => {
		const before = (await listCommissions(db, { actor: ALICE, workspaceId: 1 })).total;
		await expect(createCommission(db, { actor: ALICE, workspaceId: 1, values: { ...base(), amountMinor: '10.50' } }))
			.rejects.toMatchObject({ code: 'VALIDATION' });
		await expect(createCommission(db, { actor: ALICE, workspaceId: 1, values: { ...base(), currency: 'REAIS' } }))
			.rejects.toMatchObject({ code: 'VALIDATION' });
		expect((await listCommissions(db, { actor: ALICE, workspaceId: 1 })).total).toBe(before);
	});

	it('never accepts a client from another workspace', async () => {
		await expect(createCommission(db, { actor: ALICE, workspaceId: 1, values: { ...base(), clientId: daveClient } }))
			.rejects.toMatchObject({ code: 'NOT_FOUND' });
	});

	it('keeps code unique per workspace, not globally', async () => {
		const code = 'CO-SHARED-001';
		await createCommission(db, { actor: ALICE, workspaceId: 1, values: { ...base(), code } });
		await expect(createCommission(db, { actor: ALICE, workspaceId: 1, values: { ...base(), code } }))
			.rejects.toMatchObject({ code: 'DUPLICATE_CODE' });
		const other = await createCommission(db, { actor: DAVE, workspaceId: 2, values: { ...base(), clientId: daveClient, code } });
		expect(other.workspaceId).toBe(2);
	});

	it('isolates workspaces and enforces roles', async () => {
		await expect(listCommissions(db, { actor: DAVE, workspaceId: 1 })).rejects.toMatchObject({ code: 'FORBIDDEN' });
		await expect(createCommission(db, { actor: CAROL, workspaceId: 1, values: base() })).rejects.toMatchObject({ code: 'FORBIDDEN' });
		const viewerList = await listCommissions(db, { actor: CAROL, workspaceId: 1 });
		expect(viewerList.rows.length).toBeGreaterThan(0);
	});

	it('archived workspace is read-only', async () => {
		await expect(listCommissions(db, { actor: ALICE, workspaceId: 3 })).resolves.toMatchObject({ total: expect.any(Number) });
		await expect(createCommission(db, { actor: ALICE, workspaceId: 3, values: base() })).rejects.toMatchObject({ code: 'FORBIDDEN' });
	});

	it('supports search, status filter and pagination', async () => {
		await createCommission(db, { actor: ALICE, workspaceId: 1, values: { ...base(), code: 'CO-SEARCH-001', title: 'Feiticeira da maré' } });
		const search = await listCommissions(db, { actor: ALICE, workspaceId: 1, query: { search: 'CO-SEARCH-001' } });
		expect(search.total).toBe(1);
		const active = await listCommissions(db, { actor: ALICE, workspaceId: 1, query: { status: 'active' } });
		expect(active.rows.every((r) => r.status === 'active')).toBe(true);
		const page = await listCommissions(db, { actor: ALICE, workspaceId: 1, query: { pageSize: 2, page: 2 } });
		expect(page.page).toBe(2);
		expect(page.rows.length).toBeLessThanOrEqual(2);
	});

	it('optimistic concurrency: stale updates and transitions lose', async () => {
		const row = await createCommission(db, { actor: ALICE, workspaceId: 1, values: { ...base(), code: 'CO-RACE-001' } });
		const updated = await updateCommission(db, { actor: ALICE, workspaceId: 1, commissionId: row.id, expectedVersion: row.version, values: { ...base(), clientId: aliceClient, code: 'CO-RACE-001', title: 'Editado' } });
		expect(updated.version).toBe(1);
		await expect(updateCommission(db, { actor: ALICE, workspaceId: 1, commissionId: row.id, expectedVersion: 0, values: { ...base(), clientId: aliceClient, code: 'CO-RACE-001' } }))
			.rejects.toMatchObject({ code: 'VERSION_CONFLICT' });
		await expect(transitionCommission(db, { actor: ALICE, workspaceId: 1, commissionId: row.id, expectedVersion: 0, to: 'quoted' }))
			.rejects.toMatchObject({ code: 'VERSION_CONFLICT' });
	});

	it('walks the lifecycle and rejects invalid edges', async () => {
		let row = await createCommission(db, { actor: ALICE, workspaceId: 1, values: { ...base(), code: 'CO-LIFE-001' } });
		await expect(transitionCommission(db, { actor: ALICE, workspaceId: 1, commissionId: row.id, expectedVersion: row.version, to: 'delivered' }))
			.rejects.toMatchObject({ code: 'INVALID_TRANSITION' });
		for (const to of ['quoted', 'active', 'in_review', 'delivered', 'closed'] as const) {
			row = await transitionCommission(db, { actor: ALICE, workspaceId: 1, commissionId: row.id, expectedVersion: row.version, to });
			expect(row.status).toBe(to);
		}
		await expect(transitionCommission(db, { actor: ALICE, workspaceId: 1, commissionId: row.id, expectedVersion: row.version, to: 'active' }))
			.rejects.toMatchObject({ code: 'INVALID_TRANSITION' });
		const history = await commissionHistory(db, { actor: ALICE, workspaceId: 1, commissionId: row.id });
		expect(history.filter((h) => h.action === 'commission.status_changed')).toHaveLength(5);
	});

	it('history is workspace-scoped and authorized', async () => {
		const row = await createCommission(db, { actor: ALICE, workspaceId: 1, values: { ...base(), code: 'CO-HIST-001' } });
		await expect(commissionHistory(db, { actor: DAVE, workspaceId: 1, commissionId: row.id })).rejects.toMatchObject({ code: 'FORBIDDEN' });
		const other = await createCommission(db, { actor: DAVE, workspaceId: 2, values: { ...base(), clientId: daveClient, code: 'CO-HIST-002' } });
		await expect(commissionHistory(db, { actor: ALICE, workspaceId: 1, commissionId: other.id })).rejects.toMatchObject({ code: 'NOT_FOUND' });
	});

	it('a referenced client cannot be deleted (RESTRICT)', async () => {
		const row = await createCommission(db, { actor: ALICE, workspaceId: 1, values: { ...base(), code: 'CO-FK-001' } });
		expect(row.clientId).toBe(aliceClient);
		const error = await db.delete(clients).where(and(eq(clients.id, aliceClient), eq(clients.workspaceId, 1))).then(() => null, (e: unknown) => e);
		expect(error).not.toBeNull();
		const code = (error as { cause?: { code?: string }; code?: string })?.cause?.code ?? (error as { code?: string })?.code;
		expect(['23503', '23001']).toContain(code);
	});
});
