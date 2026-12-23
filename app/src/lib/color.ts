/** WCAG 2.x relative luminance and contrast for D1 hex values. No dependency. */
export function hexToRgb(hex: string): [number, number, number] {
	const m = /^#([0-9a-f]{6})$/i.exec(hex.trim());
	if (!m) throw new Error(`invalid hex ${hex}`);
	const n = parseInt(m[1] as string, 16);
	return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function channel(c: number): number {
	const s = c / 255;
	return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

export function relativeLuminance(hex: string): number {
	const [r, g, b] = hexToRgb(hex);
	return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function contrastRatio(a: string, b: string): number {
	const la = relativeLuminance(a);
	const lb = relativeLuminance(b);
	const [hi, lo] = la > lb ? [la, lb] : [lb, la];
	return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100;
}

export const d1Pairs = [
	{ name: 'text on bg', fg: '#f0ecf7', bg: '#121016' },
	{ name: 'text on surface', fg: '#f0ecf7', bg: '#1a171f' },
	{ name: 'text on surface-2', fg: '#f0ecf7', bg: '#221e29' },
	{ name: 'muted on bg', fg: '#a99fb8', bg: '#121016' },
	{ name: 'muted on surface', fg: '#a99fb8', bg: '#1a171f' },
	{ name: 'accent on surface', fg: '#b9a0ff', bg: '#1a171f' },
	{ name: 'accent on bg', fg: '#b9a0ff', bg: '#121016' },
	{ name: 'accent-contrast on accent', fg: '#1a1226', bg: '#b9a0ff' },
	{ name: 'danger on surface', fg: '#f87171', bg: '#1a171f' },
	{ name: 'success on surface', fg: '#4ade80', bg: '#1a171f' },
	{ name: 'warning on surface', fg: '#fbbf24', bg: '#1a171f' }
] as const;

export const d1Contrast = d1Pairs.map((p) => ({ ...p, ratio: contrastRatio(p.fg, p.bg),
	aaNormal: contrastRatio(p.fg, p.bg) >= 4.5, aaLarge: contrastRatio(p.fg, p.bg) >= 3 }));
