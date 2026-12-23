import type { Actions, PageServerLoad } from './$types';
import { fail } from '@sveltejs/kit';
import { experimentalContext } from '../../../../lib/server/experimental/request';
import { workspacesFor } from '../../../../lib/server/experimental/capacity-service';
import { getDatabase } from '../../../../lib/server/db/client';
import { DomainError, isDatabaseUnavailable } from '../../../../lib/server/db/errors';
import {
	clientHistory, createClient, listClients, setClientStatus, updateClient
} from '../../../../lib/server/repositories/clients';
import { isClientStatus, normalizeClientListQuery } from '../../../../lib/domain/clients';

const EMPTY = {
	workspaces: [], selectedWorkspace: null, clients: [], total: 0, page: 1, pageSize: 10,
	query: { search: '', status: 'all' as const, page: 1, pageSize: 10 },
	history: null, historyClientId: null, dbUnavailable: false
};

export const load: PageServerLoad = async ({ parent, url }) => {
	const { user } = await parent();
	if (!user) return EMPTY;
	try {
		const workspaces = await workspacesFor(user.id);
		const selectedWorkspace = Number(url.searchParams.get('workspace') ?? workspaces[0]?.id ?? 0) || null;
		const query = normalizeClientListQuery(Object.fromEntries(url.searchParams));
		const historyClientId = Number(url.searchParams.get('history')) || null;
		const list = selectedWorkspace
			? await listClients(getDatabase().db, { actor: { userId: user.id }, workspaceId: selectedWorkspace, query })
			: { rows: [], total: 0, page: query.page, pageSize: query.pageSize, query };
		const history = selectedWorkspace && historyClientId
			? await clientHistory(getDatabase().db, { actor: { userId: user.id }, workspaceId: selectedWorkspace, clientId: historyClientId })
			: null;
		return {
			workspaces,
			selectedWorkspace,
			clients: list.rows.map((r) => ({
				id: r.id, name: r.name, email: r.email, company: r.company, notes: r.notes,
				status: r.status, version: r.version, updatedAt: r.updatedAt.toISOString()
			})),
			total: list.total, page: list.page, pageSize: list.pageSize, query: list.query,
			history: history?.map((h) => ({
				id: h.id, action: h.action, detail: h.detail, actorUserId: h.actorUserId,
				createdAt: h.createdAt.toISOString()
			})) ?? null,
			historyClientId,
			dbUnavailable: false
		};
	} catch (e) {
		if (isDatabaseUnavailable(e)) return { ...EMPTY, dbUnavailable: true };
		throw e;
	}
};

function mapError(e: unknown) {
	if (e instanceof DomainError) return fail(e.httpStatus, { error: e.message, code: e.code });
	if (isDatabaseUnavailable(e)) {
		return fail(503, { error: 'Banco de dados indisponível; nada foi aplicado. Tente novamente.', code: 'DATABASE_UNAVAILABLE' });
	}
	console.error('clients action failed:', e instanceof Error ? e.message : e);
	return fail(500, { error: 'Falha inesperada; nada foi aplicado.', code: 'INTERNAL_ERROR' });
}

function workspaceIdOf(form: FormData): number | null {
	const id = Number(form.get('workspaceId'));
	return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function versionOf(form: FormData): number | null {
	const v = Number(form.get('version'));
	return Number.isSafeInteger(v) && v >= 0 ? v : null;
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
		const workspaceId = workspaceIdOf(form);
		if (!workspaceId) return fail(400, { error: 'Workspace inválido.', code: 'VALIDATION' });
		try {
			const row = await createClient(getDatabase().db, { actor: { userId: user.id }, workspaceId, values: valuesOf(form) });
			return { ok: true, message: `Cliente "${row.name}" criado.` };
		} catch (e) {
			return mapError(e);
		}
	},
	update: async ({ request, cookies, getClientAddress }) => {
		const user = await experimentalContext({ cookies, getClientAddress });
		if (!user) return fail(401, { error: 'Sessão expirada. Entre novamente.', code: 'UNAUTHENTICATED' });
		const form = await request.formData();
		const workspaceId = workspaceIdOf(form);
		const clientId = Number(form.get('clientId'));
		const expectedVersion = versionOf(form);
		if (!workspaceId || !Number.isSafeInteger(clientId) || expectedVersion === null) {
			return fail(400, { error: 'Requisição inválida.', code: 'VALIDATION' });
		}
		try {
			const row = await updateClient(getDatabase().db, { actor: { userId: user.id }, workspaceId, clientId, expectedVersion, values: valuesOf(form) });
			return { ok: true, message: `Cliente "${row.name}" atualizado (versão ${row.version}).` };
		} catch (e) {
			return mapError(e);
		}
	},
	archive: async ({ request, cookies, getClientAddress }) => {
		const user = await experimentalContext({ cookies, getClientAddress });
		if (!user) return fail(401, { error: 'Sessão expirada. Entre novamente.', code: 'UNAUTHENTICATED' });
		const form = await request.formData();
		const workspaceId = workspaceIdOf(form);
		const clientId = Number(form.get('clientId'));
		const expectedVersion = versionOf(form);
		const status = String(form.get('status') ?? '');
		if (!workspaceId || !Number.isSafeInteger(clientId) || expectedVersion === null || !isClientStatus(status)) {
			return fail(400, { error: 'Requisição inválida.', code: 'VALIDATION' });
		}
		try {
			const row = await setClientStatus(getDatabase().db, { actor: { userId: user.id }, workspaceId, clientId, expectedVersion, status });
			return { ok: true, message: `Cliente "${row.name}" ${row.status === 'archived' ? 'arquivado' : 'restaurado'}.` };
		} catch (e) {
			return mapError(e);
		}
	}
};
