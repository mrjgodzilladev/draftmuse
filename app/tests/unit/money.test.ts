import { describe, expect, test } from 'vitest';
import { formatMoney, groupByCurrency, scaleOf } from '#lib/money.ts';

describe('money', () => {
	test('exact minor units for 0/2/3 decimal currencies', () => {
		expect(formatMoney(1000n, 'BRL')).toBe('10,00 BRL');
		expect(formatMoney(1200n, 'JPY')).toBe('1.200 JPY');
		expect(formatMoney(1234n, 'KWD')).toBe('1,234 KWD');
		expect(scaleOf('JPY')).toBe(0);
	});

	test('EN locale uses its own separators without changing the value', () => {
		expect(formatMoney(123456n, 'USD', 'en-US')).toBe('1,234.56 USD');
	});

	test('mixed currencies are grouped, never summed into one total', () => {
		const grouped = groupByCurrency([{ minor: 1000n, currency: 'BRL' }, { minor: 500n, currency: 'USD' }, { minor: 250n, currency: 'BRL' }]);
		expect(grouped.get('BRL')).toBe(1250n);
		expect(grouped.get('USD')).toBe(500n);
		expect(grouped.size).toBe(2);
	});

	test('unknown currency is rejected', () => {
		expect(() => scaleOf('XXX')).toThrow();
	});
});
