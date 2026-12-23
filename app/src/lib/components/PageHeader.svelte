<script lang="ts">
	import type { Snippet } from 'svelte';
	let { title, description, children }: { title: string; description?: string; children?: Snippet } = $props();
</script>

<header class="head">
	<div>
		<h1>{title}</h1>
		{#if description}<p class="muted">{description}</p>{/if}
	</div>
	{#if children}<div class="actions">{@render children()}</div>{/if}
</header>

<style>
	.head { display: flex; align-items: flex-end; justify-content: space-between; gap: var(--dm-semantic-space-4); flex-wrap: wrap; margin-bottom: var(--dm-semantic-space-5); }
	p { margin: 0; max-width: 65ch; }
	.actions { display: flex; gap: var(--dm-semantic-space-2); flex-wrap: wrap; }
</style>
