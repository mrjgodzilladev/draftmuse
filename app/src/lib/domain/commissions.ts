/**
 * CD-GOV-006B · commission domain: validation and lifecycle.
 * Money is an integer count of minor units plus an ISO-4217 code. Floats are
 * rejected at the boundary so no rounding error can enter the ledger.
 */
import { pageParams } from './query';

export const COMMISSION_STATUSES = ['draft', 'quoted', 'active', 'in_review', 'delivered', 'closed', 'cancelled'] as const;
export type CommissionStatus = (typeof COMMISSION_STATUSES)[number];

export function isCommissionStatus(value: unknown): value is CommissionStatus {
	return typeof value === 'string' && (COMMISSION_STATUSES as readonly string[]).includes(value);
}

const TRANSITIONS: Record<CommissionStatus, ReadonlySet<CommissionStatus>> = {
	draft: new Set(['quoted', 'cancelled']),
	quoted: new Set(['draft', 'active', 'cancelled']),
	active: new Set(['in_review', 'cancelled']),
	in_review: new Set(['active', 'delivered', 'cancelled']),
	delivered: new Set(['in_review', 'closed']),
	closed: new Set(),
	cancelled: new Set()
};

/** Default deny: only the explicit edges are allowed. A no-op is not a transition. */
export function canTransition(from: CommissionStatus, to: CommissionStatus): boolean {
	return from !== to && TRANSITIONS[from].has(to);
}

export type CommissionInput = {
	clientId: number;
	code: string;
	title: string;
	description: string | null;
	dueAt: string | null;
	amountMinor: number;
	currency: string;
};

export type CommissionParse =
	| { ok: true; value: CommissionInput }
	| { ok: false; field: keyof CommissionInput; message: string };

export const COMMISSION_LIMITS = { code: 40, title: 160, description: 2000, amountMinor: 9_007_199_254_740_991 } as const;
const CODE_SHAPE = /^[A-Z][A-Z0-9-]{2,39}$/;
const CURRENCY_SHAPE = /^[A-Z]{3}$/;
const DATE_SHAPE = /^\d{4}-\d{2}-\d{2}$/;

const text = (raw: unknown): string => (typeof raw === 'string' ? raw.trim() : '');

/** Rejects rolled-over dates such as 2027-02-30, which Date would silently accept. */
function isValidDate(value: string): boolean {
	if (!DATE_SHAPE.test(value)) return false;
	const date = new Date(`${value}T00:00:00Z`);
	return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

/** Exact non-negative integer in minor units: digits only, no sign, no decimal point. */
export function parseAmountMinor(raw: unknown): number | null {
	const value = typeof raw === 'number' ? String(raw) : text(raw);
	if (!/^\d{1,16}$/.test(value)) return null;
	const n = Number(value);
	return Number.isSafeInteger(n) && n >= 0 && n <= COMMISSION_LIMITS.amountMinor ? n : null;
}

export function parseCommissionInput(raw: Record<string, unknown>): CommissionParse {
	const clientId = Number(raw.clientId);
	if (!Number.isSafeInteger(clientId) || clientId <= 0) {
		return { ok: false, field: 'clientId', message: 'Cliente inválido.' };
	}
	const code = text(raw.code).toUpperCase();
	if (!CODE_SHAPE.test(code) || code.length > COMMISSION_LIMITS.code) {
		return { ok: false, field: 'code', message: 'Código deve começar com letra e usar apenas A-Z, 0-9 e hífen (3–40).' };
	}
	const title = text(raw.title);
	if (!title) return { ok: false, field: 'title', message: 'Informe o título da comissão.' };
	if (title.length > COMMISSION_LIMITS.title) {
		return { ok: false, field: 'title', message: `O título deve ter até ${COMMISSION_LIMITS.title} caracteres.` };
	}
	const description = text(raw.description) || null;
	if (description && description.length > COMMISSION_LIMITS.description) {
		return { ok: false, field: 'description', message: `A descrição deve ter até ${COMMISSION_LIMITS.description} caracteres.` };
	}
	const amountMinor = parseAmountMinor(raw.amountMinor ?? 0);
	if (amountMinor === null) {
		return { ok: false, field: 'amountMinor', message: 'Valor deve ser inteiro não negativo em unidades mínimas.' };
	}
	const currency = text(raw.currency).toUpperCase() || 'BRL';
	if (!CURRENCY_SHAPE.test(currency)) {
		return { ok: false, field: 'currency', message: 'Moeda deve ser um código ISO de 3 letras.' };
	}
	const dueRaw = text(raw.dueAt) || null;
	if (dueRaw && !isValidDate(dueRaw)) {
		return { ok: false, field: 'dueAt', message: 'Prazo deve ser uma data válida (AAAA-MM-DD).' };
	}
	return { ok: true, value: { clientId, code, title, description, dueAt: dueRaw, amountMinor, currency } };
}

export type CommissionListQuery = { search: string; status: CommissionStatus | 'all'; page: number; pageSize: number };

/** Normalizes untrusted list parameters with the same caps as the client list. */
export function normalizeCommissionListQuery(raw: Record<string, unknown>): CommissionListQuery {
	const search = text(raw.search ?? raw.q).slice(0, COMMISSION_LIMITS.title);
	const statusRaw = text(raw.status);
	const status: CommissionStatus | 'all' = isCommissionStatus(statusRaw) ? statusRaw : 'all';
	return { search, status, ...pageParams(raw) };
}
