// CD-GOV-004D · catalog consistency: EN = PT-BR = generated Paraglide declarations.
import { readFileSync } from 'node:fs';

const en = JSON.parse(readFileSync('messages/en.json', 'utf8'));
const pt = JSON.parse(readFileSync('messages/pt-BR.json', 'utf8'));
const dts = readFileSync('src/lib/paraglide/messages.virtual.d.ts', 'utf8');
const generated = [...dts.matchAll(/^export const ([A-Za-z0-9_]+):/gm)].map((m) => m[1]).sort();
const ek = Object.keys(en).sort();
const pk = Object.keys(pt).sort();
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const empty = ek.filter((k) => !String(en[k] ?? '').trim() || !String(pt[k] ?? '').trim());
const report = {
	en: ek.length,
	ptBR: pk.length,
	generated: generated.length,
	enEqualsPtBR: same(ek, pk),
	enEqualsGenerated: same(ek, generated),
	missingInPtBR: ek.filter((k) => !pk.includes(k)),
	missingInGenerated: ek.filter((k) => !generated.includes(k)),
	emptyValues: empty
};
console.log(JSON.stringify(report, null, 2));
if (!report.enEqualsPtBR || !report.enEqualsGenerated || empty.length) {
	console.error('catalog check FAILED');
	process.exit(1);
}
console.log('catalog check PASSED');
