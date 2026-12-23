import { normalizeVariant } from '#lib/design/variant.ts';

/** The candidate direction is a deployment concern: one build, three loopback instances. */
export function load() {
	const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env ?? {};
	return { variant: normalizeVariant(env.PUBLIC_DRAFTMUSE_VARIANT) };
}
