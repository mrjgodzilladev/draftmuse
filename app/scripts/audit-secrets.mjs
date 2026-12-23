// CD-GOV-004D · secret scan over tracked files (git ls-files), with documented synthetic allowlist.
import { execSync } from 'node:child_process';
import { readFileSync, statSync } from 'node:fs';

const root = process.argv[2] ?? process.cwd();
const files = execSync('git ls-files --cached --others --exclude-standard', { cwd: root, encoding: 'utf8' }).split('\n').filter(Boolean);
const patterns = [
	['private-key', /-----BEGIN (RSA |OPENSSH |EC |PGP )?PRIVATE KEY-----/],
	['aws-access-key', /\bAKIA[0-9A-Z]{16}\b/],
	['github-token', /\bgh[pousr]_[A-Za-z0-9]{36,}\b/],
	['slack-token', /\bxox[abprs]-[A-Za-z0-9-]{10,}\b/],
	['openai-key', /\bsk-[A-Za-z0-9]{20,}\b/],
	['stripe-live', /\bsk_live_[A-Za-z0-9]{16,}\b/],
	['generic-assignment', /\b(password|passwd|secret|api[_-]?key|access[_-]?token)\s*[:=]\s*['"`]([^'"`\n]{8,})['"`]/i]
];
// Values that are deliberately synthetic in this repository's labs/tests.
const allow = [/^correct-horse-battery/, /^ci-synthetic/, /^draftmuse-/, /^cdlab-/, /^attacker-fixed-token$/, /^tampered-token-value$/, /^dummy-password/, /^\[REDACTED/, /^process\.env/, /^source\./, /^req\./, /^\$\{/];
const hits = [];
for (const file of files) {
	let text;
	try {
		if (statSync(`${root}/${file}`).size > 2_000_000) continue;
		text = readFileSync(`${root}/${file}`, 'utf8');
	} catch { continue; }
	if (text.includes('\0')) continue;
	for (const line of text.split('\n')) {
		for (const [name, re] of patterns) {
			const m = re.exec(line);
			if (!m) continue;
			const value = m[2] ?? m[0];
			if (allow.some((a) => a.test(value))) continue;
			hits.push({ file, pattern: name, excerpt: line.trim().slice(0, 120).replace(value, '[VALUE]') });
		}
	}
}
console.log(JSON.stringify({ scanned: files.length, hits }, null, 2));
if (hits.length) process.exit(1);
console.log('secret scan PASSED');
