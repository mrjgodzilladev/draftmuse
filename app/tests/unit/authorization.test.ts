import { describe, it, expect } from 'vitest';
import { isAllowed, type Action, type Actor, type WorkspaceRole } from '#lib/domain/authorization';

const ACTIONS: Action[] = [
	'workspace:manage', 'member:manage', 'commission:read', 'commission:write', 'capacity:read',
	'capacity:reserve', 'capacity:cancel', 'capacity:manage', 'proposal:read', 'proposal:accept',
	'delivery:read', 'delivery:create', 'portal:manage', 'client:read', 'client:write', 'project:read', 'project:write', 'export'
];
const ROLES: WorkspaceRole[] = ['owner', 'manager', 'assistant', 'viewer'];
const member = (role: WorkspaceRole): Actor => ({ kind: 'member', userId: 'u', role });

describe('authorization matrix (pure policy)', () => {
	it('denies anonymous for every action', () => {
		for (const a of ACTIONS) expect(isAllowed({ kind: 'anonymous' }, a)).toBe(false);
	});

	it('owner is the only role allowed to manage the workspace and members', () => {
		for (const role of ROLES) {
			const expected = role === 'owner';
			expect(isAllowed(member(role), 'workspace:manage')).toBe(expected);
			expect(isAllowed(member(role), 'member:manage')).toBe(expected);
		}
	});

	it('viewer is read-only', () => {
		for (const a of ACTIONS) {
			const read = ['commission:read', 'capacity:read', 'proposal:read', 'delivery:read', 'client:read', 'project:read'].includes(a);
			expect(isAllowed(member('viewer'), a)).toBe(read);
		}
	});

	it('assistant cannot manage capacity or portal, manager can', () => {
		expect(isAllowed(member('assistant'), 'capacity:manage')).toBe(false);
		expect(isAllowed(member('assistant'), 'capacity:reserve')).toBe(true);
		expect(isAllowed(member('manager'), 'capacity:manage')).toBe(true);
		expect(isAllowed(member('manager'), 'portal:manage')).toBe(true);
		expect(isAllowed(member('assistant'), 'portal:manage')).toBe(false);
	});

	it('archived workspace is read-only', () => {
		for (const a of ACTIONS) {
			const read = ['commission:read', 'capacity:read', 'proposal:read', 'delivery:read', 'client:read', 'project:read'].includes(a);
			expect(isAllowed(member('owner'), a, { workspaceArchived: true })).toBe(read);
		}
	});

	it('client records are least privilege', () => {
		expect(isAllowed(member('viewer'), 'client:read')).toBe(true);
		expect(isAllowed(member('viewer'), 'client:write')).toBe(false);
		expect(isAllowed(member('viewer'), 'project:read')).toBe(true);
		expect(isAllowed(member('viewer'), 'project:write')).toBe(false);
		for (const role of ['owner', 'manager', 'assistant'] as const) {
			expect(isAllowed(member(role), 'client:write')).toBe(true);
			expect(isAllowed(member(role), 'project:write')).toBe(true);
		}
		expect(isAllowed({ kind: 'portal', clientId: 'c', scope: 'approve' }, 'client:read')).toBe(false);
	});

	it('portal scopes are least privilege', () => {
		const portal = (scope: 'read' | 'comment' | 'approve'): Actor => ({ kind: 'portal', clientId: 'c', scope });
		expect(isAllowed(portal('read'), 'proposal:accept')).toBe(false);
		expect(isAllowed(portal('approve'), 'proposal:accept')).toBe(true);
		for (const scope of ['read', 'comment', 'approve'] as const) {
			expect(isAllowed(portal(scope), 'capacity:reserve')).toBe(false);
			expect(isAllowed(portal(scope), 'export')).toBe(false);
		}
	});
});
