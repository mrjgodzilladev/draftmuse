/** Locale-aware formatting shared by the product surfaces. */
export function formatDate(value: string | Date | undefined | null, locale = 'pt-BR', withYear = true): string {
	if (!value) return '—';
	const date = value instanceof Date ? value : new Date(value);
	if (Number.isNaN(date.getTime())) return String(value);
	return new Intl.DateTimeFormat(locale === 'en' ? 'en-US' : 'pt-BR', {
		day: '2-digit',
		month: 'short',
		...(withYear ? { year: 'numeric' } : {})
	}).format(date);
}

export function formatNumber(value: number, locale = 'pt-BR'): string {
	return new Intl.NumberFormat(locale === 'en' ? 'en-US' : 'pt-BR').format(value);
}

export function initials(name: string): string {
	return name
		.split(/\s+/)
		.filter(Boolean)
		.slice(0, 2)
		.map((p) => p[0]?.toUpperCase() ?? '')
		.join('');
}
