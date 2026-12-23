<script lang="ts">
	import type { Snippet } from 'svelte';
	let { title, description, children }: { title: string; description?: string; children?: Snippet } = $props();
</script>

<div class="empty">
	<strong>{title}</strong>
	{#if description}<p class="muted">{description}</p>{/if}
	{#if children}<div class="action">{@render children()}</div>{/if}
</div>

<style>
	.empty { text-align: center; padding: 1.6rem 1rem; border: 1px dashed var(--dm-semantic-border); border-radius: var(--dm-semantic-radius-lg); color: var(--dm-semantic-text-muted); background: rgb(255 255 255 / 0.015); }
	strong { color: var(--dm-semantic-text); display: block; margin-bottom: 0.2rem; }
	p { margin: 0 auto 0.6rem; max-width: 55ch; }
</style>
