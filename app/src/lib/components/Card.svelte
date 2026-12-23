<script lang="ts">
	import type { Snippet } from 'svelte';
	let { title, children, actions, as = 'section' }: { title?: string; children: Snippet; actions?: Snippet; as?: 'section' | 'article' | 'div' } = $props();
</script>

<svelte:element this={as} class="card">
	{#if title || actions}
		<header>
			{#if title}<h2>{title}</h2>{/if}
			{#if actions}<div class="actions">{@render actions()}</div>{/if}
		</header>
	{/if}
	{@render children()}
</svelte:element>

<style>
	.card { background: var(--dm-semantic-surface); border: 1px solid var(--dm-semantic-border); border-radius: var(--dm-component-card-radius); padding: var(--dm-component-card-padding); box-shadow: var(--dm-semantic-shadow-card); margin-bottom: var(--dm-semantic-space-4); }
	header { display: flex; justify-content: space-between; align-items: center; gap: var(--dm-semantic-space-3); margin-bottom: var(--dm-semantic-space-3); }
	h2 { font-size: var(--dm-semantic-text-md); margin: 0; }
	.actions { display: flex; gap: var(--dm-semantic-space-2); flex-wrap: wrap; }
</style>
