/**
 * Draftmuse authorization model (CD-GOV-004D).
 * Roles recovered from the CD-GOV-002 authorization model: owner, manager, assistant, viewer,
 * plus the portal scopes (read, comment, approve).
 * Default deny: an action is allowed only when the matrix explicitly allows it.
 */
export type WorkspaceRole = 'owner' | 'manager' | 'assistant' | 'viewer';
export type PortalScope = 'read' | 'comment' | 'approve';

export type Action =
	| 'workspace:manage'
	| 'member:manage'
	| 'commission:read'
	| 'commission:write'
	| 'capacity:read'
	| 'capacity:reserve'
	| 'capacity:cancel'
	| 'capacity:manage'
	| 'proposal:read'
	| 'proposal:accept'
	| 'delivery:read'
	| 'delivery:create'
	| 'portal:manage'
	| 'client:read'
	| 'client:write'
	| 'project:read'
	| 'project:write'
	| 'export';

export type Actor =
	| { kind: 'member'; userId: string; role: WorkspaceRole }
	| { kind: 'portal'; clientId: string; commissionId?: string; scope: PortalScope }
	| { kind: 'anonymous' };

export type Context = {
	/** Archived workspaces are read-only (CD-GOV-002 authorization model). */
	workspaceArchived?: boolean;
};

const READ_ACTIONS: ReadonlySet<Action> = new Set([
	'commission:read', 'capacity:read', 'proposal:read', 'delivery:read', 'client:read', 'project:read'
]);

const MATRIX: Record<WorkspaceRole, ReadonlySet<Action>> = {
	owner: new Set<Action>([
		'workspace:manage', 'member:manage', 'commission:read', 'commission:write',
		'capacity:read', 'capacity:reserve', 'capacity:cancel', 'capacity:manage',
		'proposal:read', 'proposal:accept', 'delivery:read', 'delivery:create', 'portal:manage',
		'client:read', 'client:write', 'project:read', 'project:write', 'export'
	]),
	manager: new Set<Action>([
		'commission:read', 'commission:write', 'capacity:read', 'capacity:reserve', 'capacity:cancel',
		'capacity:manage', 'proposal:read', 'delivery:read', 'delivery:create', 'portal:manage',
		'client:read', 'client:write', 'project:read', 'project:write', 'export'
	]),
	assistant: new Set<Action>([
		'commission:read', 'commission:write', 'capacity:read', 'capacity:reserve', 'capacity:cancel',
		'proposal:read', 'delivery:read', 'delivery:create', 'client:read', 'client:write', 'project:read', 'project:write'
	]),
	viewer: new Set<Action>(['commission:read', 'capacity:read', 'proposal:read', 'delivery:read', 'client:read', 'project:read'])
};

const PORTAL: Record<PortalScope, ReadonlySet<Action>> = {
	read: new Set<Action>(['commission:read', 'proposal:read', 'delivery:read']),
	comment: new Set<Action>(['commission:read', 'proposal:read', 'delivery:read']),
	approve: new Set<Action>(['commission:read', 'proposal:read', 'proposal:accept', 'delivery:read'])
};

/** Pure decision: no IO, no client-supplied role is ever passed here as trusted. */
export function isAllowed(actor: Actor, action: Action, ctx: Context = {}): boolean {
	if (actor.kind === 'anonymous') return false;
	const archived = ctx.workspaceArchived === true;
	if (archived && !READ_ACTIONS.has(action)) return false;
	if (actor.kind === 'member') return MATRIX[actor.role]?.has(action) ?? false;
	if (actor.kind === 'portal') return PORTAL[actor.scope]?.has(action) ?? false;
	return false;
}

export function isWorkspaceRole(value: unknown): value is WorkspaceRole {
	return value === 'owner' || value === 'manager' || value === 'assistant' || value === 'viewer';
}
