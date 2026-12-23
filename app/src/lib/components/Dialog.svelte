<script lang="ts">
	import type { Snippet } from 'svelte';
	let { open = $bindable(false), title, children, footer }: { open?: boolean; title: string; children?: Snippet; footer?: Snippet } = $props();
	const titleId = $props.id();
	let el = $state<HTMLDialogElement | null>(null);
	$effect(() => {
		if (!el) return;
		if (open && !el.open) el.showModal();
		if (!open && el.open) el.close();
	});
</script>

<dialog bind:this={el} aria-labelledby={titleId} onclose={() => (open = false)}>
	<header>
		<h2 id={titleId}>{title}</h2>
		<button type="button" class="close" aria-label="Fechar" onclick={() => { open = false; }}>×</button>
	</header>
	<div class="body">{@render children?.()}</div>
	{#if footer}<footer>{@render footer()}</footer>{/if}
</dialog>

<style>
	dialog { border: 1px solid var(--dm-semantic-border); border-radius: var(--dm-semantic-radius-lg); background: var(--dm-semantic-surface); color: var(--dm-semantic-text); padding: 1.1rem; width: min(560px, calc(100vw - 2rem)); box-shadow: var(--dm-semantic-shadow-card); }
	dialog::backdrop { background: var(--dm-semantic-overlay); }
	header { display: flex; justify-content: space-between; align-items: start; gap: 1rem; }
	h2 { margin: 0 0 0.6rem; font-size: var(--dm-semantic-text-lg); }
	.close { background: transparent; border: 0; color: var(--dm-semantic-text-muted); font-size: 1.4rem; cursor: pointer; min-width: 36px; min-height: 36px; }
	footer { display: flex; justify-content: flex-end; gap: 0.5rem; margin-top: 1rem; flex-wrap: wrap; }
</style>
