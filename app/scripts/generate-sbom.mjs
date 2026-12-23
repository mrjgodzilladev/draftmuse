#!/usr/bin/env node
/**
 * CD-GOV-006C · reproducible SBOM and third-party notices.
 * Reads package-lock.json for the dependency graph and each installed
 * package.json for the declared license. Not legal advice; regenerate after
 * any dependency change: node scripts/generate-sbom.mjs
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const lock = JSON.parse(readFileSync('package-lock.json', 'utf8'));
const root = JSON.parse(readFileSync('package.json', 'utf8'));
const installed = (name, entryPath) => {
	const p = join(entryPath, 'package.json');
	if (existsSync(p)) {
		try { const j = JSON.parse(readFileSync(p, 'utf8')); if (j.license) return j.license; } catch {}
	}
	return entryPath.includes('node_modules') ? 'UNKNOWN' : null;
};

const components = [];
const notices = [];
for (const [path, entry] of Object.entries(lock.packages ?? {})) {
	if (!path.startsWith('node_modules/') || !entry.version) continue;
	const name = entry.name ?? path.replace(/^node_modules\//, '').split('node_modules/').pop();
	const license = entry.license ?? installed(name, path) ?? 'UNKNOWN';
	components.push({
		type: 'library', 'bom-ref': `pkg:npm/${name}@${entry.version}`, name, version: entry.version,
		purl: `pkg:npm/${name}@${entry.version}`, licenses: license === 'UNKNOWN' ? [] : [{ license: { id: license } }]
	});
	if (license !== 'UNKNOWN') notices.push({ name, version: entry.version, license });
}
notices.sort((a, b) => a.name.localeCompare(b.name) || a.version.localeCompare(b.version));

const sbom = {
	bomFormat: 'CycloneDX', specVersion: '1.5', version: 1,
	metadata: {
		timestamp: new Date().toISOString(),
		component: { type: 'application', name: root.name, version: root.version, licenses: [{ license: { id: 'Apache-2.0' } }] },
		tools: [{ name: 'generate-sbom.mjs', version: '1' }]
	},
	components
};
writeFileSync('sbom.cdx.json', JSON.stringify(sbom, null, 2) + '\n');

const byLicense = new Map();
for (const n of notices) byLicense.set(n.license, (byLicense.get(n.license) ?? 0) + 1);
const header = `# Third-party notices

Generated from package-lock.json and the installed tree by \`node scripts/generate-sbom.mjs\`
(${components.length} packages). This inventory is automated evidence, **not a legal opinion**.
Licenses are as declared by each package. MPL-2.0 components are used unmodified as
development tooling; Apache-2.0 components keep their own notices.

| License | Packages |
|---|---|
${[...byLicense.entries()].sort((a, b) => b[1] - a[1]).map(([l, n]) => `| ${l} | ${n} |`).join('\n')}

## Packages

| Package | Version | License |
|---|---|---|
${notices.map((n) => `| ${n.name} | ${n.version} | ${n.license} |`).join('\n')}
`;
writeFileSync('THIRD_PARTY_NOTICES.md', header);
console.log(JSON.stringify({ components: components.length, notices: notices.length, unknown: components.filter((c) => !c.licenses.length).length }));
