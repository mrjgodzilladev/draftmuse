#!/usr/bin/env node
/**
 * CD-GOV-006B · Paraglide drift guard.
 * Regenerated output differs between machines only by the absolute project path
 * and the content hash embedded in the virtual module id. Those are normalized;
 * every other difference is real drift and fails.
 */
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export function normalize(content) {
	return content
		.replace(/[^ `"]*\/\.genesis/g, '/PROJECT/.genesis')
		.replace(/virtual:paraglide\/[0-9a-f]+\//g, 'virtual:paraglide/HASH/');
}

/** True when the regenerated file differs from the committed one in anything but machine ids. */
export function drift(committed, generated) {
	return normalize(committed) !== normalize(generated);
}

export function checkAll(files) {
	const failures = [];
	for (const file of files) {
		const committed = execSync(`git show "HEAD:./${file}"`, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
		const generated = readFileSync(file, 'utf8');
		if (drift(committed, generated)) failures.push(file);
	}
	return failures;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
	const files = execSync('git ls-files src/lib/paraglide', { encoding: 'utf8' }).split('\n').filter(Boolean);
	const failures = checkAll(files);
	for (const file of failures) console.error(`::error file=${file}::generated Paraglide output drifted from the committed content`);
	console.log(failures.length ? `${failures.length} file(s) drifted` : `no drift in ${files.length} file(s)`);
	process.exit(failures.length ? 1 : 0);
}
