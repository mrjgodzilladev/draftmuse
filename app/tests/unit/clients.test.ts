import { describe, it, expect } from 'vitest';
import { parseClientInput, CLIENT_LIMITS, isClientStatus, normalizeClientListQuery, escapeLike } from '#lib/domain/clients';
import { isDatabaseUnavailable } from '#lib/server/db/errors';

describe('client input validation (pure)', () => {
	it('accepts and normalizes a valid client', () => {
		const r = parseClientInput({ name: '  Estúdio Maré  ', email: ' Contato@Mare.Test ', company: ' Maré ', notes: '' });
		expect(r).toEqual({ ok: true, value: { name: 'Estúdio Maré', email: 'contato@mare.test', company: 'Maré', notes: null } });
	});

	it('turns absent optional fields into null', () => {
		const r = parseClientInput({ name: 'Ana' });
		expect(r).toEqual({ ok: true, value: { name: 'Ana', email: null, company: null, notes: null } });
	});

	it('requires a name', () => {
		expect(parseClientInput({ name: '   ' })).toMatchObject({ ok: false, field: 'name' });
		expect(parseClientInput({})).toMatchObject({ ok: false, field: 'name' });
	});

	it('enforces the name limit', () => {
		const r = parseClientInput({ name: 'x'.repeat(CLIENT_LIMITS.name + 1) });
		expect(r).toMatchObject({ ok: false, field: 'name' });
	});

	it('rejects malformed e-mail and keeps the field name', () => {
		for (const email of ['no-at.test', 'a@b', 'a b@c.test', 'a@b@c.test']) {
			expect(parseClientInput({ name: 'Ana', email })).toMatchObject({ ok: false, field: 'email' });
		}
	});

	it('enforces company and notes limits', () => {
		expect(parseClientInput({ name: 'Ana', company: 'x'.repeat(CLIENT_LIMITS.company + 1) })).toMatchObject({ ok: false, field: 'company' });
		expect(parseClientInput({ name: 'Ana', notes: 'x'.repeat(CLIENT_LIMITS.notes + 1) })).toMatchObject({ ok: false, field: 'notes' });
	});

	it('ignores non-string values instead of coercing them', () => {
		const r = parseClientInput({ name: 'Ana', email: 42 as unknown, company: {} as unknown });
		expect(r).toEqual({ ok: true, value: { name: 'Ana', email: null, company: null, notes: null } });
	});

	it('recognizes only the known statuses', () => {
		expect(isClientStatus('active')).toBe(true);
		expect(isClientStatus('archived')).toBe(true);
		expect(isClientStatus('deleted')).toBe(false);
		expect(isClientStatus(undefined)).toBe(false);
	});

	it('normalizes list parameters and caps hostile input', () => {
		expect(normalizeClientListQuery({})).toEqual({ search: '', status: 'all', page: 1, pageSize: 10 });
		expect(normalizeClientListQuery({ search: '  ana  ', status: 'archived', page: '2', pageSize: '5' }))
			.toEqual({ search: 'ana', status: 'archived', page: 2, pageSize: 5 });
		expect(normalizeClientListQuery({ status: 'bogus', page: '-1', pageSize: '9999' }))
			.toEqual({ search: '', status: 'all', page: 1, pageSize: 50 });
		expect(normalizeClientListQuery({ page: String(Number.MAX_SAFE_INTEGER) }).page).toBe(10_000);
	});

	it('escapes LIKE wildcards', () => {
		expect(escapeLike('100%_a\\b')).toBe('100\\%\\_a\\\\b');
	});

	it('classifies database unavailability from connection errors only', () => {
		expect(isDatabaseUnavailable({ code: 'ECONNREFUSED' })).toBe(true);
		expect(isDatabaseUnavailable({ code: '57P01' })).toBe(true);
		expect(isDatabaseUnavailable(new Error('Connection terminated unexpectedly'))).toBe(true);
		expect(isDatabaseUnavailable({ code: '23505' })).toBe(false);
		expect(isDatabaseUnavailable(new Error('duplicate key'))).toBe(false);
		expect(isDatabaseUnavailable(null)).toBe(false);
	});
});
