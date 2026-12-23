import type { RequestHandler } from './$types';
import { json } from '@sveltejs/kit';
import { experimentalContext } from '../../../../../lib/server/experimental/request';
import { reserveFor } from '../../../../../lib/server/experimental/capacity-service';
import { parseReserveInput } from '../../../../../lib/server/experimental/contracts';

// CD-GOV-006 · JSON contract shared with the UI service. Authorization is server-side.
export const POST: RequestHandler = async (event) => {
	const user = await experimentalContext(event);
	if (!user) return json({ ok: false, code: 'UNAUTHENTICATED', status: 401, message: 'Sessão experimental ausente ou expirada.' }, { status: 401 });
	let raw: Record<string, unknown>;
	try {
		raw = (await event.request.json()) as Record<string, unknown>;
	} catch {
		return json({ ok: false, code: 'INVALID_JSON', status: 400, message: 'Corpo JSON inválido.' }, { status: 400 });
	}
	const parsed = parseReserveInput(raw);
	if (!parsed.ok) return json({ ok: false, code: 'VALIDATION', status: 400, message: parsed.message, field: parsed.field }, { status: 400 });
	const result = await reserveFor(user.id, parsed.value);
	const status = result.ok ? (result.data.outcome === 'created' ? 201 : 200) : result.status;
	return json(result, { status });
};
