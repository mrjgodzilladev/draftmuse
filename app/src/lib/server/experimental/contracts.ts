/**
 * CD-GOV-006 · shared contract for the experimental capacity flow.
 * The same parser is used by the form action and the JSON API; the UI never
 * decides authorization, it only renders what the server returns.
 */
export type ReserveRequest = {
	workspaceId: number;
	capacityPoolId: number;
	commissionId: number;
	requestId: string;
	brief: string;
};

export type ApiOk<T> = { ok: true; data: T };
export type ApiErr = { ok: false; code: string; status: number; message: string; field?: string };
export type ApiResult<T> = ApiOk<T> | ApiErr;

const positiveInt = (v: unknown): number | null => {
	const n = typeof v === 'number' ? v : typeof v === 'string' && /^\d+$/.test(v.trim()) ? Number(v) : NaN;
	return Number.isSafeInteger(n) && n > 0 ? n : null;
};

export function parseReserveInput(raw: Record<string, unknown>): { ok: true; value: ReserveRequest } | { ok: false; field: string; message: string } {
	const workspaceId = positiveInt(raw.workspaceId);
	if (!workspaceId) return { ok: false, field: 'workspaceId', message: 'Selecione um workspace válido.' };
	const capacityPoolId = positiveInt(raw.capacityPoolId);
	if (!capacityPoolId) return { ok: false, field: 'capacityPoolId', message: 'Selecione um período de capacidade válido.' };
	const commissionId = positiveInt(raw.commissionId);
	if (!commissionId) return { ok: false, field: 'commissionId', message: 'Selecione uma comissão válida.' };
	const requestId = String(raw.requestId ?? '').trim();
	if (!requestId || requestId.length > 200) return { ok: false, field: 'requestId', message: 'A chave de operação deve ter de 1 a 200 caracteres.' };
	const brief = String(raw.brief ?? '').trim();
	if (brief.length > 500) return { ok: false, field: 'brief', message: 'O briefing deve ter no máximo 500 caracteres.' };
	return { ok: true, value: { workspaceId, capacityPoolId, commissionId, requestId, brief } };
}
