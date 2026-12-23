<script lang="ts">
	import { formatMoney } from '../money.ts';
	let { minor, currency, locale = 'pt-BR', note }: { minor: bigint | string | number; currency: string; locale?: string; note?: string } = $props();
	const formatted = $derived(formatMoney(BigInt(minor), currency, locale));
</script>

<span class="money" data-currency={currency}>
	<span class="mono">{formatted}</span>
	{#if note}<span class="note">{note}</span>{/if}
</span>

<style>
	.money { display: inline-flex; align-items: baseline; gap: 0.35rem; font-variant-numeric: tabular-nums; }
	.mono { font-family: var(--dm-semantic-font-mono); }
	.note { color: var(--dm-semantic-text-muted); font-size: var(--dm-semantic-text-xs); }
</style>
