/**
 * CD-GOV-006A · client domain validation (pure, no IO).
 * The same rules are mirrored by CHECK constraints in app.clients; the server
 * rejects first with a field-level message and the database is the last line.
 */
import { escapeLike, pageParams } from './query';

export type ClientInput = { name: string; email: string | null; company: string | null; notes: string | null };

export type ParseResult<T> =
	| { ok: true; value: T }
	| { ok: false; field: 'name' | 'email' | 'company' | 'notes'; message: string };

const EMAIL_SHAPE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const CLIENT_LIMITS = { name: 120, email: 254, company: 120, notes: 2000 } as const;

const text = (raw: unknown): string => (typeof raw === 'string' ? raw.trim() : '');
const optional = (raw: unknown): string | null => text(raw) || null;

export function parseClientInput(raw: Record<string, unknown>): ParseResult<ClientInput> {
	const name = text(raw.name);
	if (!name) return { ok: false, field: 'name', message: 'Informe o nome do cliente.' };
	if (name.length > CLIENT_LIMITS.name) {
		return { ok: false, field: 'name', message: `O nome deve ter até ${CLIENT_LIMITS.name} caracteres.` };
	}
	const email = optional(raw.email)?.toLowerCase() ?? null;
	if (email && email.length > CLIENT_LIMITS.email) {
		return { ok: false, field: 'email', message: `O e-mail deve ter até ${CLIENT_LIMITS.email} caracteres.` };
	}
	if (email && !EMAIL_SHAPE.test(email)) return { ok: false, field: 'email', message: 'E-mail inválido.' };
	const company = optional(raw.company);
	if (company && company.length > CLIENT_LIMITS.company) {
		return { ok: false, field: 'company', message: `A empresa deve ter até ${CLIENT_LIMITS.company} caracteres.` };
	}
	const notes = optional(raw.notes);
	if (notes && notes.length > CLIENT_LIMITS.notes) {
		return { ok: false, field: 'notes', message: `As notas devem ter até ${CLIENT_LIMITS.notes} caracteres.` };
	}
	return { ok: true, value: { name, email, company, notes } };
}

export type ClientStatus = 'active' | 'archived';
export function isClientStatus(value: unknown): value is ClientStatus {
	return value === 'active' || value === 'archived';
}

export type ClientListQuery = { search: string; status: ClientStatus | 'all'; page: number; pageSize: number };

/** Normalizes untrusted list parameters. Caps keep a hostile query from forcing a huge scan. */
export function normalizeClientListQuery(raw: Record<string, unknown>): ClientListQuery {
	const search = text(raw.search ?? raw.q).slice(0, CLIENT_LIMITS.name);
	const statusRaw = text(raw.status);
	const status: ClientStatus | 'all' = isClientStatus(statusRaw) ? statusRaw : 'all';
	const { page, pageSize } = pageParams(raw);
	return { search, status, page, pageSize };
}

export { escapeLike };
