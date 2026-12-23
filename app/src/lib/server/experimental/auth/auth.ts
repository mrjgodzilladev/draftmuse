/**
 * VENDORED COPY · source: the CD-GOV authentication candidate (laboratory copy, not promoted)
 * SHA-256 at copy time: 2a86da25cd078157c3640d902ded21abae62ebeb70094e9ddcb88848ff73c8a4
 * The laboratory copy remains the audited reference; this copy makes the app
 * self-contained for clean clones/CI. Only the implicit-any annotation below
 * differs from the source. Not promoted authentication (BA-13 blocked).
 *
 * CD-GOV-005 · path C (candidate, experimental) · server-side session layer built
 * only from established primitives (node:crypto CSPRNG, SHA-256, scrypt,
 * timingSafeEqual) and PostgreSQL. No custom cryptography.
 *
 * CD-GOV-005 corrections over CD-GOV-004D:
 *  A-1 scrypt parameters raised to the OWASP reference configuration (N=2^17, r=8, p=1)
 *      with explicit maxmem; verification keeps reading N/r/p from the stored hash.
 *  A-2 detection of rotated-token reuse: replay of a revoked ancestor revokes the family.
 *  A-5 generic DB-backed rate limiting (advisory-lock serialized) on login/register/reset/verify/password.
 *  D-1 password change rotation is atomic with the password update (same transaction).
 *  D-2 rotation inherits the family's absolute expiry instead of extending it.
 *  D-3 a completed reset invalidates every other outstanding reset token of the user.
 * A-7 (TLS) is NOT fixed here: transport remains a deployment requirement.
 */
import { createHash, randomBytes, scrypt as scryptCb, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import pg from 'pg';

type ScryptOptions = { N: number; r: number; p: number; maxmem: number };
const scrypt = promisify(scryptCb) as (password: string, salt: Buffer, keylen: number, options: ScryptOptions) => Promise<Buffer>;

export const SESSION_ABSOLUTE_SECONDS = Number(process.env.AUTHC_ABSOLUTE ?? 7 * 24 * 3600);
export const SESSION_IDLE_SECONDS = Number(process.env.AUTHC_IDLE ?? 30 * 60);
// OWASP Password Storage Cheat Sheet reference configuration for scrypt.
export const SCRYPT = { N: 131072, r: 8, p: 1, keylen: 64 };
const maxmemFor = (N: number, r: number) => Math.ceil(128 * N * r * 1.25);

export type User = { id: string; email: string; role: 'owner' | 'manager' | 'assistant' | 'viewer'; emailVerified: boolean };

export function newToken(): string {
	return randomBytes(32).toString('base64url');
}
export function hashToken(token: string): string {
	return createHash('sha256').update(token).digest('hex');
}

export async function hashPassword(password: string): Promise<string> {
	const salt = randomBytes(16);
	const key = await scrypt(password, salt, SCRYPT.keylen, { N: SCRYPT.N, r: SCRYPT.r, p: SCRYPT.p, maxmem: maxmemFor(SCRYPT.N, SCRYPT.r) });
	return `scrypt$${SCRYPT.N}$${SCRYPT.r}$${SCRYPT.p}$${salt.toString('base64')}$${key.toString('base64')}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
	const [algo, N, r, p, saltB64, keyB64] = stored.split('$');
	if (algo !== 'scrypt') return false;
	const salt = Buffer.from(saltB64, 'base64');
	const expected = Buffer.from(keyB64, 'base64');
	const actual = await scrypt(password, salt, expected.length, { N: Number(N), r: Number(r), p: Number(p), maxmem: maxmemFor(Number(N), Number(r)) });
	return actual.length === expected.length && timingSafeEqual(actual, expected);
}

// Fixed dummy hash used to equalize work for unknown accounts (enumeration).
const DUMMY_HASH = await hashPassword('dummy-password-for-timing-equalization');

export class AuthError extends Error {
	code: string;
	status: number;
	constructor(code: string, status: number, message = code) {
		super(message);
		this.code = code;
		this.status = status;
	}
}

export type Db = pg.Pool;

export class AuthService {
	readonly pool: Db;
	readonly mailbox: (to: string, purpose: 'verify' | 'reset', token: string) => Promise<void>;
	constructor(pool: Db, mailbox: (to: string, purpose: 'verify' | 'reset', token: string) => Promise<void>) {
		this.pool = pool;
		this.mailbox = mailbox;
	}

	private async audit(client: pg.PoolClient, userId: string | null, action: string, detail: unknown = null) {
		await client.query('INSERT INTO auth.audit (user_id, action, detail) VALUES ($1,$2,$3)', [userId, action, detail]);
	}

	/**
	 * A-5 · DB-backed fixed-window limiter. The advisory lock serializes
	 * count+insert for the same bucket/key across processes and instances.
	 * Returns false when the window is full (soft callers decide what to do).
	 */
	private async consume(bucket: string, key: string, limit: number, windowSeconds: number): Promise<boolean> {
		const client = await this.pool.connect();
		let allowed = false;
		try {
			await client.query('BEGIN');
			await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [`${bucket}:${key}`]);
			const r = await client.query(
				`SELECT count(*)::int AS n FROM auth.rate_events WHERE bucket=$1 AND key=$2 AND at > now() - ($3 || ' seconds')::interval`,
				[bucket, key, windowSeconds]
			);
			if (r.rows[0].n < limit) {
				await client.query('INSERT INTO auth.rate_events (bucket, key) VALUES ($1,$2)', [bucket, key]);
				allowed = true;
			}
			await client.query('COMMIT');
		} catch (e) {
			await client.query('ROLLBACK');
			throw e;
		} finally {
			client.release();
		}
		// Opportunistic cleanup; neither table may grow unbounded.
		if (Math.random() < 0.02) {
			await this.pool.query("DELETE FROM auth.rate_events WHERE at < now() - interval '1 day'");
			await this.pool.query("DELETE FROM auth.login_attempts WHERE attempted_at < now() - interval '7 days'");
		}
		return allowed;
	}

	private async rateLimit(bucket: string, key: string, limit: number, windowSeconds: number): Promise<void> {
		if (!(await this.consume(bucket, key, limit, windowSeconds))) throw new AuthError('RATE_LIMITED', 429);
	}

	async register(email: string, password: string, ip: string): Promise<{ ok: true }> {
		await this.rateLimit('register:ip', ip, 50, 3600);
		const normalized = email.trim().toLowerCase();
		if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(normalized)) throw new AuthError('INVALID_EMAIL', 400);
		if (password.length < 12) throw new AuthError('WEAK_PASSWORD', 400);
		if (password.length > 1024) throw new AuthError('INVALID_PASSWORD', 400);
		const hash = await hashPassword(password);
		const client = await this.pool.connect();
		try {
			await client.query('BEGIN');
			const inserted = await client.query(
				'INSERT INTO auth.users (email, password_hash) VALUES ($1,$2) ON CONFLICT ((lower(email))) DO NOTHING RETURNING id',
				[normalized, hash]
			);
			if (inserted.rowCount) {
				const userId = inserted.rows[0].id;
				await this.issueEmailToken(client, userId, normalized, 'verify');
				await this.audit(client, userId, 'user.registered');
			} else {
				// F-005-06: the caller learns nothing. Production should notify the account owner by e-mail.
				await this.audit(client, null, 'user.registration_duplicate');
			}
			await client.query('COMMIT');
			return { ok: true };
		} catch (e) {
			await client.query('ROLLBACK');
			throw e;
		} finally {
			client.release();
		}
	}

	private async issueEmailToken(client: pg.PoolClient, userId: string, email: string, purpose: 'verify' | 'reset') {
		const token = newToken();
		await client.query(
			`INSERT INTO auth.email_tokens (user_id, purpose, token_hash, expires_at) VALUES ($1,$2,$3, now() + interval '30 minutes')`,
			[userId, purpose, hashToken(token)]
		);
		await this.mailbox(email, purpose, token);
	}

	/**
	 * A-5 race fix: count-and-reserve the failure slot under an advisory lock
	 * BEFORE the expensive derivation, so parallel guesses cannot all pass the
	 * 5-failure check. A successful login flips the reserved row to success.
	 */
	private async reserveLoginAttempt(emailLower: string, ip: string): Promise<number> {
		const client = await this.pool.connect();
		try {
			await client.query('BEGIN');
			await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [`login:${emailLower}:${ip}`]);
			const r = await client.query(
				`SELECT count(*)::int AS n FROM auth.login_attempts WHERE email_lower=$1 AND ip=$2 AND success=false AND attempted_at > now() - interval '5 minutes'`,
				[emailLower, ip]
			);
			if (r.rows[0].n >= 5) throw new AuthError('RATE_LIMITED', 429);
			const ins = await client.query('INSERT INTO auth.login_attempts (email_lower, ip, success) VALUES ($1,$2,false) RETURNING id', [emailLower, ip]);
			await client.query('COMMIT');
			return ins.rows[0].id;
		} catch (e) {
			await client.query('ROLLBACK');
			throw e;
		} finally {
			client.release();
		}
	}

	async login(email: string, password: string, ip: string, presentedToken?: string): Promise<{ token: string; user: User }> {
		await this.rateLimit('login:ip', ip, 100, 300);
		const normalized = email.trim().toLowerCase();
		// Keyed by account+IP: an attacker from another IP cannot lock the owner out.
		await this.rateLimit('login:account-ip', `${normalized}|${ip}`, 20, 300);
		const attemptId = await this.reserveLoginAttempt(normalized, ip);
		const found = await this.pool.query('SELECT id, email, password_hash, role, email_verified_at FROM auth.users WHERE lower(email)=$1', [normalized]);
		const row = found.rows[0];
		const valid = await verifyPassword(password, row?.password_hash ?? DUMMY_HASH);
		const authenticated = Boolean(row) && valid;
		if (authenticated) await this.pool.query('UPDATE auth.login_attempts SET success=true WHERE id=$1', [attemptId]);
		if (!authenticated) throw new AuthError('INVALID_CREDENTIALS', 401);
		// F-005-07: a successful sign-in supersedes the session presented with it.
		if (presentedToken) await this.logout(presentedToken);
		const { token } = await this.createSession(row.id, ip);
		return { token, user: { id: row.id, email: row.email, role: row.role, emailVerified: Boolean(row.email_verified_at) } };
	}

	async createSession(userId: string, ip: string, rotatedFrom: string | null = null, absoluteExpiry: Date | null = null): Promise<{ token: string }> {
		const token = newToken();
		await this.pool.query(
			`INSERT INTO auth.sessions (user_id, token_hash, expires_at, idle_expires_at, rotated_from, ip)
			 VALUES ($1,$2, COALESCE($7::timestamptz, now() + ($3 || ' seconds')::interval), LEAST(COALESCE($7::timestamptz, now() + ($3 || ' seconds')::interval), now() + ($4 || ' seconds')::interval), $5, $6)`,
			[userId, hashToken(token), SESSION_ABSOLUTE_SECONDS, SESSION_IDLE_SECONDS, rotatedFrom, ip, absoluteExpiry]
		);
		return { token };
	}

	/**
	 * A-2 · Replay of a revoked ancestor: revoke every still-live descendant of
	 * that rotation family and audit the event. No-op when nothing is live.
	 */
	private async detectTokenReuse(tokenHash: string): Promise<void> {
		const client = await this.pool.connect();
		try {
			await client.query('BEGIN');
			const found = await client.query('SELECT id, user_id, revoked_at FROM auth.sessions WHERE token_hash=$1 FOR UPDATE', [tokenHash]);
			if (!found.rowCount || !found.rows[0].revoked_at) {
				await client.query('COMMIT');
				return;
			}
			const { id, user_id } = found.rows[0];
			const family = await client.query(
				`WITH RECURSIVE fam AS (
				   SELECT id FROM auth.sessions WHERE id=$1
				   UNION
				   SELECT s.id FROM auth.sessions s JOIN fam f ON s.rotated_from = f.id
				 ) SELECT id FROM fam`,
				[id]
			);
			const ids = family.rows.map((r: { id: string }) => r.id);
			const live = await client.query('SELECT count(*)::int AS n FROM auth.sessions WHERE id = ANY($1::uuid[]) AND revoked_at IS NULL', [ids]);
			if (live.rows[0].n > 0) {
				await client.query('UPDATE auth.sessions SET revoked_at=now() WHERE id = ANY($1::uuid[]) AND revoked_at IS NULL', [ids]);
				await this.audit(client, user_id, 'session.reuse_detected', { replayOf: id, revoked: live.rows[0].n });
			}
			await client.query('COMMIT');
		} catch (e) {
			await client.query('ROLLBACK');
			throw e;
		} finally {
			client.release();
		}
	}

	/** Atomic validate + sliding idle expiry. Revoked/expired rows never return. */
	async validate(token: string, ip: string): Promise<User> {
		if (!token) throw new AuthError('UNAUTHENTICATED', 401);
		const result = await this.pool.query(
			`WITH s AS (
			   UPDATE auth.sessions
			   SET last_used_at = now(), idle_expires_at = LEAST(expires_at, now() + ($2 || ' seconds')::interval)
			   WHERE token_hash = $1 AND revoked_at IS NULL AND expires_at > now() AND idle_expires_at > now()
			   RETURNING id, user_id, created_at
			 ), u AS (
			   SELECT users.id, users.email, users.role, users.email_verified_at, users.privilege_changed_at, s.id AS session_id, s.created_at AS session_created
			   FROM s JOIN auth.users users ON users.id = s.user_id
			 )
			 SELECT * FROM u`,
			[hashToken(token), SESSION_IDLE_SECONDS]
		);
		const row = result.rows[0];
		if (!row) {
			await this.detectTokenReuse(hashToken(token));
			throw new AuthError('UNAUTHENTICATED', 401);
		}
		// Privilege changed after the session was created: revoke this session (defence in depth).
		if (new Date(row.privilege_changed_at) > new Date(row.session_created)) {
			await this.pool.query('UPDATE auth.sessions SET revoked_at = now() WHERE id=$1 AND revoked_at IS NULL', [row.session_id]);
			throw new AuthError('UNAUTHENTICATED', 401);
		}
		await this.pool.query('UPDATE auth.sessions SET ip=$2 WHERE id=$1', [row.session_id, ip]);
		return { id: row.id, email: row.email, role: row.role, emailVerified: Boolean(row.email_verified_at) };
	}

	async logout(token: string): Promise<void> {
		await this.pool.query('UPDATE auth.sessions SET revoked_at = now() WHERE token_hash=$1 AND revoked_at IS NULL', [hashToken(token)]);
	}

	/** Rotation: the old token stops working in the same transaction that creates the new one. */
	async rotate(token: string, ip: string): Promise<{ token: string; user: User }> {
		const client = await this.pool.connect();
		try {
			await client.query('BEGIN');
			const current = await client.query(
				`SELECT id, user_id, expires_at FROM auth.sessions WHERE token_hash=$1 AND revoked_at IS NULL AND expires_at > now() AND idle_expires_at > now() FOR UPDATE`,
				[hashToken(token)]
			);
			if (!current.rowCount) throw new AuthError('UNAUTHENTICATED', 401);
			const oldId = current.rows[0].id;
			const newRaw = newToken();
			await client.query(
				`INSERT INTO auth.sessions (user_id, token_hash, expires_at, idle_expires_at, rotated_from, ip)
				 VALUES ($1,$2, $3, LEAST($3, now() + ($4 || ' seconds')::interval), $5, $6)`,
				[current.rows[0].user_id, hashToken(newRaw), current.rows[0].expires_at, SESSION_IDLE_SECONDS, oldId, ip]
			);
			await client.query('UPDATE auth.sessions SET revoked_at=now() WHERE id=$1', [oldId]);
			const user = await client.query('SELECT id, email, role, email_verified_at FROM auth.users WHERE id=$1', [current.rows[0].user_id]);
			await this.audit(client, current.rows[0].user_id, 'session.rotated', { from: oldId });
			await client.query('COMMIT');
			return { token: newRaw, user: { id: user.rows[0].id, email: user.rows[0].email, role: user.rows[0].role, emailVerified: Boolean(user.rows[0].email_verified_at) } };
		} catch (e) {
			await client.query('ROLLBACK');
			throw e;
		} finally {
			client.release();
		}
	}

	async revokeAll(userId: string, reason: string): Promise<void> {
		const client = await this.pool.connect();
		try {
			await client.query('BEGIN');
			await client.query('UPDATE auth.sessions SET revoked_at=now() WHERE user_id=$1 AND revoked_at IS NULL', [userId]);
			await this.audit(client, userId, reason);
			await client.query('COMMIT');
		} catch (e) {
			await client.query('ROLLBACK');
			throw e;
		} finally {
			client.release();
		}
	}

	async verifyEmail(token: string, ip: string): Promise<void> {
		await this.rateLimit('verify:ip', ip, 100, 900);
		const client = await this.pool.connect();
		try {
			await client.query('BEGIN');
			const r = await client.query(
				`UPDATE auth.email_tokens SET used_at=now() WHERE token_hash=$1 AND purpose='verify' AND used_at IS NULL AND expires_at > now() RETURNING user_id`,
				[hashToken(token)]
			);
			if (!r.rowCount) throw new AuthError('INVALID_TOKEN', 400);
			const userId = r.rows[0].user_id;
			await client.query('UPDATE auth.users SET email_verified_at=now() WHERE id=$1', [userId]);
			await client.query(`UPDATE auth.email_tokens SET used_at=now() WHERE user_id=$1 AND purpose='verify' AND used_at IS NULL`, [userId]);
			await this.audit(client, userId, 'email.verified');
			await client.query('COMMIT');
		} catch (e) {
			await client.query('ROLLBACK');
			throw e;
		} finally {
			client.release();
		}
	}

	async requestPasswordReset(email: string, ip: string): Promise<void> {
		await this.rateLimit('reset:ip', ip, 30, 900);
		const normalized = email.trim().toLowerCase();
		// Soft cap keyed by account+IP: it never returns 429 and cannot suppress the owner's
		// e-mail from another address. It only limits repeated sends to one mailbox from one source.
		const sendAllowed = await this.consume('reset:email-ip', `${normalized}|${ip}`, 3, 900);
		const user = await this.pool.query('SELECT id, email FROM auth.users WHERE lower(email)=$1', [normalized]);
		if (!user.rowCount) return; // uniform response
		if (!sendAllowed) {
			await this.pool.query('INSERT INTO auth.audit (user_id, action) VALUES ($1,$2)', [user.rows[0].id, 'password.reset_suppressed']);
			return;
		}
		const client = await this.pool.connect();
		try {
			await client.query('BEGIN');
			await this.issueEmailToken(client, user.rows[0].id, user.rows[0].email, 'reset');
			await this.audit(client, user.rows[0].id, 'password.reset_requested');
			await client.query('COMMIT');
		} catch (e) {
			await client.query('ROLLBACK');
			throw e;
		} finally {
			client.release();
		}
	}

	async resetPassword(token: string, newPassword: string, ip: string): Promise<void> {
		await this.rateLimit('reset-complete:ip', ip, 30, 900);
		if (newPassword.length < 12) throw new AuthError('WEAK_PASSWORD', 400);
		if (newPassword.length > 1024) throw new AuthError('INVALID_PASSWORD', 400);
		const hash = await hashPassword(newPassword);
		const client = await this.pool.connect();
		try {
			await client.query('BEGIN');
			const r = await client.query(
				`UPDATE auth.email_tokens SET used_at=now() WHERE token_hash=$1 AND purpose='reset' AND used_at IS NULL AND expires_at > now() RETURNING user_id`,
				[hashToken(token)]
			);
			if (!r.rowCount) throw new AuthError('INVALID_TOKEN', 400);
			const userId = r.rows[0].user_id;
			await client.query('UPDATE auth.users SET password_hash=$1, privilege_changed_at=now() WHERE id=$2', [hash, userId]);
			await client.query('UPDATE auth.sessions SET revoked_at=now() WHERE user_id=$1 AND revoked_at IS NULL', [userId]);
			// D-3: any other outstanding reset token for this user is now void.
			await client.query(`UPDATE auth.email_tokens SET used_at=now() WHERE user_id=$1 AND purpose='reset' AND used_at IS NULL`, [userId]);
			await this.audit(client, userId, 'password.reset_completed');
			await client.query('COMMIT');
		} catch (e) {
			await client.query('ROLLBACK');
			throw e;
		} finally {
			client.release();
		}
	}

	/**
	 * D-1: rotation happens inside the same transaction as the password change.
	 * D-2: the new token inherits the family's absolute expiry.
	 */
	async changePassword(userId: string, currentPassword: string, newPassword: string, currentToken: string, ip: string): Promise<{ token: string; user: User }> {
		if (newPassword.length < 12) throw new AuthError('WEAK_PASSWORD', 400);
		if (newPassword.length > 1024) throw new AuthError('INVALID_PASSWORD', 400);
		await this.rateLimit('password:user', userId, 10, 900);
		const me = await this.pool.query('SELECT password_hash FROM auth.users WHERE id=$1', [userId]);
		if (!me.rowCount || !(await verifyPassword(currentPassword, me.rows[0].password_hash))) throw new AuthError('INVALID_CREDENTIALS', 401);
		const hash = await hashPassword(newPassword);
		const client = await this.pool.connect();
		try {
			await client.query('BEGIN');
			const current = await client.query(
				`SELECT id, expires_at FROM auth.sessions WHERE token_hash=$1 AND revoked_at IS NULL AND expires_at > now() AND idle_expires_at > now() FOR UPDATE`,
				[hashToken(currentToken)]
			);
			if (!current.rowCount) throw new AuthError('UNAUTHENTICATED', 401);
			const currentId = current.rows[0].id;
			const absoluteExpiry = current.rows[0].expires_at;
			await client.query('UPDATE auth.users SET password_hash=$1, privilege_changed_at=now() WHERE id=$2', [hash, userId]);
			await client.query('UPDATE auth.sessions SET revoked_at=now() WHERE user_id=$1 AND revoked_at IS NULL AND id<>$2', [userId, currentId]);
			const newRaw = newToken();
			await client.query(
				`INSERT INTO auth.sessions (user_id, token_hash, expires_at, idle_expires_at, rotated_from, ip)
				 VALUES ($1,$2, $3, LEAST($3, now() + ($4 || ' seconds')::interval), $5, $6)`,
				[userId, hashToken(newRaw), absoluteExpiry, SESSION_IDLE_SECONDS, currentId, ip]
			);
			await client.query('UPDATE auth.sessions SET revoked_at=now() WHERE id=$1', [currentId]);
			await this.audit(client, userId, 'password.changed');
			const user = await client.query('SELECT id, email, role, email_verified_at FROM auth.users WHERE id=$1', [userId]);
			await client.query('COMMIT');
			return { token: newRaw, user: { id: user.rows[0].id, email: user.rows[0].email, role: user.rows[0].role, emailVerified: Boolean(user.rows[0].email_verified_at) } };
		} catch (e) {
			await client.query('ROLLBACK');
			throw e;
		} finally {
			client.release();
		}
	}

	async changePrivilege(userId: string, role: User['role']): Promise<void> {
		const client = await this.pool.connect();
		try {
			await client.query('BEGIN');
			await client.query('UPDATE auth.users SET role=$1, privilege_changed_at=now() WHERE id=$2', [role, userId]);
			await client.query('UPDATE auth.sessions SET revoked_at=now() WHERE user_id=$1 AND revoked_at IS NULL', [userId]);
			await this.audit(client, userId, 'privilege.changed', { role });
			await client.query('COMMIT');
		} catch (e) {
			await client.query('ROLLBACK');
			throw e;
		} finally {
			client.release();
		}
	}
}
