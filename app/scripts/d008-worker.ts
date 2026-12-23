// One simulated instance: its own process and pg pool, reserving `count` slots.
import { getDatabase } from '../src/lib/server/db/client';
import { reserve } from '../src/lib/server/repositories/capacity';
const { db, pool } = getDatabase();

const prefix = process.argv[2];
const count = Number(process.argv[3] ?? 25);
const latencies = [];
const counts = {};
for (let i = 0; i < count; i++) {
	const t0 = process.hrtime.bigint();
	try {
		const r = await reserve(db, { workspaceId: 1, capacityPoolId: 1, commissionId: 1, actor: { userId: 'user-alice' }, requestId: `${prefix}-${i}`, payload: { i } });
		counts[r.outcome] = (counts[r.outcome] ?? 0) + 1;
	} catch (e) {
		const k = `error:${e.code ?? 'unknown'}`;
		counts[k] = (counts[k] ?? 0) + 1;
	}
	latencies.push(Number(process.hrtime.bigint() - t0) / 1e6);
}
latencies.sort((a, b) => a - b);
console.log(JSON.stringify({
	prefix, count, counts,
	p50: Number(latencies[Math.floor(latencies.length / 2)].toFixed(2)),
	p95: Number(latencies[Math.floor(latencies.length * 0.95)].toFixed(2)),
	max: Number(latencies.at(-1).toFixed(2))
}));
await pool.end();
