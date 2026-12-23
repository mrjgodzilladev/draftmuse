export const ROUTES = [
	'/',
	'/board',
	'/clients',
	'/clients/CL-001',
	'/services',
	'/requests',
	'/briefings/CO-001',
	'/proposals/CO-001',
	'/deliveries/CO-001',
	'/settings',
	'/backup',
	'/journeys',
	'/design',
	'/design/components',
	'/lab/scale?n=100',
	'/portal/demo-active',
	'/portal/demo-expired',
	'/portal/demo-revoked',
	'/portal/nao-existe'
] as const;

export const slug = (route: string) => route.replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_|_$/g, '') || 'root';
