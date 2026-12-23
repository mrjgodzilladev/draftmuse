/**
 * CD-GOV-006B · persisted project slice with tasks and derived progress.
 * Every read/write authorizes inside the transaction; progress comes from task
 * states; a completed project cannot hide an open task.
 */
import { and, desc, eq, ilike, inArray, or, sql } from 'drizzle-orm';
import {
	canTransitionProject, isProjectStatus, isTaskStatus, parseProjectInput, parseTaskInput,
	progressOf, type ProjectStatus, type TaskStatus
} from '../../domain/projects';
import { escapeLike, pageParams } from '../../domain/query';
import type { Database } from '../db/client';
import { auditEvents, clients, commissions, projectTasks, projects } from '../db/schema';
import { notFound, openTasks, projectCompleted, validationFailed, versionConflict } from '../db/errors';
import { authorize } from './authorization';

export type ProjectActor = { userId: string };
type Tx = Parameters<Parameters<Database['db']['transaction']>[0]>[0];

export type ProjectListQuery = { search: string; status: ProjectStatus | 'all'; page: number; pageSize: number };
export function normalizeProjectListQuery(raw: Record<string, unknown>): ProjectListQuery {
	const search = typeof raw.search === 'string' ? raw.search.trim().slice(0, 160) : '';
	const statusRaw = typeof raw.status === 'string' ? raw.status.trim() : '';
	const status: ProjectStatus | 'all' = isProjectStatus(statusRaw) ? statusRaw : 'all';
	return { search, status, ...pageParams(raw) };
}

function parsedProject(values: Record<string, unknown>) {
	const result = parseProjectInput(values);
	if (!result.ok) throw validationFailed(result.message);
	return result.value;
}

async function requireReferences(tx: Tx, workspaceId: number, clientId: number | null, commissionId: number | null) {
	if (clientId !== null) {
		const row = await tx.select({ id: clients.id }).from(clients)
			.where(and(eq(clients.id, clientId), eq(clients.workspaceId, workspaceId))).limit(1);
		if (!row.length) throw notFound();
	}
	if (commissionId !== null) {
		const row = await tx.select({ id: commissions.id }).from(commissions)
			.where(and(eq(commissions.id, commissionId), eq(commissions.workspaceId, workspaceId))).limit(1);
		if (!row.length) throw notFound();
	}
}

async function requireProject(tx: Tx, workspaceId: number, projectId: number) {
	const row = await tx.select({ id: projects.id }).from(projects)
		.where(and(eq(projects.id, projectId), eq(projects.workspaceId, workspaceId))).limit(1);
	if (!row.length) throw notFound();
}

async function audit(tx: Tx, input: { workspaceId: number; actorUserId: string; action: string; entity: string; entityId: string; detail: Record<string, unknown> }) {
	await tx.insert(auditEvents).values({
		workspaceId: input.workspaceId, actorUserId: input.actorUserId, action: input.action,
		entity: input.entity, entityId: input.entityId, detail: input.detail
	});
}

export async function listProjects(
	database: Database['db'],
	input: { actor: ProjectActor; workspaceId: number; query?: Record<string, unknown> }
) {
	const q = normalizeProjectListQuery(input.query ?? {});
	return database.transaction(async (tx) => {
		await authorize(tx, input.actor.userId, input.workspaceId, 'project:read');
		const term = q.search ? `%${escapeLike(q.search)}%` : null;
		const where = and(
			eq(projects.workspaceId, input.workspaceId),
			q.status === 'all' ? undefined : eq(projects.status, q.status),
			term ? or(ilike(projects.name, term), ilike(projects.description, term)) : undefined
		);
		const rows = await tx.select().from(projects).where(where)
			.orderBy(desc(projects.updatedAt), desc(projects.id)).limit(q.pageSize).offset((q.page - 1) * q.pageSize);
		const total = (await tx.select({ n: sql<number>`count(*)::int` }).from(projects).where(where))[0]?.n ?? 0;
		const ids = rows.map((r) => r.id);
		const tasks = ids.length
			? await tx.select({ projectId: projectTasks.projectId, status: projectTasks.status }).from(projectTasks).where(inArray(projectTasks.projectId, ids))
			: [];
		return {
			rows: rows.map((r) => ({ ...r, progress: progressOf(tasks.filter((t) => t.projectId === r.id)) })),
			total, page: q.page, pageSize: q.pageSize, query: q
		};
	});
}

export async function createProject(database: Database['db'], input: { actor: ProjectActor; workspaceId: number; values: Record<string, unknown> }) {
	const value = parsedProject(input.values);
	return database.transaction(async (tx) => {
		await authorize(tx, input.actor.userId, input.workspaceId, 'project:write');
		await requireReferences(tx, input.workspaceId, value.clientId, value.commissionId);
		const [row] = await tx.insert(projects).values({ workspaceId: input.workspaceId, ...value }).returning();
		await audit(tx, { workspaceId: input.workspaceId, actorUserId: input.actor.userId, action: 'project.created', entity: 'project', entityId: String(row.id), detail: { name: row.name } });
		return row;
	});
}

export async function updateProject(database: Database['db'], input: { actor: ProjectActor; workspaceId: number; projectId: number; expectedVersion: number; values: Record<string, unknown> }) {
	const value = parsedProject(input.values);
	return database.transaction(async (tx) => {
		await authorize(tx, input.actor.userId, input.workspaceId, 'project:write');
		await requireReferences(tx, input.workspaceId, value.clientId, value.commissionId);
		const [row] = await tx.update(projects)
			.set({ ...value, version: sql`${projects.version} + 1`, updatedAt: new Date() })
			.where(and(eq(projects.id, input.projectId), eq(projects.workspaceId, input.workspaceId), eq(projects.version, input.expectedVersion)))
			.returning();
		if (!row) {
			const exists = await tx.select({ id: projects.id }).from(projects)
				.where(and(eq(projects.id, input.projectId), eq(projects.workspaceId, input.workspaceId))).limit(1);
			throw exists.length ? versionConflict() : notFound();
		}
		await audit(tx, { workspaceId: input.workspaceId, actorUserId: input.actor.userId, action: 'project.updated', entity: 'project', entityId: String(row.id), detail: { version: row.version } });
		return row;
	});
}

export async function setProjectStatus(database: Database['db'], input: { actor: ProjectActor; workspaceId: number; projectId: number; expectedVersion: number; to: ProjectStatus }) {
	if (!isProjectStatus(input.to)) throw validationFailed('Status inválido.');
	return database.transaction(async (tx) => {
		await authorize(tx, input.actor.userId, input.workspaceId, 'project:write');
		const [current] = await tx.select({ status: projects.status, version: projects.version }).from(projects)
			.where(and(eq(projects.id, input.projectId), eq(projects.workspaceId, input.workspaceId))).limit(1);
		if (!current) throw notFound();
		if (current.version !== input.expectedVersion) throw versionConflict();
		if (!isProjectStatus(current.status) || !canTransitionProject(current.status, input.to)) throw validationFailed('Transição de projeto inválida.');
		if (input.to === 'completed') {
			const open = (await tx.select({ n: sql<number>`count(*)::int` }).from(projectTasks)
				.where(and(eq(projectTasks.projectId, input.projectId), sql`${projectTasks.status} <> 'done'`)))[0]?.n ?? 0;
			if (open > 0) throw openTasks();
		}
		const [row] = await tx.update(projects)
			.set({ status: input.to, version: sql`${projects.version} + 1`, updatedAt: new Date() })
			.where(and(eq(projects.id, input.projectId), eq(projects.workspaceId, input.workspaceId), eq(projects.version, input.expectedVersion)))
			.returning();
		if (!row) throw versionConflict();
		await audit(tx, { workspaceId: input.workspaceId, actorUserId: input.actor.userId, action: 'project.status_changed', entity: 'project', entityId: String(row.id), detail: { from: current.status, to: row.status } });
		return row;
	});
}

export async function addTask(database: Database['db'], input: { actor: ProjectActor; workspaceId: number; projectId: number; values: Record<string, unknown> }) {
	const parsed = parseTaskInput(input.values);
	if (!parsed.ok) throw validationFailed(parsed.message);
	return database.transaction(async (tx) => {
		await authorize(tx, input.actor.userId, input.workspaceId, 'project:write');
		await requireProject(tx, input.workspaceId, input.projectId);
		const [row] = await tx.insert(projectTasks).values({
			projectId: input.projectId, workspaceId: input.workspaceId, title: parsed.value.title, status: parsed.value.status
		}).returning();
		await audit(tx, { workspaceId: input.workspaceId, actorUserId: input.actor.userId, action: 'task.created', entity: 'task', entityId: String(row.id), detail: { projectId: input.projectId } });
		return row;
	});
}

export async function setTaskStatus(database: Database['db'], input: { actor: ProjectActor; workspaceId: number; taskId: number; expectedVersion: number; to: TaskStatus }) {
	if (!isTaskStatus(input.to)) throw validationFailed('Status de tarefa inválido.');
	return database.transaction(async (tx) => {
		await authorize(tx, input.actor.userId, input.workspaceId, 'project:write');
		const [task] = await tx.select({ id: projectTasks.id, projectId: projectTasks.projectId, version: projectTasks.version })
			.from(projectTasks).where(and(eq(projectTasks.id, input.taskId), eq(projectTasks.workspaceId, input.workspaceId))).limit(1);
		if (!task) throw notFound();
		const [project] = await tx.select({ status: projects.status }).from(projects).where(eq(projects.id, task.projectId)).limit(1);
		if (project?.status === 'completed' && input.to !== 'done') throw projectCompleted();
		const [row] = await tx.update(projectTasks)
			.set({ status: input.to, version: sql`${projectTasks.version} + 1`, updatedAt: new Date() })
			.where(and(eq(projectTasks.id, input.taskId), eq(projectTasks.workspaceId, input.workspaceId), eq(projectTasks.version, input.expectedVersion)))
			.returning();
		if (!row) throw versionConflict();
		await audit(tx, { workspaceId: input.workspaceId, actorUserId: input.actor.userId, action: 'task.status_changed', entity: 'task', entityId: String(row.id), detail: { to: row.status, projectId: task.projectId } });
		return row;
	});
}

export async function tasksOf(database: Database['db'], input: { actor: ProjectActor; workspaceId: number; projectId: number }) {
	return database.transaction(async (tx) => {
		await authorize(tx, input.actor.userId, input.workspaceId, 'project:read');
		await requireProject(tx, input.workspaceId, input.projectId);
		const tasks = await tx.select().from(projectTasks)
			.where(and(eq(projectTasks.projectId, input.projectId), eq(projectTasks.workspaceId, input.workspaceId)))
			.orderBy(projectTasks.position, projectTasks.id);
		return { tasks, progress: progressOf(tasks) };
	});
}

export async function projectHistory(database: Database['db'], input: { actor: ProjectActor; workspaceId: number; projectId: number }) {
	return database.transaction(async (tx) => {
		await authorize(tx, input.actor.userId, input.workspaceId, 'project:read');
		await requireProject(tx, input.workspaceId, input.projectId);
		const taskIds = (await tx.select({ id: projectTasks.id }).from(projectTasks).where(eq(projectTasks.projectId, input.projectId))).map((t) => String(t.id));
		const projectEvents = await tx.select({ id: auditEvents.id, action: auditEvents.action, entity: auditEvents.entity, entityId: auditEvents.entityId, detail: auditEvents.detail, createdAt: auditEvents.createdAt })
			.from(auditEvents)
			.where(and(eq(auditEvents.entity, 'project'), eq(auditEvents.entityId, String(input.projectId)), eq(auditEvents.workspaceId, input.workspaceId)));
		const taskEvents = taskIds.length
			? await tx.select({ id: auditEvents.id, action: auditEvents.action, entity: auditEvents.entity, entityId: auditEvents.entityId, detail: auditEvents.detail, createdAt: auditEvents.createdAt })
				.from(auditEvents).where(and(eq(auditEvents.entity, 'task'), inArray(auditEvents.entityId, taskIds), eq(auditEvents.workspaceId, input.workspaceId)))
			: [];
		return [...projectEvents, ...taskEvents].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime() || b.id - a.id);
	});
}
