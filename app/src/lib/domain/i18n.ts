export const SUPPORTED_LOCALES = ['pt-BR', 'en'] as const;
export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number];

function isSupported(value: string | undefined): value is SupportedLocale {
	return value !== undefined && (SUPPORTED_LOCALES as readonly string[]).includes(value);
}

/** Cookie wins, then the first acceptable language, then PT-BR (base locale). */
export function pickLocale(cookie: string | undefined, acceptLanguage: string | undefined): SupportedLocale {
	if (isSupported(cookie)) return cookie;
	const first = acceptLanguage?.split(',')[0]?.split(';')[0]?.trim();
	if (isSupported(first)) return first;
	if (first?.startsWith('pt')) return 'pt-BR';
	if (first?.startsWith('en')) return 'en';
	return 'pt-BR';
}

export function formatDate(iso: string, locale: SupportedLocale): string {
	const date = new Date(`${iso.slice(0, 10)}T12:00:00Z`);
	if (Number.isNaN(date.getTime())) return iso;
	return new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' }).format(date);
}

/** One/other is sufficient for PT-BR and EN; other locales need their own categories. */
export function pluralRevisions(count: number, locale: SupportedLocale): string {
	const form = new Intl.PluralRules(locale).select(count);
	if (form === 'one') return `${count} revisão`;
	return `${count} revisões`;
}
