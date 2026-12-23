export class DomainError extends Error {
	readonly code: string;
	readonly httpStatus: number;
	constructor(code: string, message: string, httpStatus = 400) {
		super(message);
		this.name = 'DomainError';
		this.code = code;
		this.httpStatus = httpStatus;
	}
}

export const forbidden = () => new DomainError('FORBIDDEN', 'access denied', 403);
export const notFound = () => new DomainError('NOT_FOUND', 'resource not found', 404);
export const capacityFull = () => new DomainError('CAPACITY_FULL', 'no capacity available', 409);
export const idempotencyMismatch = () => new DomainError('IDEMPOTENCY_MISMATCH', 'same key with a different payload', 409);
export const capacityBelowReserved = () => new DomainError('CAPACITY_BELOW_RESERVED', 'capacity cannot be lower than reserved', 409);
export const invalidCapacity = () => new DomainError('INVALID_CAPACITY', 'capacity must be a non-negative integer', 400);
export const versionConflict = () => new DomainError('VERSION_CONFLICT', 'record changed by someone else; reload and retry', 409);
export const validationFailed = (message: string) => new DomainError('VALIDATION', message, 400);
export const invalidTransition = () => new DomainError('INVALID_TRANSITION', 'status transition is not allowed', 409);
export const duplicateCode = () => new DomainError('DUPLICATE_CODE', 'a commission with this code already exists in the workspace', 409);
export const openTasks = () => new DomainError('OPEN_TASKS', 'project has open tasks', 409);
export const projectCompleted = () => new DomainError('PROJECT_COMPLETED', 'reopen the project before changing its tasks', 409);

// Connection-level failures (server down, terminated backend, pool exhaustion).
const UNAVAILABLE_CODES = new Set([
	'ECONNREFUSED', 'ECONNRESET', 'ETIMEDOUT', 'ENOTFOUND', 'EHOSTUNREACH', 'EPIPE',
	'57P01', '57P02', '57P03', '53300', '08000', '08001', '08003', '08004', '08006', '08007'
]);

/** True when the error means "the database cannot serve this request", not "the request is wrong". */
export function isDatabaseUnavailable(error: unknown): boolean {
	if (!error || typeof error !== 'object') return false;
	const code = (error as { code?: unknown }).code;
	if (typeof code === 'string' && UNAVAILABLE_CODES.has(code)) return true;
	const message = (error as { message?: unknown }).message;
	return typeof message === 'string' && /connection terminated|connection refused|server closed the connection/i.test(message);
}
