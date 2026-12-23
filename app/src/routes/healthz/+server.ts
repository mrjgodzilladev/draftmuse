import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

/**
 * Liveness probe for container health checks.
 * It deliberately does not touch the database: a database outage must not make
 * the process look dead. Readiness is proven by serving real requests.
 */
export const GET: RequestHandler = () => json({ status: 'ok' });
