import type { RequestHandler } from './$types';
import { json } from '@sveltejs/kit';
import { experimentalContext } from '../../../../../lib/server/experimental/request';
import { capacityFor } from '../../../../../lib/server/experimental/capacity-service';

// CD-GOV-006 · JSON contract shared with the UI service. Authorization is server-side.
export const GET: RequestHandler = async (event) => {
	const user = await experimentalContext(event);
	if (!user) return json({ ok: false, code: 'UNAUTHENTICATED', status: 401, message: 'Sessão experimental ausente ou expirada.' }, { status: 401 });
	const workspaceId = Number(event.url.searchParams.get('workspace'));
	const poolId = Number(event.url.searchParams.get('pool'));
	if (!Number.isSafeInteger(workspaceId) || workspaceId <= 0 || !Number.isSafeInteger(poolId) || poolId <= 0) {
		return json({ ok: false, code: 'VALIDATION', status: 400, message: 'workspace e pool são obrigatórios.' }, { status: 400 });
	}
	const result = await capacityFor(user.id, workspaceId, poolId);
	return json(result, { status: result.ok ? 200 : result.status });
};
