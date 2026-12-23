// CD-GOV-005 · probe: cross-workspace idempotency leak in the promoted capacity repository.
import { sql } from 'drizzle-orm';
import { getDatabase } from '../src/lib/server/db/client';
import { users, workspaces, workspaceMembers, services, capacityPools, commissions } from '../src/lib/server/db/schema';
import { reserve } from '../src/lib/server/repositories/capacity';

const { db, pool } = getDatabase();
await db.insert(users).values({ id: 'iso-dave', email: 'iso-dave@example.test', displayName: 'Iso Dave' }).onConflictDoNothing();
await db.insert(workspaces).values({ id: 40, name: 'Isolation Lab' }).onConflictDoNothing();
await db.insert(workspaceMembers).values({ workspaceId: 40, userId: 'iso-dave', role: 'owner' }).onConflictDoNothing();
await db.insert(services).values({ id: 40, workspaceId: 40, title: 'Iso service', priceMinor: 500, currency: 'BRL' }).onConflictDoNothing();
await db.insert(capacityPools).values({ id: 40, workspaceId: 40, serviceId: 40, period: '2026-12', capacity: 5 }).onConflictDoNothing();
await db.insert(commissions).values({ id: 40, workspaceId: 40, capacityPoolId: 40, code: 'CO-ISO-001', title: 'Iso commission' }).onConflictDoNothing();
await db.execute(sql`TRUNCATE app.slot_reservations, app.audit_events RESTART IDENTITY`);
await db.update(capacityPools).set({ reserved: 0, capacity: 5 }).where(sql`id in (1,40)`);
const base = { workspaceId: 1, capacityPoolId: 1, commissionId: 1, requestId: 'shared-key-iso', payload: { a: 1 } };
const first = await reserve(db, { ...base, actor: { userId: 'user-alice' } });
const second = await reserve(db, { ...base, workspaceId: 40, capacityPoolId: 40, commissionId: 40, actor: { userId: 'iso-dave' } });
console.log(JSON.stringify({ first: first.outcome, second: second.outcome, returnedReservationId: second.reservation.id, returnedPool: second.reservation.capacityPoolId, callerPool: 40, leakedAcrossWorkspace: second.reservation.capacityPoolId !== 40 }, null, 2));
await pool.end();
