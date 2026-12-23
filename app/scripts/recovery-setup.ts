import { getDatabase } from '../src/lib/server/db/client';
import { reserve } from '../src/lib/server/repositories/capacity';

const { db, pool } = getDatabase();
const r = await reserve(db, { workspaceId: 1, capacityPoolId: 1, commissionId: 1, actor: { userId: 'user-alice' }, requestId: 'persist-1', payload: { persisted: true } });
console.log('committed reservation:', r.outcome);
await pool.end();
