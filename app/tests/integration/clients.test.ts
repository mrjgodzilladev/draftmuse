import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { and, eq } from 'drizzle-orm';
import { getDatabase, closeDatabase } from '#lib/server/db/client';
import { auditEvents, clients } from '#lib/server/db/schema';
import { createClient, clientHistory, listClients, setClientStatus, updateClient } from '#lib/server/repositories/clients';
import { seedFixtures } from '../fixtures/seed';

const database = getDatabase();
const db = database.db;
const ALICE = { userId: 'user-alice' };   // owner of workspace 1
const CAROL = { userId: 'user-carol' };   // viewer of workspace 1
const DAVE = { userId: 'user-dave' };     // owner of workspace 2

beforeAll(async () => { await seedFixtures(db); });
afterAll(async () => { await closeDatabase(); });

describe('clients slice (PostgreSQL + authorization)', () => {
	it('creates a normalized client and records an audit event', async () => {
		const row = await createClient(db, {
			actor: ALICE, workspaceId: 1,
			values: { name: '  Estúdio Maré  ', email: ' Contato@Mare.Test ', company: 'Maré', notes: '' }
		});
		expect(row).toMatchObject({ workspaceId: 1, name: 'Estúdio Maré', email: 'contato@mare.test', company: 'Maré', notes: null, status: 'active', version: 0 });
		const audit = await db.select().from(auditEvents).where(and(eq(auditEvents.entity, 'client'), eq(auditEvents.entityId, String(row.id))));
		expect(audit.map((a) => a.action)).toContain('client.created');
	});

	it('rejects invalid input before touching the database', async () => {
		const before = await db.select().from(clients);
		await expect(createClient(db, { actor: ALICE, workspaceId: 1, values: { name: '', email: 'bad' } }))
			.rejects.toMatchObject({ code: 'VALIDATION' });
		await expect(createClient(db, { actor: ALICE, workspaceId: 1, values: { name: 'Ana', email: 'not-an-email' } }))
			.rejects.toMatchObject({ code: 'VALIDATION' });
		expect(await db.select().from(clients)).toHaveLength(before.length);
	});

	it('keeps workspaces isolated: an outsider can neither list nor write', async () => {
		await expect(listClients(db, { actor: DAVE, workspaceId: 1 })).rejects.toMatchObject({ code: 'FORBIDDEN' });
		await expect(createClient(db, { actor: DAVE, workspaceId: 1, values: { name: 'Invasor' } }))
			.rejects.toMatchObject({ code: 'FORBIDDEN' });
	});

	it('viewer reads but cannot write', async () => {
		const list = await listClients(db, { actor: CAROL, workspaceId: 1 });
		expect(list.rows.length).toBeGreaterThan(0);
		await expect(createClient(db, { actor: CAROL, workspaceId: 1, values: { name: 'X' } }))
			.rejects.toMatchObject({ code: 'FORBIDDEN' });
	});

	it('archived workspace is read-only', async () => {
		await expect(listClients(db, { actor: ALICE, workspaceId: 3 })).resolves.toMatchObject({ total: expect.any(Number) });
		await expect(createClient(db, { actor: ALICE, workspaceId: 3, values: { name: 'X' } }))
			.rejects.toMatchObject({ code: 'FORBIDDEN' });
	});

	it('lists only the selected workspace', async () => {
		const list = await listClients(db, { actor: ALICE, workspaceId: 1 });
		expect(list.rows.length).toBeGreaterThan(0);
		expect(list.rows.every((r) => r.workspaceId === 1)).toBe(true);
		expect(list.total).toBe(list.rows.length);
	});

	it('searches name, email and company case-insensitively', async () => {
		await createClient(db, { actor: ALICE, workspaceId: 1, values: { name: 'Zeta Procura', email: 'Busca@Zeta.Test', company: 'Companhia Única' } });
		expect((await listClients(db, { actor: ALICE, workspaceId: 1, query: { search: 'zeta pro' } })).total).toBe(1);
		expect((await listClients(db, { actor: ALICE, workspaceId: 1, query: { search: 'busca@zeta' } })).total).toBe(1);
		expect((await listClients(db, { actor: ALICE, workspaceId: 1, query: { search: 'companhia única' } })).total).toBe(1);
		expect((await listClients(db, { actor: ALICE, workspaceId: 1, query: { search: '%%%' } })).total).toBe(0);
	});

	it('filters by status and paginates deterministically', async () => {
		const active = await listClients(db, { actor: ALICE, workspaceId: 1, query: { status: 'active', pageSize: 2, page: 1 } });
		expect(active.rows.length).toBeLessThanOrEqual(2);
		expect(active.rows.every((r) => r.status === 'active')).toBe(true);
		const secondPage = await listClients(db, { actor: ALICE, workspaceId: 1, query: { pageSize: 2, page: 2 } });
		expect(secondPage.page).toBe(2);
		expect(secondPage.rows.map((r) => r.id)).not.toEqual(active.rows.map((r) => r.id));
		expect(secondPage.total).toBeGreaterThanOrEqual(active.total);
	});

	it('returns the audit history of one client, workspace-scoped', async () => {
		const row = await createClient(db, { actor: ALICE, workspaceId: 1, values: { name: 'Histórico' } });
		await updateClient(db, { actor: ALICE, workspaceId: 1, clientId: row.id, expectedVersion: row.version, values: { name: 'Histórico 2' } });
		const history = await clientHistory(db, { actor: ALICE, workspaceId: 1, clientId: row.id });
		expect(history.map((h) => h.action)).toEqual(expect.arrayContaining(['client.created', 'client.updated']));
		await expect(clientHistory(db, { actor: DAVE, workspaceId: 1, clientId: row.id })).rejects.toMatchObject({ code: 'FORBIDDEN' });
		const otherWorkspace = await createClient(db, { actor: DAVE, workspaceId: 2, values: { name: 'Alheio' } });
		await expect(clientHistory(db, { actor: ALICE, workspaceId: 1, clientId: otherWorkspace.id })).rejects.toMatchObject({ code: 'NOT_FOUND' });
	});

	it('optimistic concurrency: a stale version loses', async () => {
		const row = await createClient(db, { actor: ALICE, workspaceId: 1, values: { name: 'Concorrente' } });
		const results = await Promise.allSettled([
			updateClient(db, { actor: ALICE, workspaceId: 1, clientId: row.id, expectedVersion: row.version, values: { name: 'Versão A' } }),
			updateClient(db, { actor: ALICE, workspaceId: 1, clientId: row.id, expectedVersion: row.version, values: { name: 'Versão B' } })
		]);
		const fulfilled = results.filter((r) => r.status === 'fulfilled');
		const rejected = results.filter((r) => r.status === 'rejected');
		expect(fulfilled).toHaveLength(1);
		expect(rejected).toHaveLength(1);
		expect((rejected[0] as PromiseRejectedResult).reason).toMatchObject({ code: 'VERSION_CONFLICT' });
		const [final] = await db.select().from(clients).where(eq(clients.id, row.id));
		expect(final.version).toBe(1);
	});

	it('a client id from another workspace is NOT_FOUND, not leaked', async () => {
		const other = await createClient(db, { actor: DAVE, workspaceId: 2, values: { name: 'Do outro estúdio' } });
		await expect(updateClient(db, { actor: ALICE, workspaceId: 1, clientId: other.id, expectedVersion: other.version, values: { name: 'Tentativa' } }))
			.rejects.toMatchObject({ code: 'NOT_FOUND' });
	});

	it('archives and restores with audit trail', async () => {
		const row = await createClient(db, { actor: ALICE, workspaceId: 1, values: { name: 'Arquivável' } });
		const archived = await setClientStatus(db, { actor: ALICE, workspaceId: 1, clientId: row.id, expectedVersion: row.version, status: 'archived' });
		expect(archived.status).toBe('archived');
		const restored = await setClientStatus(db, { actor: ALICE, workspaceId: 1, clientId: row.id, expectedVersion: archived.version, status: 'active' });
		expect(restored.status).toBe('active');
		const audit = await db.select().from(auditEvents).where(eq(auditEvents.entityId, String(row.id)));
		expect(audit.map((a) => a.action)).toEqual(expect.arrayContaining(['client.archived', 'client.restored']));
	});
});
