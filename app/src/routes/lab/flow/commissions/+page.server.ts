import type { Actions, PageServerLoad } from './$types';
import { fail } from '@sveltejs/kit';
import { experimentalContext } from '../../../../lib/server/experimental/request';
import { workspacesFor } from '../../../../lib/server/experimental/capacity-service';
import { getDatabase } from '../../../../lib/server/db/client';
import { DomainError, isDatabaseUnavailable } from '../../../../lib/server/db/errors';
import { createCommission, listCommissions, transitionCommission } from '../../../../lib/server/repositories/commissions';
import { listClients } from '../../../../lib/server/repositories/clients';
import { isCommissionStatus, normalizeCommissionListQuery } from '../../../../lib/domain/commissions';

const EMPTY = {
	workspaces: [], selectedWorkspace: null, commissions: [], clients: [], total: 0,
	page: 1, pageSize: 10, query: { search: '', status: 'all' }, dbUnavailable: false
};

export const load: PageServerLoad = async ({ parent, url }) => {
	const { user } = await parent();
	if (!user) return EMPTY;
	try {
		const db = getDatabase().db;
		const workspaces = await workspacesFor(user.id);
		const selectedWorkspace = Number(url.searchParams.get('workspace') ?? workspaces[0]?.id ?? 0) || null;
		if (!selectedWorkspace) return { ...EMPTY, workspaces };
		const query = normalizeCommissionListQuery(Object.fromEntries(url.searchParams));
		const list = await listCommissions(db, { actor: { userId: user.id }, workspaceId: selectedWorkspace, query });
		const clients = await listClients(db, { actor: { userId: user.id }, workspaceId: selectedWorkspace, query: { pageSize: 50 } });
		return {
			workspaces, selectedWorkspace,
			commissions: list.rows.map((r) => ({
				id: r.id, code: r.code, title: r.title, description: r.description, status: r.status,
				dueAt: r.dueAt, amountMinor: r.amountMinor, currency: r.currency, version: r.version,
				clientId: r.clientId
			})),
			clients: clients.rows.map((c) => ({ id: c.id, name: c.name })),
			total: list.total, page: list.page, pageSize: list.pageSize, query: list.query, dbUnavailable: false
		};
	} catch (e) {
		if (isDatabaseUnavailable(e)) return { ...EMPTY, dbUnavailable: true };
		throw e;
	}
};

function mapError(e: unknown) {
	if (e instanceof DomainError) return fail(e.httpStatus, { error: e.message, code: e.code });
	if (isDatabaseUnavailable(e)) return fail(503, { error: 'Banco de dados indisponível; nada foi aplicado.', code: 'DATABASE_UNAVAILABLE' });
	console.error('commissions action failed:', e instanceof Error ? e.message : e);
	return fail(500, { error: 'Falha inesperada; nada foi aplicado.', code: 'INTERNAL_ERROR' });
}

function valuesOf(form: FormData) {
	const values: Record<string, string> = {};
	for (const [key, value] of form) if (typeof value === 'string') values[key] = value;
	return values;
}

export const actions: Actions = {
	create: async ({ request, cookies, getClientAddress }) => {
		const user = await experimentalContext({ cookies, getClientAddress });
		if (!user) return fail(401, { error: 'Sessão expirada. Entre novamente.', code: 'UNAUTHENTICATED' });
		const form = await request.formData();
		const workspaceId = Number(form.get('workspaceId'));
		if (!Number.isSafeInteger(workspaceId) || workspaceId <= 0) return fail(400, { error: 'Workspace inválido.', code: 'VALIDATION' });
		try {
			const row = await createCommission(getDatabase().db, { actor: { userId: user.id }, workspaceId, values: valuesOf(form) });
			return { ok: true, message: `Comissão ${row.code} criada.` };
		} catch (e) {
			return mapError(e);
		}
	},
	transition: async ({ request, cookies, getClientAddress }) => {
		const user = await experimentalContext({ cookies, getClientAddress });
		if (!user) return fail(401, { error: 'Sessão expirada. Entre novamente.', code: 'UNAUTHENTICATED' });
		const form = await request.formData();
		const workspaceId = Number(form.get('workspaceId'));
		const commissionId = Number(form.get('commissionId'));
		const version = Number(form.get('version'));
		const to = String(form.get('to') ?? '');
		if (!Number.isSafeInteger(workspaceId) || !Number.isSafeInteger(commissionId) || !Number.isSafeInteger(version) || !isCommissionStatus(to)) {
			return fail(400, { error: 'Requisição inválida.', code: 'VALIDATION' });
		}
		try {
			const row = await transitionCommission(getDatabase().db, { actor: { userId: user.id }, workspaceId, commissionId, expectedVersion: version, to });
			return { ok: true, message: `Comissão ${row.code} agora está em ${row.status}.` };
		} catch (e) {
			return mapError(e);
		}
	}
};
