/** CD-GOV-006 · guard + identity resolution shared by the flow layout and the JSON endpoints. */
import { error, type Cookies, type RequestEvent } from '@sveltejs/kit';
import { loadConfig } from '../config';
import { experimentalIdentityEnabled } from './guard';
import { identityFromToken } from './identity';
import { COOKIE } from './cookie';
import type { User } from './auth/auth.ts';

export async function experimentalContext(event: Pick<RequestEvent, 'cookies' | 'getClientAddress'>): Promise<User | null> {
	const config = loadConfig();
	if (!experimentalIdentityEnabled(config.environment)) throw error(404, 'Not found');
	return identityFromToken(event.cookies.get(COOKIE), event.getClientAddress());
}

export function setSessionCookie(cookies: Cookies, token: string, secure: boolean): void {
	cookies.set(COOKIE, token, {
		path: '/lab/flow',
		httpOnly: true,
		sameSite: 'lax',
		secure,
		maxAge: Number(process.env.AUTHC_ABSOLUTE ?? 604800)
	});
}

export function clearSessionCookie(cookies: Cookies): void {
	cookies.delete(COOKIE, { path: '/lab/flow' });
}
