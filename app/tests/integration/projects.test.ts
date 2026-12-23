import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { eq } from 'drizzle-orm';
import { getDatabase, closeDatabase } from '#lib/server/db/client';
import { clients, commissions, projectTasks, projects, auditEvents } from '#lib/server/db/schema';
import {
	addTask, createProject, listProjects, projectHistory, setProjectStatus, setTaskStatus, tasksOf, updateProject
} from '#lib/server/repositories/projects';
import { seedFixtures } from '../fixtures/seed';

const database = getDatabase();
const db = database.db;
const ALICE = { userId: 'user-alice' };
const CAROL = { userId: 'user-carol' };
const DAVE = { userId: 'user-dave' };
let aliceClient = 0;
let aliceCommission = 0;
let daveClient = 0;

beforeAll(async () => {
	await seedFixtures(db);
	aliceClient = (await db.select().from(clients).where(eq(clients.workspaceId, 1)))[0].id;
	aliceCommission = (await db.select().from(commissions).where(eq(commissions.workspaceId, 1)))[0].id;
	daveClient = (await db.select().from(clients).where(eq(clients.workspaceId, 2)))[0].id;
});
afterAll(async () => { await closeDatabase(); });

const base = () => ({ name: 'Projeto de teste', clientId: aliceClient, commissionId: aliceCommission, priority: 'high', dueAt: '2027-06-01' });

describe('projects slice (PostgreSQL + authorization + derived progress)', () => {
	it('creates with client and commission of the workspace, and audits', async () => {
		const row = await createProject(db, { actor: ALICE, workspaceId: 1, values: { ...base(), name: 'Rebranding Aurora' } });
		expect(row).toMatchObject({ workspaceId: 1, clientId: aliceClient, commissionId: aliceCommission, status: 'planned', priority: 'high', version: 0 });
		const history = await projectHistory(db, { actor: ALICE, workspaceId: 1, projectId: row.id });
		expect(history.map((h) => h.action)).toContain('project.created');
	});

	it('never accepts references from another workspace', async () => {
		await expect(createProject(db, { actor: ALICE, workspaceId: 1, values: { ...base(), clientId: daveClient } }))
			.rejects.toMatchObject({ code: 'NOT_FOUND' });
	});

	it('derives progress from task states and blocks completion with open tasks', async () => {
		const project = await createProject(db, { actor: ALICE, workspaceId: 1, values: { ...base(), name: 'Progresso' } });
		const t1 = await addTask(db, { actor: ALICE, workspaceId: 1, projectId: project.id, values: { title: 'Briefing' } });
		const t2 = await addTask(db, { actor: ALICE, workspaceId: 1, projectId: project.id, values: { title: 'Rascunho' } });
		const t3 = await addTask(db, { actor: ALICE, workspaceId: 1, projectId: project.id, values: { title: 'Entrega' } });
		expect((await tasksOf(db, { actor: ALICE, workspaceId: 1, projectId: project.id })).progress).toEqual({ done: 0, total: 3, percent: 0 });

		await setTaskStatus(db, { actor: ALICE, workspaceId: 1, taskId: t1.id, expectedVersion: t1.version, to: 'done' });
		const afterTwo = await setTaskStatus(db, { actor: ALICE, workspaceId: 1, taskId: t2.id, expectedVersion: t2.version, to: 'done' });
		expect(afterTwo.status).toBe('done');
		expect((await tasksOf(db, { actor: ALICE, workspaceId: 1, projectId: project.id })).progress).toEqual({ done: 2, total: 3, percent: 66 });

		const active = await setProjectStatus(db, { actor: ALICE, workspaceId: 1, projectId: project.id, expectedVersion: project.version, to: 'active' });
		await expect(setProjectStatus(db, { actor: ALICE, workspaceId: 1, projectId: project.id, expectedVersion: active.version, to: 'completed' }))
			.rejects.toMatchObject({ code: 'OPEN_TASKS' });

		const t3done = await setTaskStatus(db, { actor: ALICE, workspaceId: 1, taskId: t3.id, expectedVersion: t3.version, to: 'done' });
		const completed = await setProjectStatus(db, { actor: ALICE, workspaceId: 1, projectId: project.id, expectedVersion: active.version, to: 'completed' });
		expect(completed.status).toBe('completed');
		await expect(setTaskStatus(db, { actor: ALICE, workspaceId: 1, taskId: t3done.id, expectedVersion: t3done.version, to: 'doing' }))
			.rejects.toMatchObject({ code: 'PROJECT_COMPLETED' });
		const reopened = await setProjectStatus(db, { actor: ALICE, workspaceId: 1, projectId: project.id, expectedVersion: completed.version, to: 'active' });
		expect(reopened.status).toBe('active');
	});

	it('optimistic concurrency on projects and tasks', async () => {
		const project = await createProject(db, { actor: ALICE, workspaceId: 1, values: { ...base(), name: 'Corrida' } });
		const updated = await updateProject(db, { actor: ALICE, workspaceId: 1, projectId: project.id, expectedVersion: project.version, values: { ...base(), name: 'Corrida 2' } });
		expect(updated.version).toBe(1);
		await expect(updateProject(db, { actor: ALICE, workspaceId: 1, projectId: project.id, expectedVersion: 0, values: base() }))
			.rejects.toMatchObject({ code: 'VERSION_CONFLICT' });
		const task = await addTask(db, { actor: ALICE, workspaceId: 1, projectId: project.id, values: { title: 'T' } });
		await setTaskStatus(db, { actor: ALICE, workspaceId: 1, taskId: task.id, expectedVersion: task.version, to: 'doing' });
		await expect(setTaskStatus(db, { actor: ALICE, workspaceId: 1, taskId: task.id, expectedVersion: task.version, to: 'done' }))
			.rejects.toMatchObject({ code: 'VERSION_CONFLICT' });
	});

	it('enforces roles and workspace isolation', async () => {
		await expect(listProjects(db, { actor: DAVE, workspaceId: 1 })).rejects.toMatchObject({ code: 'FORBIDDEN' });
		await expect(createProject(db, { actor: CAROL, workspaceId: 1, values: base() })).rejects.toMatchObject({ code: 'FORBIDDEN' });
		await expect(listProjects(db, { actor: CAROL, workspaceId: 1 })).resolves.toMatchObject({ total: expect.any(Number) });
		await expect(createProject(db, { actor: ALICE, workspaceId: 3, values: base() })).rejects.toMatchObject({ code: 'FORBIDDEN' });
		await expect(listProjects(db, { actor: ALICE, workspaceId: 3 })).resolves.toMatchObject({ total: expect.any(Number) });
	});

	it('lists with search, status filter, pagination and progress', async () => {
		await createProject(db, { actor: ALICE, workspaceId: 1, values: { ...base(), name: 'Busca Única 006B' } });
		const search = await listProjects(db, { actor: ALICE, workspaceId: 1, query: { search: 'busca única' } });
		expect(search.total).toBe(1);
		expect(search.rows[0].progress).toEqual({ done: 0, total: 0, percent: 0 });
		const page = await listProjects(db, { actor: ALICE, workspaceId: 1, query: { pageSize: 2, page: 2 } });
		expect(page.page).toBe(2);
		expect(page.rows.length).toBeLessThanOrEqual(2);
	});

	it('cascades tasks when a project is deleted, and the audit trail survives', async () => {
		const project = await createProject(db, { actor: ALICE, workspaceId: 1, values: { ...base(), name: 'Descartável' } });
		const task = await addTask(db, { actor: ALICE, workspaceId: 1, projectId: project.id, values: { title: 'Some junto' } });
		await db.delete(projects).where(eq(projects.id, project.id));
		expect(await db.select().from(projectTasks).where(eq(projectTasks.projectId, project.id))).toHaveLength(0);
		expect(await db.select().from(projectTasks).where(eq(projectTasks.id, task.id))).toHaveLength(0);
		const history = await db.select().from(auditEvents);
		expect(history.some((h) => h.action === 'project.created' && h.entityId === String(project.id))).toBe(true);
	});
});
