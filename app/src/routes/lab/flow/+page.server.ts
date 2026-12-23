import type { Actions, PageServerLoad } from './$types';
import { fail, redirect } from '@sveltejs/kit';
import { DEMO_IDENTITIES, signInDemo, signOut } from '../../../lib/server/experimental/identity';
import { COOKIE } from '../../../lib/server/experimental/cookie';
import { clearSessionCookie, experimentalContext, setSessionCookie } from '../../../lib/server/experimental/request';
import { capacityFor, poolsFor, reservationsFor, reserveFor, workspacesFor } from '../../../lib/server/experimental/capacity-service';
import { parseReserveInput } from '../../../lib/server/experimental/contracts';

export const load: PageServerLoad = async ({ parent, url }) => {
	const { user } = await parent();
	if (!user) {
		return { identities: DEMO_IDENTITIES, workspaces: [], pools: [], selectedWorkspace: null, selectedPool: null, capacity: null, reservations: null, suggestedRequestId: `req-${Date.now().toString(36)}` };
	}
	const workspaces = await workspacesFor(user.id);
	const selectedWorkspace = Number(url.searchParams.get('workspace') ?? workspaces[0]?.id ?? 0) || null;
	const pools = selectedWorkspace ? await poolsFor(user.id, selectedWorkspace) : [];
	const selectedPool = Number(url.searchParams.get('pool') ?? pools[0]?.id ?? 0) || null;
	const capacity = selectedWorkspace && selectedPool ? await capacityFor(user.id, selectedWorkspace, selectedPool) : null;
	const reservations = selectedWorkspace && selectedPool ? await reservationsFor(user.id, selectedWorkspace, selectedPool) : null;
	return { identities: DEMO_IDENTITIES, workspaces, pools, selectedWorkspace, selectedPool, capacity, reservations, suggestedRequestId: `req-${Date.now().toString(36)}` };
};

export const actions: Actions = {
	signIn: async ({ request, cookies, getClientAddress, url }) => {
		const data = await request.formData();
		const email = String(data.get('email') ?? '');
		try {
			const token = await signInDemo(email, getClientAddress());
			setSessionCookie(cookies, token, url.protocol === 'https:');
		} catch (e) {
			return fail(400, { signInError: e instanceof Error ? e.message : 'Falha ao entrar' });
		}
		redirect(303, '/lab/flow');
	},
	signOut: async ({ cookies }) => {
		await signOut(cookies.get(COOKIE));
		clearSessionCookie(cookies);
		redirect(303, '/lab/flow');
	},
	reserve: async ({ request, cookies, getClientAddress }) => {
		// Actions re-check the context instead of trusting that a layout ran.
		const user = await experimentalContext({ cookies, getClientAddress });
		if (!user) return fail(401, { reserveError: 'Sessão expirada. Entre novamente.', reserveCode: 'UNAUTHENTICATED' });
		const form = await request.formData();
		const values = Object.fromEntries([...form.entries()].map(([k, v]) => [k, String(v)]));
		const parsed = parseReserveInput(values);
		if (!parsed.ok) return fail(400, { reserveError: parsed.message, reserveField: parsed.field, reserveCode: 'VALIDATION', values });
		const result = await reserveFor(user.id, parsed.value);
		if (!result.ok) return fail(result.status, { reserveError: result.message, reserveCode: result.code, values });
		return { reserveResult: result.data, values };
	}
};
