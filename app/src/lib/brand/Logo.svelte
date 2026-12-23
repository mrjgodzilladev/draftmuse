<script lang="ts">
	type Variant = 'wordmark' | 'symbol' | 'combined';
	type Tone = 'default' | 'mono' | 'negative';
	let {
		variant = 'combined',
		size = 32,
		tone = 'default',
		label = 'Draftmuse'
	}: { variant?: Variant; size?: number; tone?: Tone; label?: string } = $props();

	const accent = $derived(tone === 'default' ? 'var(--dm-semantic-accent)' : tone === 'mono' ? 'currentColor' : 'var(--dm-primitive-color-ink-950)');
	const text = $derived(tone === 'negative' ? 'var(--dm-primitive-color-ink-950)' : 'currentColor');
	const markBg = $derived(tone === 'default' ? 'var(--dm-semantic-accent)' : 'transparent');
	const markInk = $derived(tone === 'default' ? 'var(--dm-semantic-accent-contrast)' : accent);
	const height = $derived(variant === 'symbol' ? size : variant === 'wordmark' ? size * 0.62 : size);
</script>

<span class="logo" style:--logo-size="{size}px" aria-label={label} role="img">
	{#if variant === 'symbol' || variant === 'combined'}
		<svg viewBox="0 0 64 64" width={height} height={height} aria-hidden="true" focusable="false">
			<rect width="64" height="64" rx="16" fill={markBg} />
			<path d="M16 46V22l11 13 5-8 5 8 11-13v24" fill="none" stroke={markInk} stroke-width="5" stroke-linecap="round" stroke-linejoin="round" />
			<circle cx="48" cy="16" r="4" fill={markInk} />
		</svg>
	{/if}
	{#if variant === 'wordmark' || variant === 'combined'}
		<svg viewBox="0 0 250 64" height={variant === 'wordmark' ? size : size * 0.62} aria-hidden="true" focusable="false" class="wordmark">
			<text x="0" y="46" font-family="Inter, 'Segoe UI', system-ui, sans-serif" font-size="44" font-weight="700" letter-spacing="-1.8" fill={text}>draft<tspan fill={accent}>muse</tspan></text>
		</svg>
	{/if}
</span>

<style>
	.logo {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		vertical-align: middle;
	}
	.wordmark {
		display: block;
		width: auto;
	}
</style>
