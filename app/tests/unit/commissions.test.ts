import { describe, it, expect } from 'vitest';
import {
	canTransition, isCommissionStatus, normalizeCommissionListQuery, parseAmountMinor,
	parseCommissionInput, COMMISSION_STATUSES
} from '#lib/domain/commissions';

describe('commission money (exact minor units)', () => {
	it('accepts non-negative integers as strings or numbers', () => {
		expect(parseAmountMinor('0')).toBe(0);
		expect(parseAmountMinor('250000')).toBe(250000);
		expect(parseAmountMinor(999)).toBe(999);
		expect(parseAmountMinor('9007199254740991')).toBe(9007199254740991);
	});

	it('rejects floats, signs, letters and overflow', () => {
		for (const bad of ['10.5', '1e3', '-1', '+1', 'abc', '', 10.5, -3, Number.MAX_SAFE_INTEGER + 1, '9007199254740992']) {
			expect(parseAmountMinor(bad)).toBeNull();
		}
	});
});

describe('commission input validation', () => {
	const base = { clientId: 1, code: 'co-nova-001', title: 'Ilustração', amountMinor: '150000', currency: 'brl' };

	it('normalizes code and currency to uppercase', () => {
		const r = parseCommissionInput(base);
		expect(r).toMatchObject({ ok: true, value: { code: 'CO-NOVA-001', currency: 'BRL', amountMinor: 150000, dueAt: null, description: null } });
	});

	it('requires a positive client and a valid code', () => {
		expect(parseCommissionInput({ ...base, clientId: 0 })).toMatchObject({ ok: false, field: 'clientId' });
		expect(parseCommissionInput({ ...base, code: '1BAD' })).toMatchObject({ ok: false, field: 'code' });
		expect(parseCommissionInput({ ...base, code: 'A' })).toMatchObject({ ok: false, field: 'code' });
	});

	it('requires a title and a valid currency', () => {
		expect(parseCommissionInput({ ...base, title: '  ' })).toMatchObject({ ok: false, field: 'title' });
		expect(parseCommissionInput({ ...base, currency: 'REAIS' })).toMatchObject({ ok: false, field: 'currency' });
		expect(parseCommissionInput({ ...base, currency: '1AB' })).toMatchObject({ ok: false, field: 'currency' });
	});

	it('rejects float money at the boundary', () => {
		expect(parseCommissionInput({ ...base, amountMinor: '10.50' })).toMatchObject({ ok: false, field: 'amountMinor' });
		expect(parseCommissionInput({ ...base, amountMinor: '-5' })).toMatchObject({ ok: false, field: 'amountMinor' });
	});

	it('validates the due date shape and existence', () => {
		expect(parseCommissionInput({ ...base, dueAt: '2027-02-30' })).toMatchObject({ ok: false, field: 'dueAt' });
		expect(parseCommissionInput({ ...base, dueAt: '01/02/2027' })).toMatchObject({ ok: false, field: 'dueAt' });
		expect(parseCommissionInput({ ...base, dueAt: '2027-02-28' })).toMatchObject({ ok: true, value: { dueAt: '2027-02-28' } });
	});
});

describe('commission lifecycle', () => {
	it('allows only the explicit edges', () => {
		expect(canTransition('draft', 'quoted')).toBe(true);
		expect(canTransition('draft', 'delivered')).toBe(false);
		expect(canTransition('quoted', 'active')).toBe(true);
		expect(canTransition('active', 'in_review')).toBe(true);
		expect(canTransition('in_review', 'delivered')).toBe(true);
		expect(canTransition('delivered', 'closed')).toBe(true);
		expect(canTransition('closed', 'active')).toBe(false);
	});

	it('treats terminal states and no-ops as invalid', () => {
		for (const status of COMMISSION_STATUSES) expect(canTransition(status, status)).toBe(false);
		for (const target of COMMISSION_STATUSES) {
			expect(canTransition('closed', target)).toBe(false);
			expect(canTransition('cancelled', target)).toBe(false);
		}
	});

	it('recognizes only known statuses', () => {
		expect(isCommissionStatus('in_review')).toBe(true);
		expect(isCommissionStatus('paid')).toBe(false);
		expect(isCommissionStatus(undefined)).toBe(false);
	});
});

describe('commission list query', () => {
	it('normalizes and caps parameters', () => {
		expect(normalizeCommissionListQuery({})).toEqual({ search: '', status: 'all', page: 1, pageSize: 10 });
		expect(normalizeCommissionListQuery({ q: 'aurora', status: 'active', page: '3', pageSize: '500' }))
			.toEqual({ search: 'aurora', status: 'active', page: 3, pageSize: 50 });
		expect(normalizeCommissionListQuery({ status: 'bogus', page: '-2' }))
			.toEqual({ search: '', status: 'all', page: 1, pageSize: 10 });
	});
});
