/**
 * Example 8 - locale decision, dates and plurals without concatenating sentences.
 * Run: node edu/examples/08-i18n.ts
 */
import { pickLocale, formatDate, pluralRevisions } from '#lib/domain/i18n.ts';

const cases = [
	{ cookie: 'en', accept: 'pt-BR' },
	{ cookie: undefined, accept: 'en-US,en;q=0.9' },
	{ cookie: undefined, accept: undefined }
];
for (const c of cases) {
	const locale = pickLocale(c.cookie, c.accept);
	console.log({ ...c, locale, date: formatDate('2026-12-21', locale), one: pluralRevisions(1, locale), many: pluralRevisions(4, locale) });
}
if (pickLocale('en', 'pt-BR') !== 'en') throw new Error('cookie must win');
