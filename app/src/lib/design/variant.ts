export type Variant = 'd1' | 'e1' | 'e2' | 'e3';

export const VARIANTS: Record<Variant, { name: string; tagline: string; code: string }> = {
	d1: { code: 'D1', name: 'D1 Creative Workspace', tagline: 'A base herdada da CD-GOV-001.' },
	e1: { code: 'E1', name: 'Precision Workspace', tagline: 'Densidade controlada, contenção técnica, eficiência.' },
	e2: { code: 'E2', name: 'Creative Atelier', tagline: 'Apresentação editorial, trabalho criativo, respiro.' },
	e3: { code: 'E3', name: 'Draftmuse Signature', tagline: 'Precisão e personalidade, densidade adaptativa.' }
};

export function normalizeVariant(raw: string | undefined): Variant {
	const value = (raw ?? 'd1').toLowerCase();
	return value === 'e1' || value === 'e2' || value === 'e3' ? value : 'd1';
}
