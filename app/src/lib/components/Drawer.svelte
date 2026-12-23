<script lang="ts">
	import type { Snippet } from 'svelte';
	let { open = $bindable(false), title, children }: { open?: boolean; title: string; children: Snippet } = $props();
	const titleId = $props.id();
	let el = $state<HTMLDialogElement | null>(null);
	$effect(() => {
		if (!el) return;
		if (open && !el.open) el.showModal();
		if (!open && el.open) el.close();
	});
</script>

<dialog bind:this={el} class="drawer" aria-labelledby={titleId} onclose={() => (open = false)}>
	<header><h2 id={titleId}>{title}</h2><button type="button" aria-label="Fechar" onclick={() => (open = false)}>×</button></header>
	<div class="body">{@render children()}</div>
</dialog>

<style>
	.drawer { margin: 0 0 0 auto; height: 100dvh; max-height: 100dvh; width: var(--dm-component-drawer-width); border: 0; border-left: 1px solid var(--dm-semantic-border); background: var(--dm-semantic-surface); color: var(--dm-semantic-text); padding: 1rem; }
	.drawer::backdrop { background: var(--dm-semantic-overlay); }
	header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; }
	h2 { margin: 0; font-size: var(--dm-semantic-text-lg); }
	button { background: transparent; border: 0; color: var(--dm-semantic-text); font-size: 1.4rem; min-width: 36px; min-height: 36px; cursor: pointer; }
	.body { overflow-y: auto; }
</style>
