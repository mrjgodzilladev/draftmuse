/**
 * Display-only exact money formatting: bigint minor units + ISO-4217.
 * Never converts currencies and never sums different currencies.
 */
export const MINOR_UNITS: Readonly<Record<string, number>> = Object.freeze({
	BRL: 2, USD: 2, EUR: 2, GBP: 2, JPY: 0, KWD: 3, CLP: 0
});

export function scaleOf(currency: string): number {
	const scale = MINOR_UNITS[currency];
	if (scale === undefined) throw new RangeError(`unknown currency ${currency}`);
	return scale;
}

export function formatMoney(minor: bigint, currency: string, locale = 'pt-BR'): string {
	const scale = scaleOf(currency);
	const negative = minor < 0n;
	const abs = negative ? -minor : minor;
	const base = 10n ** BigInt(scale);
	const whole = abs / base;
	const fraction = (abs % base).toString().padStart(scale, '0');
	const group = new Intl.NumberFormat(locale, { useGrouping: true }).format(whole);
	const decimal = scale > 0
		? new Intl.NumberFormat(locale).formatToParts(1.1).find((p) => p.type === 'decimal')?.value ?? '.'
		: '';
	return `${negative ? '-' : ''}${group}${scale > 0 ? decimal + fraction : ''} ${currency}`;
}

export function assertSameCurrency(a: string, b: string): void {
	if (a !== b) throw new TypeError(`cannot combine ${a} and ${b}`);
}

/** Groups amounts by currency for display; it never produces a cross-currency total. */
export function groupByCurrency(items: { minor: bigint; currency: string }[]): Map<string, bigint> {
	const out = new Map<string, bigint>();
	for (const item of items) out.set(item.currency, (out.get(item.currency) ?? 0n) + item.minor);
	return out;
}
