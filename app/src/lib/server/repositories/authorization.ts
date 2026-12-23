/**
 * CD-GOV-006A · server-side authorization shared by the repositories.
 * Role and archive state are always read from the database; a role, workspace
 * or user id coming from the client is never trusted.
 */
import { and, eq } from 'drizzle-orm';
import { isAllowed, isWorkspaceRole, type Action, type Actor } from '../../domain/authorization';
import type { Database } from '../db/client';
import { workspaceMembers, workspaces } from '../db/schema';
import { forbidden, notFound } from '../db/errors';

export type Tx = Parameters<Parameters<Database['db']['transaction']>[0]>[0];

export async function authorize(tx: Tx, userId: string, workspaceId: number, action: Action): Promise<Actor> {
	const workspace = await tx.select({ archivedAt: workspaces.archivedAt }).from(workspaces).where(eq(workspaces.id, workspaceId)).limit(1);
	if (!workspace.length) throw notFound();
	const member = await tx.select({ role: workspaceMembers.role }).from(workspaceMembers)
		.where(and(eq(workspaceMembers.workspaceId, workspaceId), eq(workspaceMembers.userId, userId)))
		.limit(1);
	const role = member[0]?.role;
	const actor: Actor = role && isWorkspaceRole(role)
		? { kind: 'member', userId, role }
		: { kind: 'anonymous' };
	if (!isAllowed(actor, action, { workspaceArchived: Boolean(workspace[0].archivedAt) })) throw forbidden();
	return actor;
}
