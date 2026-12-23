<script lang="ts">
	import type { Snippet } from 'svelte';
	let { items, active = $bindable(), panels }: { items: { id: string; label: string }[]; active?: string; panels?: Record<string, Snippet> } = $props();
	const base = $props.id();
	let refs = $state<HTMLButtonElement[]>([]);
	$effect(() => { if (!active && items.length > 0) active = items[0]?.id ?? ''; });
	function onkeydown(e: KeyboardEvent, i: number) {
		const keys = ['ArrowRight', 'ArrowLeft', 'Home', 'End'];
		if (!keys.includes(e.key)) return;
		e.preventDefault();
		const next = e.key === 'Home' ? 0 : e.key === 'End' ? items.length - 1
			: e.key === 'ArrowRight' ? (i + 1) % items.length : (i - 1 + items.length) % items.length;
		active = items[next].id;
		refs[next]?.focus();
	}
</script>

<div class="tabs">
	<div role="tablist" aria-label="Sections">
		{#each items as item, i (item.id)}
			<button bind:this={refs[i]} id={`${base}-tab-${item.id}`} role="tab" type="button"
				aria-selected={active === item.id} aria-controls={panels ? `${base}-panel-${item.id}` : undefined}
				tabindex={active === item.id ? 0 : -1} onclick={() => (active = item.id)} onkeydown={(e) => onkeydown(e, i)}>{item.label}</button>
		{/each}
	</div>
	{#if panels}
		{#each items as item (item.id)}
			<div id={`${base}-panel-${item.id}`} role="tabpanel" aria-labelledby={`${base}-tab-${item.id}`} hidden={active !== item.id} tabindex="0">
				{@render panels[item.id]?.()}
			</div>
		{/each}
	{/if}
</div>

<style>
	[role='tablist'] { display: flex; gap: 0.25rem; border-bottom: 1px solid var(--dm-semantic-border); margin-bottom: var(--dm-semantic-space-4); overflow-x: auto; }
	[role='tab'] { background: transparent; border: 0; border-bottom: 2px solid transparent; color: var(--dm-semantic-text-muted); padding: 0.5rem 0.7rem; cursor: pointer; white-space: nowrap; font-size: var(--dm-semantic-text-sm); }
	[aria-selected='true'] { color: var(--dm-semantic-text); border-bottom-color: var(--dm-semantic-accent); }
	[role='tabpanel']:focus-visible { outline-offset: 4px; }
</style>
