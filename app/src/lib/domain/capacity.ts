export type PoolLike = { capacity: number; reserved: number };

/** The only place the capacity comparison lives. */
export function hasCapacity(pool: PoolLike): boolean {
	return pool.reserved < pool.capacity;
}

/** Returns a new pool or null; null means the UI must refuse, never fake success. */
export function reserveSlot<T extends PoolLike>(pool: T): T | null {
	if (!hasCapacity(pool)) return null;
	return { ...pool, reserved: pool.reserved + 1 };
}
