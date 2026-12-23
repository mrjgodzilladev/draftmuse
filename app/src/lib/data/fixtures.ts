/**
 * Deterministic synthetic dataset for the Draftmuse prototype.
 * Seed: 20261221. No real people, clients or payments. Regenerated identically on every run.
 */
export type Currency = 'BRL' | 'USD' | 'EUR' | 'JPY';
export type CommissionStatus = 'draft' | 'quoted' | 'active' | 'in_review' | 'delivered' | 'closed' | 'cancelled';
export type LedgerStatus = 'unpaid' | 'deposit_paid' | 'paid';
export type Priority = 'low' | 'normal' | 'high' | 'urgent';

export type Client = { id: string; name: string; email: string; since: string; archived: boolean; note: string };
export type Service = { id: string; title: string; priceMinor: bigint; currency: Currency; turnaroundDays: number; active: boolean };
export type CapacityPool = { id: string; serviceId: string; period: string; capacity: number; reserved: number };
export type Commission = {
	id: string; code: string; clientId: string; serviceId: string; title: string; status: CommissionStatus;
	ledger: LedgerStatus; acceptance: 'none' | 'accepted'; priority: Priority; deadline: string;
	updatedAt: string; revisionsIncluded: number; revisionsUsed: number; capacityPoolId: string;
};
export type ProposalVersion = {
	id: string; commissionId: string; version: number; totalMinor: bigint; currency: Currency;
	scope: string; deadline: string; revisions: number; createdAt: string; accepted: boolean; superseded: boolean;
	contentHash: string;
};
export type Delivery = { id: string; commissionId: string; version: number; note: string; createdAt: string; approved: boolean;
	files: { id: string; name: string; mime: string; size: number; sha256: string; rejected?: string }[] };
export type Revision = { id: string; commissionId: string; status: 'requested' | 'in_progress' | 'delivered' | 'accepted'; note: string };
export type PortalGrant = { id: string; clientId: string; commissionId: string; state: 'active' | 'expired' | 'revoked'; expiresAt: string; scope: 'read' | 'approve' };
export type Request = { id: string; clientId: string; serviceId: string; status: 'submitted' | 'triage' | 'accepted' | 'declined' | 'withdrawn'; source: 'form' | 'discord' | 'email' | 'manual'; createdAt: string; incomplete: boolean };

export function mulberry32(seed: number): () => number {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

export const SEED = 20261221;
const rand = mulberry32(SEED);
const pick = <T,>(list: readonly T[]): T => list[Math.floor(rand() * list.length)] as T;
const int = (min: number, max: number) => min + Math.floor(rand() * (max - min + 1));
const iso = (offsetDays: number) => {
	const d = new Date(Date.UTC(2026, 11, 21));
	d.setUTCDate(d.getUTCDate() + offsetDays);
	return d.toISOString().slice(0, 10);
};
const hash = (input: string): string => {
	let h1 = 0x811c9dc5; let h2 = 0x01000193;
	for (let i = 0; i < input.length; i++) { h1 = Math.imul(h1 ^ input.charCodeAt(i), 16777619) >>> 0; h2 = Math.imul(h2 + input.charCodeAt(i), 2654435761) >>> 0; }
	return (h1.toString(16) + h2.toString(16)).padEnd(64, '0').slice(0, 64);
};

const CLIENT_NAMES = ['Aurora Ateliê', 'Bramble Studio', 'Cerrado Criativo', 'Duna Design', 'Estúdio Fontenele',
	'Fio de Luz', 'Girassol Games', 'Horizonte HQ', 'Íris Independente', 'Jardim de Tinta', 'Kite Collective', 'Lume Estúdio'];
const SERVICE_TITLES = ['Ilustração de personagem', 'Retrato estilizado', 'Modelo 3D de personagem',
	'Ícone e mascote', 'Capa de quadrinho', 'Concept sheet'];
const COMMISSION_TITLES = ['Feiticeira da maré', 'Guardião de pedra', 'Café celestial', 'Raposa viajante',
	'Robô jardineiro', 'Cavaleira de vidro', 'Bruxa do cerrado', 'Mercador de estrelas', 'Dragão de papel',
	'Piloto do entardecer', 'Sereia urbana', 'Monge do vento', 'Gato cartógrafo', 'Florista noturna',
	'Andarilho do deserto', 'Rainha de espinhos', 'Mensageiro do mar', 'Fada mecânica', 'Caçador de nuvens',
	'Poeta do asfalto', 'Jardineira lunar', 'Kitsune de neve', 'Cientista do caos', 'Pastora de cometas'];
const CURRENCIES: Currency[] = ['BRL', 'BRL', 'BRL', 'USD', 'EUR', 'JPY'];
const STATUSES: CommissionStatus[] = ['draft', 'quoted', 'active', 'active', 'in_review', 'delivered', 'closed', 'cancelled'];
const LEDGER: LedgerStatus[] = ['unpaid', 'deposit_paid', 'paid'];
const PRIORITIES: Priority[] = ['low', 'normal', 'normal', 'high', 'urgent'];

export const clients: Client[] = CLIENT_NAMES.map((name, i) => ({
	id: `CL-${String(i + 1).padStart(3, '0')}`,
	name,
	email: `cliente.${i + 1}@exemplo.test`,
	since: iso(-int(30, 400)),
	archived: i === 11,
	note: i % 3 === 0 ? 'Prefere atualizações semanais por e-mail.' : ''
}));

export const services: Service[] = SERVICE_TITLES.map((title, i) => ({
	id: `SV-${String(i + 1).padStart(2, '0')}`,
	title,
	priceMinor: BigInt(int(120, 480) * 1000),
	currency: CURRENCIES[i % CURRENCIES.length] as Currency,
	turnaroundDays: int(5, 21),
	active: i !== 5
}));

export const capacityPools: CapacityPool[] = services.flatMap((service) =>
	['2027-01', '2027-02'].map((period, pi) => ({
		id: `PO-${service.id}-${pi}`,
		serviceId: service.id,
		period,
		capacity: service.id === 'SV-03' ? 2 : int(3, 6),
		reserved: service.id === 'SV-03' ? 2 : int(0, 3)
	}))
);

export const commissions: Commission[] = Array.from({ length: 24 }, (_, i) => {
	const service = services[i % services.length] as Service;
	const pool = capacityPools.find((p) => p.serviceId === service.id && p.period === '2027-01') as CapacityPool;
	return {
		id: `CO-${String(i + 1).padStart(3, '0')}`,
		code: `DM-${String(i + 1).padStart(3, '0')}`,
		clientId: (clients[i % clients.length] as Client).id,
		serviceId: service.id,
		title: COMMISSION_TITLES[i] as string,
		status: STATUSES[i % STATUSES.length] as CommissionStatus,
		ledger: LEDGER[i % LEDGER.length] as LedgerStatus,
		acceptance: i % 4 === 0 ? 'accepted' : 'none',
		priority: PRIORITIES[i % PRIORITIES.length] as Priority,
		deadline: iso(int(-3, 30)),
		updatedAt: iso(-int(0, 10)),
		revisionsIncluded: int(1, 3),
		revisionsUsed: i % 3,
		capacityPoolId: pool.id
	};
});

export const proposalVersions: ProposalVersion[] = commissions.flatMap((c, ci) => {
	const service = services.find((s) => s.id === c.serviceId) as Service;
	const count = ci % 3 === 0 ? 2 : ci % 5 === 0 ? 3 : 1;
	return Array.from({ length: count }, (_, v) => {
		const total = service.priceMinor + BigInt(v * 2500);
		const scope = `Escopo v${v + 1}: ${service.title}, ${1 + v} revisões, entrega digital.`;
		return {
			id: `PV-${c.id}-${v + 1}`,
			commissionId: c.id,
			version: v + 1,
			totalMinor: total,
			currency: service.currency,
			scope,
			deadline: iso(int(7, 40)),
			revisions: 1 + v,
			createdAt: iso(-int(1, 20)),
			accepted: c.acceptance === 'accepted' && v === count - 1,
			superseded: v < count - 1,
			contentHash: hash(`${c.id}:${v + 1}:${total}:${service.currency}:${scope}`)
		};
	});
});

export const deliveries: Delivery[] = commissions.slice(0, 10).map((c, i) => ({
	id: `DL-${String(i + 1).padStart(3, '0')}`,
	commissionId: c.id,
	version: 1 + (i % 2),
	note: i % 3 === 0 ? 'Entrega preliminar para revisão.' : 'Entrega final em alta resolução.',
	createdAt: iso(-int(1, 8)),
	approved: i % 4 === 0,
	files: [
		{ id: `FL-${i}-1`, name: `draftmuse_${c.code}_final.png`, mime: 'image/png', size: int(800_000, 4_000_000), sha256: hash(`file-${i}-1`) },
		{ id: `FL-${i}-2`, name: `contrato-assinado-com-um-nome-bem-longo-${c.code}.pdf`, mime: 'application/pdf', size: int(100_000, 900_000), sha256: hash(`file-${i}-2`) },
		...(i === 3 ? [{ id: `FL-${i}-3`, name: 'arquivo.exe', mime: 'application/x-msdownload', size: 12_000, sha256: hash(`bad-${i}`), rejected: 'tipo não permitido' }] : [])
	]
}));

export const revisions: Revision[] = commissions.slice(0, 8).map((c, i) => ({
	id: `RV-${String(i + 1).padStart(3, '0')}`,
	commissionId: c.id,
	status: (['requested', 'in_progress', 'delivered', 'accepted'] as const)[i % 4] as Revision['status'],
	note: ['Ajustar a cor do cabelo.', 'Trocar o fundo por transparente.', 'Refazer a mão esquerda.', 'Aprovado sem mudanças.'][i % 4] as string
}));

export const portalGrants: PortalGrant[] = [
	{ id: 'demo-active', clientId: 'CL-001', commissionId: 'CO-001', state: 'active', expiresAt: iso(5), scope: 'read' },
	{ id: 'demo-expired', clientId: 'CL-002', commissionId: 'CO-002', state: 'expired', expiresAt: iso(-1), scope: 'read' },
	{ id: 'demo-revoked', clientId: 'CL-003', commissionId: 'CO-003', state: 'revoked', expiresAt: iso(3), scope: 'read' }
];

export const requests: Request[] = [
	{ id: 'RQ-001', clientId: 'CL-004', serviceId: 'SV-01', status: 'submitted', source: 'form', createdAt: iso(-1), incomplete: false },
	{ id: 'RQ-002', clientId: 'CL-005', serviceId: 'SV-02', status: 'triage', source: 'discord', createdAt: iso(-2), incomplete: true },
	{ id: 'RQ-003', clientId: 'CL-006', serviceId: 'SV-03', status: 'accepted', source: 'email', createdAt: iso(-3), incomplete: false },
	{ id: 'RQ-004', clientId: 'CL-007', serviceId: 'SV-04', status: 'declined', source: 'manual', createdAt: iso(-4), incomplete: false },
	{ id: 'RQ-005', clientId: 'CL-008', serviceId: 'SV-05', status: 'submitted', source: 'form', createdAt: iso(-5), incomplete: false },
	{ id: 'RQ-006', clientId: 'CL-009', serviceId: 'SV-01', status: 'triage', source: 'form', createdAt: iso(-6), incomplete: false }
];

export const sessions = [
	{ id: 'SE-001', device: 'Chromium · Linux', location: 'Este dispositivo', current: true, lastSeen: 'agora',
		expiresAt: iso(7), revokedAt: null as string | null, tokenIssuedAt: iso(-1), privilegeChangedAt: iso(-3) },
	{ id: 'SE-002', device: 'Firefox · Linux', location: 'Sessão de laboratório', current: false, lastSeen: iso(-2),
		expiresAt: iso(2), revokedAt: null as string | null, tokenIssuedAt: iso(-3), privilegeChangedAt: iso(-1) },
	{ id: 'SE-003', device: 'Desconhecido · expirada', location: 'Expirada', current: false, lastSeen: iso(-30),
		expiresAt: iso(-5), revokedAt: null as string | null, tokenIssuedAt: iso(-40), privilegeChangedAt: iso(-41) }
];

export const backups: { id: string; createdAt: string; size: string; integrity: 'ok' | 'failed'; note: string }[] = [
	{ id: 'BK-001', createdAt: iso(-1), size: '18,4 MB', integrity: 'ok', note: 'Automático · verificado' },
	{ id: 'BK-002', createdAt: iso(-2), size: '18,3 MB', integrity: 'ok', note: 'Manual antes de migração' },
	{ id: 'BK-003', createdAt: iso(-8), size: '17,9 MB', integrity: 'failed', note: 'Corrompido · não restaurar' }
];

export const findClient = (id: string) => clients.find((c) => c.id === id);
export const findService = (id: string) => services.find((s) => s.id === id);
export const findCommission = (id: string) => commissions.find((c) => c.id === id);
export const findPool = (id: string) => capacityPools.find((p) => p.id === id);
export const proposalsFor = (id: string) => proposalVersions.filter((p) => p.commissionId === id);
export const deliveriesFor = (id: string) => deliveries.filter((d) => d.commissionId === id);
export const revisionsFor = (id: string) => revisions.filter((r) => r.commissionId === id);
export const findPortalGrant = (id: string) => portalGrants.find((g) => g.id === id);
export const commissionsForClient = (id: string) => commissions.filter((c) => c.clientId === id);
export const datasetStats = {
	clients: clients.length,
	services: services.length,
	pools: capacityPools.length,
	commissions: commissions.length,
	proposals: proposalVersions.length,
	deliveries: deliveries.length,
	files: deliveries.reduce((n, d) => n + d.files.length, 0),
	requests: requests.length,
	seed: SEED
};
