// CD-GOV-006 · Frente I · integrated scenarios over HTTP against the protected flow.
// Each scenario records invariant, preconditions, procedure, expected/observed, DB state and HTTP response.
import { mkdirSync, writeFileSync } from 'node:fs';
import pg from 'pg';

const OUT = process.env.SCENARIO_OUT ?? '/tmp/draftmuse';
const BASE = process.env.FLOW_BASE ?? 'http://127.0.0.1:5210/lab/flow';
const ORIGIN = new URL(BASE).origin;
mkdirSync(OUT, { recursive: true });
const pool = new pg.Pool({ host: '127.0.0.1', port: Number(process.env.DM_PGPORT ?? 55450), user: 'dm_admin', password: process.env.PGPASSWORD, database: process.env.DM_DATABASE ?? 'draftmuse_006_flow' });
const results: Record<string, unknown>[] = [];
const rec = (id: string, title: string, pass: boolean, observed: unknown) => {
	results.push({ id, title, pass, observed });
	console.log(`${pass ? 'PASS' : 'FAIL'} ${id} ${title} :: ${JSON.stringify(observed).slice(0, 320)}`);
};
async function reset() {
	await pool.query('TRUNCATE app.slot_reservations, app.audit_events RESTART IDENTITY');
	await pool.query('UPDATE app.capacity_pools SET capacity = CASE id WHEN 1 THEN 4 WHEN 2 THEN 2 END, reserved = 0, version = 0');
}
async function dbState(poolId = 1) {
	const r = (await pool.query('SELECT capacity, reserved FROM app.capacity_pools WHERE id=$1', [poolId])).rows[0];
	const rows = (await pool.query('SELECT id, status, request_id FROM app.slot_reservations WHERE capacity_pool_id=$1 ORDER BY id', [poolId])).rows;
	return { capacity: r.capacity, reserved: r.reserved, rows, ok: r.reserved === rows.filter((x) => x.status !== 'cancelled').length && r.reserved <= r.capacity };
}
async function signIn(email: string): Promise<string> {
	const r = await fetch(`${BASE}?/signIn`, { method: 'POST', redirect: 'manual', headers: { origin: ORIGIN, 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ email }) });
	const c = (r.headers.getSetCookie().find((x) => x.startsWith('dm_lab_session=')) ?? '').split(';')[0];
	if (!c) throw new Error(`sign-in failed ${r.status}`);
	return c;
}
async function reserve(cookie: string, fields: Record<string, string | number>) {
	const r = await fetch(`${ORIGIN}/lab/flow/api/reservations`, { method: 'POST', headers: { origin: ORIGIN, cookie, 'content-type': 'application/json' }, body: JSON.stringify(fields) });
	const body = await r.json().catch(() => null);
	return { http: r.status, outcome: body?.data?.outcome ?? null, code: body?.code ?? null, id: body?.data?.reservation?.id ?? null, capacity: body?.data?.capacity ?? null, message: body?.message ?? null };
}
async function reserveForm(cookie: string, fields: Record<string, string | number>) {
	const r = await fetch(`${BASE}?/reserve`, { method: 'POST', headers: { origin: ORIGIN, cookie, 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(Object.entries(fields).map(([k, v]) => [k, String(v)])) });
	await r.arrayBuffer();
	return { http: r.status };
}
const form = (poolId: number, commissionId: number, requestId: string, brief = 'sintético') => ({ workspaceId: poolId === 1 ? 1 : 2, capacityPoolId: poolId, commissionId, requestId, brief });

await reset();
const owner = await signIn('owner@draftmuse.test');
const viewer = await signIn('viewer@draftmuse.test');
const outsider = await signIn('outsider@draftmuse.test');

// S1 first reservation
const s1 = await reserve(owner, form(1, 1, 'sc-1'));
const d1 = await dbState(1);
rec('SC-01', 'First reservation', s1.outcome === 'created' && d1.reserved === 1 && d1.ok, { http: s1.http, outcome: s1.outcome, db: d1 });

// S2 two authorized workspaces
const s2 = await reserve(owner, form(2, 2, 'sc-2'));
const d2 = await dbState(2);
rec('SC-02', 'Professional operating two authorized workspaces', s2.outcome === 'created' && d2.reserved === 1 && d1.reserved === 1, { ws1: await dbState(1), ws2: d2, http: s2.http });

// S3 no access
const s3a = await reserve(viewer, form(1, 1, 'sc-3a'));
const s3b = await reserve(outsider, form(1, 1, 'sc-3b'));
const d3 = await dbState(1);
rec('SC-03', 'User without permission is denied', s3a.code === 'FORBIDDEN' && s3b.code === 'FORBIDDEN' && d3.reserved === 1, { viewer: s3a.code, outsider: s3b.code, db: d3 });

// S4 access revocation (capability removed from a real session)
await pool.query("UPDATE app.workspace_members SET role='assistant' WHERE workspace_id=1 AND user_id=(SELECT id FROM app.users WHERE email='viewer@draftmuse.test')");
const s4before = await reserve(viewer, form(1, 1, 'sc-4-before'));
await pool.query("UPDATE app.workspace_members SET role='viewer' WHERE workspace_id=1 AND user_id=(SELECT id FROM app.users WHERE email='viewer@draftmuse.test')");
const s4after = await reserve(viewer, form(1, 1, 'sc-4-after'));
const d4 = await dbState(1);
rec('SC-04', 'Revoked capability cannot reserve', s4before.outcome === 'created' && s4after.code === 'FORBIDDEN' && d4.ok, { before: s4before.outcome, after: s4after.code, db: d4 });

// S5 capacity exhausted
await reset();
await pool.query('UPDATE app.capacity_pools SET capacity=1 WHERE id=1');
const s5a = await reserve(owner, form(1, 1, 'sc-5a'));
const s5b = await reserve(owner, form(1, 1, 'sc-5b'));
const d5 = await dbState(1);
rec('SC-05', 'Capacity exhausted refuses', s5a.outcome === 'created' && s5b.code === 'CAPACITY_FULL' && d5.reserved === 1 && d5.ok, { first: s5a.outcome, second: s5b.code, http: s5b.http, db: d5 });

// S6 two requests for the same resource
await reset();
const par = await Promise.all(Array.from({ length: 10 }, () => reserve(owner, form(1, 1, 'sc-6'))));
const d6 = await dbState(1);
rec('SC-06', 'Concurrent same key: one created, nine duplicate', par.filter((p) => p.outcome === 'created').length === 1 && par.filter((p) => p.outcome === 'duplicate').length === 9 && d6.rows.length === 1 && d6.ok, { created: par.filter((p) => p.outcome === 'created').length, duplicate: par.filter((p) => p.outcome === 'duplicate').length, db: d6 });

// S7 repetition
const s7 = await reserve(owner, form(1, 1, 'sc-6'));
rec('SC-07', 'Repeating a reservation is idempotent', s7.outcome === 'duplicate' && String(s7.id) === String(d6.rows[0].id), { outcome: s7.outcome, id: s7.id, original: d6.rows[0].id });

// S8 idempotency conflict
const s8 = await reserve(owner, form(1, 1, 'sc-6', 'outro briefing'));
const d8 = await dbState(1);
rec('SC-08', 'Same key, different payload is rejected', s8.code === 'IDEMPOTENCY_MISMATCH' && d8.rows.length === 1 && d8.ok, { code: s8.code, http: s8.http, db: d8 });

// S9 failure before commit
const before9 = await dbState(1);
const s9 = await reserve(owner, { ...form(1, 1, 'sc-9'), commissionId: 2 });
const after9 = await dbState(1);
rec('SC-09', 'Rejected operation writes nothing (failure before commit)', s9.code === 'NOT_FOUND' && JSON.stringify(before9) === JSON.stringify(after9), { code: s9.code, unchanged: JSON.stringify(before9) === JSON.stringify(after9) });

// S10 interruption after commit (lost response, then retry)
const lostReq = fetch(`${BASE}?/reserve`, { method: 'POST', headers: { origin: ORIGIN, cookie: owner, 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(Object.entries(form(1, 1, 'sc-10')).map(([k, v]) => [k, String(v)])) });
await lostReq; // response intentionally discarded
const s10retry = await reserve(owner, form(1, 1, 'sc-10'));
const d10 = await dbState(1);
rec('SC-10', 'Lost response after commit: retry recovers the row', s10retry.outcome === 'duplicate' && d10.rows.filter((r) => r.request_id === 'sc-10').length === 1 && d10.ok, { retry: s10retry.outcome, db: d10 });

// S13 interrupted navigation (client aborts mid-flight), then resend
const controller = new AbortController();
const nav = fetch(`${BASE}?/reserve`, { method: 'POST', signal: controller.signal, headers: { origin: ORIGIN, cookie: owner, 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(Object.entries(form(1, 1, 'sc-13')).map(([k, v]) => [k, String(v)])) }).catch(() => 'aborted');
setTimeout(() => controller.abort(), 40);
const navResult = await nav;
const d13 = await dbState(1);
const s13retry = await reserve(owner, form(1, 1, 'sc-13'));
const d13b = await dbState(1);
rec('SC-13', 'Interrupted navigation never double-books on resend', d13b.rows.filter((r) => r.request_id === 'sc-13').length <= 1 && d13b.ok && ['created', 'duplicate'].includes(s13retry.outcome), { navResult, dbAfterAbort: d13.rows.length, retry: s13retry.outcome, dbAfterRetry: d13b.rows.length, integrity: d13b.ok });

// S14 resend after a browser failure = same retry semantics
const s14 = await reserve(owner, form(1, 1, 'sc-13'));
rec('SC-14', 'Resend after failure stays idempotent', s14.outcome === 'duplicate' && (await dbState(1)).ok, { outcome: s14.outcome });

// S15 the UI's own form action path (same service, no JSON API)
await reset();
await pool.query('UPDATE app.capacity_pools SET capacity=1 WHERE id=1');
const s15created = await reserveForm(owner, form(1, 1, 'sc-15'));
const s15conflict = await reserveForm(owner, form(1, 1, 'sc-15b'));
const s15forbidden = await reserveForm(viewer, form(1, 1, 'sc-15c'));
const d15 = await dbState(1);
rec('SC-15', 'Form action path: success 200, conflict 409 when full, forbidden 403', s15created.http === 200 && s15conflict.http === 409 && s15forbidden.http === 403 && d15.ok, { created: s15created.http, conflict: s15conflict.http, forbidden: s15forbidden.http, db: d15 });

const payload = { operation: 'CD-GOV-006 · integrated scenarios', generatedAt: new Date().toISOString(), base: BASE, total: results.length, pass: results.filter((r) => r.pass === true).length, fail: results.filter((r) => r.pass === false).length, results };
writeFileSync(`${OUT}/flow-scenarios.json`, JSON.stringify(payload, null, 2));
console.log(`\n${payload.pass}/${payload.total} scenarios passed`);
await pool.end();
