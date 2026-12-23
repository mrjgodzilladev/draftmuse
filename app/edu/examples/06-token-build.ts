/**
 * Example 6 - from tokens.json to CSS + typed TS.
 * Run: node edu/examples/06-token-build.ts
 * Then inspect src/lib/tokens/generated/tokens.css.
 */
import { tokens, cssVar } from '#lib/tokens/generated/tokens.ts';
import { d1Contrast } from '#lib/color.ts';

const groups: Record<string, number> = {};
for (const key of Object.keys(tokens)) {
	const group = key.split('-').slice(0, 2).join('-');
	groups[group] = (groups[group] ?? 0) + 1;
}
console.log({ totalTokens: Object.keys(tokens).length, groups });
console.log('accent css:', cssVar('semantic-accent'));
console.log('lowest contrast pair:', d1Contrast.reduce((a, b) => (a.ratio < b.ratio ? a : b)));
