import type { LayoutServerLoad } from './$types';
import { experimentalContext } from '../../../lib/server/experimental/request';

// CD-GOV-006 · experimental flow layout. The guard throws 404 when the lab flag is off
// or the environment is production, so the flow cannot be activated accidentally.
export const load: LayoutServerLoad = async (event) => {
	const user = await experimentalContext(event);
	return {
		experimental: true,
		user: user ? { id: user.id, email: user.email, role: user.role, emailVerified: user.emailVerified } : null
	};
};
