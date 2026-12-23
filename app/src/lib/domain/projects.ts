/**
 * CD-GOV-006B · project domain: validation, lifecycle and derived progress.
 * Progress is a pure function of task states; nothing stores a second truth.
 */
import { isIsoDate } from './query';

export const PROJECT_STATUSES = ['planned', 'active', 'paused', 'completed', 'cancelled'] as const;
export const PROJECT_PRIORITIES = ['low', 'medium', 'high', 'urgent'] as const;
export const TASK_STATUSES = ['todo', 'doing', 'blocked', 'done'] as const;

export type ProjectStatus = (typeof PROJECT_STATUSES)[number];
export type ProjectPriority = (typeof PROJECT_PRIORITIES)[number];
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const isProjectStatus = (v: unknown): v is ProjectStatus => typeof v === 'string' && (PROJECT_STATUSES as readonly string[]).includes(v);
export const isProjectPriority = (v: unknown): v is ProjectPriority => typeof v === 'string' && (PROJECT_PRIORITIES as readonly string[]).includes(v);
export const isTaskStatus = (v: unknown): v is TaskStatus => typeof v === 'string' && (TASK_STATUSES as readonly string[]).includes(v);

const PROJECT_TRANSITIONS: Record<ProjectStatus, ReadonlySet<ProjectStatus>> = {
	planned: new Set(['active', 'cancelled']),
	active: new Set(['paused', 'completed', 'cancelled']),
	paused: new Set(['active', 'cancelled']),
	completed: new Set(['active']),
	cancelled: new Set()
};

/** Default deny; a no-op is not a transition. */
export function canTransitionProject(from: ProjectStatus, to: ProjectStatus): boolean {
	return from !== to && PROJECT_TRANSITIONS[from].has(to);
}

export type Progress = { done: number; total: number; percent: number };

/** Integer percentage, floor. No tasks means 0%, never a fake 100%. */
export function progressOf(tasks: readonly { status: string }[]): Progress {
	const total = tasks.length;
	const done = tasks.filter((t) => t.status === 'done').length;
	return { done, total, percent: total === 0 ? 0 : Math.floor((done * 100) / total) };
}

export const PROJECT_LIMITS = { name: 160, description: 2000, taskTitle: 200 } as const;
const text = (raw: unknown): string => (typeof raw === 'string' ? raw.trim() : '');

export type ProjectInput = {
	name: string; description: string | null; clientId: number | null; commissionId: number | null;
	priority: ProjectPriority; dueAt: string | null;
};
export type ProjectParse = { ok: true; value: ProjectInput } | { ok: false; field: keyof ProjectInput; message: string };

export function parseProjectInput(raw: Record<string, unknown>): ProjectParse {
	const name = text(raw.name);
	if (!name) return { ok: false, field: 'name', message: 'Informe o nome do projeto.' };
	if (name.length > PROJECT_LIMITS.name) return { ok: false, field: 'name', message: `O nome deve ter até ${PROJECT_LIMITS.name} caracteres.` };
	const description = text(raw.description) || null;
	if (description && description.length > PROJECT_LIMITS.description) {
		return { ok: false, field: 'description', message: `A descrição deve ter até ${PROJECT_LIMITS.description} caracteres.` };
	}
	const clientId = optionalId(raw.clientId);
	if (clientId === undefined) return { ok: false, field: 'clientId', message: 'Cliente inválido.' };
	const commissionId = optionalId(raw.commissionId);
	if (commissionId === undefined) return { ok: false, field: 'commissionId', message: 'Comissão inválida.' };
	const priorityRaw = text(raw.priority) || 'medium';
	if (!isProjectPriority(priorityRaw)) return { ok: false, field: 'priority', message: 'Prioridade inválida.' };
	const dueRaw = text(raw.dueAt) || null;
	if (dueRaw && !isIsoDate(dueRaw)) return { ok: false, field: 'dueAt', message: 'Prazo deve ser uma data válida (AAAA-MM-DD).' };
	return { ok: true, value: { name, description, clientId, commissionId, priority: priorityRaw, dueAt: dueRaw } };
}

/** null means "absent"; undefined means "present but invalid". */
function optionalId(raw: unknown): number | null | undefined {
	if (raw === undefined || raw === null || raw === '') return null;
	const n = Number(raw);
	return Number.isSafeInteger(n) && n > 0 ? n : undefined;
}

export type TaskInput = { title: string; status: TaskStatus };
export function parseTaskInput(raw: Record<string, unknown>): { ok: true; value: TaskInput } | { ok: false; message: string } {
	const title = text(raw.title);
	if (!title) return { ok: false, message: 'Informe o título da tarefa.' };
	if (title.length > PROJECT_LIMITS.taskTitle) return { ok: false, message: `O título deve ter até ${PROJECT_LIMITS.taskTitle} caracteres.` };
	const statusRaw = text(raw.status) || 'todo';
	if (!isTaskStatus(statusRaw)) return { ok: false, message: 'Status de tarefa inválido.' };
	return { ok: true, value: { title, status: statusRaw } };
}
