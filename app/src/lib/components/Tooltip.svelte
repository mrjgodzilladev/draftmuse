<script lang="ts">
	import type { Snippet } from 'svelte';
	let { text, children }: { text: string; children: Snippet } = $props();
	const id = $props.id();
</script>

<span class="tooltip">
	<button type="button" aria-describedby={id}>{@render children()}</button>
	<span role="tooltip" id={id} class="tip">{text}</span>
</span>

<style>
	.tooltip { position: relative; display: inline-flex; }
	button { background: none; border: 0; padding: 0; color: inherit; font: inherit; cursor: help; }
	.tip { position: absolute; bottom: calc(100% + 6px); left: 0; z-index: var(--dm-semantic-z-modal); background: var(--dm-semantic-surface-raised); color: var(--dm-semantic-text); border: 1px solid var(--dm-semantic-border); border-radius: 6px; padding: 0.3rem 0.5rem; font-size: var(--dm-semantic-text-xs); width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); opacity: 0; pointer-events: none; }
	.tooltip:hover .tip, .tooltip:focus-within .tip { opacity: 1; width: max-content; height: auto; overflow: visible; clip-path: none; max-width: 240px; }
	@media (max-width: 560px) { .tip { left: auto; right: 0; } }
</style>
