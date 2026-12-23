import { describe, it, expect } from 'vitest';
import {
	canTransitionProject, isProjectStatus, isTaskStatus, parseProjectInput, parseTaskInput,
	progressOf, PROJECT_STATUSES
} from '#lib/domain/projects';

describe('derived progress', () => {
	it('is a pure function of task states', () => {
		expect(progressOf([])).toEqual({ done: 0, total: 0, percent: 0 });
		expect(progressOf([{ status: 'todo' }, { status: 'done' }])).toEqual({ done: 1, total: 2, percent: 50 });
		expect(progressOf([{ status: 'done' }, { status: 'done' }, { status: 'doing' }])).toEqual({ done: 2, total: 3, percent: 66 });
		expect(progressOf([{ status: 'done' }])).toEqual({ done: 1, total: 1, percent: 100 });
	});

	it('never reports 100% without tasks', () => {
		expect(progressOf([]).percent).toBe(0);
	});
});

describe('project lifecycle', () => {
	it('allows only the explicit edges', () => {
		expect(canTransitionProject('planned', 'active')).toBe(true);
		expect(canTransitionProject('active', 'completed')).toBe(true);
		expect(canTransitionProject('completed', 'active')).toBe(true);
		expect(canTransitionProject('planned', 'completed')).toBe(false);
		expect(canTransitionProject('cancelled', 'active')).toBe(false);
		for (const s of PROJECT_STATUSES) expect(canTransitionProject(s, s)).toBe(false);
	});
});

describe('project and task validation', () => {
	const base = { name: 'Rebranding', clientId: '1', commissionId: '2', priority: 'high', dueAt: '2027-05-01' };

	it('accepts a valid project and defaults', () => {
		expect(parseProjectInput(base)).toMatchObject({ ok: true, value: { name: 'Rebranding', clientId: 1, commissionId: 2, priority: 'high', dueAt: '2027-05-01' } });
		expect(parseProjectInput({ name: 'Só nome' })).toMatchObject({ ok: true, value: { clientId: null, commissionId: null, priority: 'medium', dueAt: null } });
	});

	it('rejects invalid fields', () => {
		expect(parseProjectInput({ name: '' })).toMatchObject({ ok: false, field: 'name' });
		expect(parseProjectInput({ name: 'x', priority: 'urgentíssimo' })).toMatchObject({ ok: false, field: 'priority' });
		expect(parseProjectInput({ name: 'x', dueAt: '2027-02-30' })).toMatchObject({ ok: false, field: 'dueAt' });
		expect(parseProjectInput({ name: 'x', clientId: 'abc' })).toMatchObject({ ok: false, field: 'clientId' });
		expect(parseProjectInput({ name: 'x', commissionId: -1 })).toMatchObject({ ok: false, field: 'commissionId' });
	});

	it('validates tasks', () => {
		expect(parseTaskInput({ title: 'Briefing' })).toEqual({ ok: true, value: { title: 'Briefing', status: 'todo' } });
		expect(parseTaskInput({ title: 'Briefing', status: 'done' })).toEqual({ ok: true, value: { title: 'Briefing', status: 'done' } });
		expect(parseTaskInput({ title: '  ' })).toMatchObject({ ok: false });
		expect(parseTaskInput({ title: 'x', status: 'finished' })).toMatchObject({ ok: false });
	});

	it('recognizes only known values', () => {
		expect(isProjectStatus('completed')).toBe(true);
		expect(isProjectStatus('done')).toBe(false);
		expect(isTaskStatus('blocked')).toBe(true);
		expect(isTaskStatus('cancelled')).toBe(false);
	});
});
