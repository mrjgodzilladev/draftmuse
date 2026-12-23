<script lang="ts">
	import type { Snippet } from 'svelte';
	let { children, onreset, activeCount = 0 }: { children: Snippet; onreset?: () => void; activeCount?: number } = $props();
</script>

<div class="filters" role="group" aria-label="Filters">
	{@render children()}
	{#if onreset}
		<button type="button" onclick={onreset} disabled={activeCount === 0}>Reset ({activeCount})</button>
	{/if}
</div>

<style>
	.filters { display: flex; gap: var(--dm-semantic-space-2); align-items: end; flex-wrap: wrap; margin-bottom: var(--dm-semantic-space-4); }
	button { min-height: 36px; padding: 0.2rem 0.6rem; border-radius: 8px; border: 1px solid var(--dm-semantic-border); background: transparent; color: var(--dm-semantic-text); }
	button:disabled { opacity: var(--dm-semantic-disabled-opacity); }
</style>
