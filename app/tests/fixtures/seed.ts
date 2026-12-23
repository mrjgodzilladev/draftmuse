import { sql } from 'drizzle-orm';
import type { Database } from '#lib/server/db/client';
import { users, workspaces, workspaceMembers, services, capacityPools, commissions, clients } from '#lib/server/db/schema';

/**
 * Synthetic fixtures for the capacity slice. Never real people or data.
 * Workspace 1: alice owner, bob manager, carol viewer. Workspace 2: dave owner.
 */
export async function seedFixtures(db: Database['db']) {
	await db.execute(sql`TRUNCATE app.audit_events, app.slot_reservations, app.clients, app.commissions, app.capacity_pools, app.services, app.workspace_members, app.workspaces, app.users RESTART IDENTITY CASCADE`);
	await db.insert(users).values([
		{ id: 'user-alice', email: 'alice@example.test', displayName: 'Alice Owner' },
		{ id: 'user-bob', email: 'bob@example.test', displayName: 'Bob Manager' },
		{ id: 'user-carol', email: 'carol@example.test', displayName: 'Carol Viewer' },
		{ id: 'user-dave', email: 'dave@example.test', displayName: 'Dave Other' },
		{ id: 'user-erin', email: 'erin@example.test', displayName: 'Erin Assistant' }
	]);
	await db.insert(workspaces).values([{ id: 1, name: 'Draftmuse Lab' }, { id: 2, name: 'Other Studio' }, { id: 3, name: 'Archived Studio', archivedAt: new Date('2026-01-01T00:00:00Z') }]);
	await db.insert(workspaceMembers).values([
		{ workspaceId: 1, userId: 'user-alice', role: 'owner' },
		{ workspaceId: 1, userId: 'user-bob', role: 'manager' },
		{ workspaceId: 1, userId: 'user-carol', role: 'viewer' },
		{ workspaceId: 1, userId: 'user-erin', role: 'assistant' },
		{ workspaceId: 2, userId: 'user-dave', role: 'owner' },
		{ workspaceId: 3, userId: 'user-alice', role: 'owner' }
	]);
	await db.insert(services).values([
		{ id: 1, workspaceId: 1, title: 'Ilustração de personagem', priceMinor: 50000, currency: 'BRL' },
		{ id: 2, workspaceId: 2, title: 'Outro serviço', priceMinor: 1000, currency: 'BRL' },
		{ id: 3, workspaceId: 3, title: 'Serviço arquivado', priceMinor: 2000, currency: 'BRL' }
	]);
	await db.insert(capacityPools).values([
		{ id: 1, workspaceId: 1, serviceId: 1, period: '2026-12', capacity: 5, reserved: 0 },
		{ id: 2, workspaceId: 2, serviceId: 2, period: '2026-12', capacity: 5, reserved: 0 },
		{ id: 3, workspaceId: 3, serviceId: 3, period: '2026-12', capacity: 5, reserved: 0 }
	]);
	await db.insert(commissions).values([
		{ id: 1, workspaceId: 1, capacityPoolId: 1, code: 'CO-LAB-001', title: 'Feiticeira da maré', status: 'active' },
		{ id: 2, workspaceId: 2, capacityPoolId: 2, code: 'CO-OTHER-001', title: 'Outro projeto', status: 'active' },
		{ id: 3, workspaceId: 3, capacityPoolId: 3, code: 'CO-ARCH-001', title: 'Projeto arquivado', status: 'active' }
	]);
	await db.insert(clients).values([
		{ workspaceId: 1, name: 'Estúdio Maré', email: 'contato@estudio-mare.test', company: 'Maré Ltda', notes: 'Cliente sintético do laboratório' },
		{ workspaceId: 2, name: 'Outro Cliente', email: 'outro@example.test', company: 'Outro Estúdio' }
	]);
	// Explicit ids do not advance bigserial sequences; keep inserts working after seeding.
	for (const table of ['workspaces', 'services', 'capacity_pools', 'commissions']) {
		await db.execute(sql.raw(`SELECT setval(pg_get_serial_sequence('app.${table}', 'id'), GREATEST((SELECT COALESCE(max(id), 1) FROM app.${table}), 1))`));
	}
}
