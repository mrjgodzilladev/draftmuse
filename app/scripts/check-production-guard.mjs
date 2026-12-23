#!/usr/bin/env node
/**
 * CD-GOV-006C · production-guard smoke test.
 * Starts the built server in production mode with the experimental flag forced ON
 * and asserts the /lab routes still return 404 while the product home returns 200.
 * This is the automated form of a manually proven security property.
 */
import { spawn } from 'node:child_process';

const PORT = Number(process.env.GUARD_PORT ?? 4199);
const BASE = `http://127.0.0.1:${PORT}`;
const env = {
	...process.env,
	DM_ENV: 'production',
	DM_ALLOW_PRODUCTION_DB: '1',
	DM_EXPERIMENTAL_IDENTITY: '1',
	DM_PGHOST: process.env.DM_PGHOST ?? '127.0.0.1',
	DM_PGPORT: process.env.DM_PGPORT ?? '5432',
	DM_PGUSER: process.env.DM_PGUSER ?? 'dm_admin',
	DM_PGPASSWORD: process.env.DM_PGPASSWORD ?? 'synthetic-only',
	DM_DATABASE: process.env.DM_DATABASE ?? 'draftmuse_guard',
	PORT: String(PORT),
	HOST: '127.0.0.1',
	ORIGIN: BASE
};

const server = spawn(process.execPath, ['build'], { env, stdio: ['ignore', 'ignore', 'pipe'] });
let stderr = '';
server.stderr.on('data', (c) => { stderr += c; });

async function waitForServer(timeoutMs = 30_000) {
	const started = Date.now();
	while (Date.now() - started < timeoutMs) {
		try {
			const res = await fetch(`${BASE}/healthz`);
			if (res.ok) return;
		} catch { /* not listening yet */ }
		await new Promise((r) => setTimeout(r, 250));
	}
	throw new Error(`server did not start in time: ${stderr.slice(0, 500)}`);
}

const checks = [];
function expectStatus(path, expected, actual) {
	checks.push({ path, expected, actual, pass: expected === actual });
}

try {
	await waitForServer();
	for (const path of ['/', '/lab/flow', '/lab/flow/clients', '/lab/flow/api/capacity']) {
		const res = await fetch(`${BASE}${path}`, { redirect: 'manual' });
		expectStatus(path, path === '/' ? 200 : 404, res.status);
	}
} finally {
	server.kill('SIGTERM');
}
for (const c of checks) console.log(`${c.pass ? 'PASS' : 'FAIL'} ${c.path} expected ${c.expected} got ${c.actual}`);
const failed = checks.filter((c) => !c.pass);
console.log(failed.length ? `${failed.length} guard check(s) failed` : `all ${checks.length} guard checks passed`);
process.exit(failed.length ? 1 : 0);
