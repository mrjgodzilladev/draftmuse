<script lang="ts">
	import type { Snippet } from 'svelte';
	let { label, onclick, children, disabled = false }: { label: string; onclick?: () => void; children: Snippet; disabled?: boolean } = $props();
</script>

<button type="button" aria-label={label} title={label} {disabled} {onclick}>{@render children()}</button>

<style>
	button { min-width: 36px; min-height: 36px; display: inline-grid; place-items: center; border-radius: 8px; border: 1px solid var(--dm-semantic-border); background: transparent; color: var(--dm-semantic-text); cursor: pointer; }
	button:hover:not(:disabled) { border-color: var(--dm-semantic-accent); }
	button:disabled { opacity: var(--dm-semantic-disabled-opacity); }
</style>
