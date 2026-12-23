<script lang="ts">
	let { label, items }: { label: string; items: { label: string; onclick?: () => void; href?: string; danger?: boolean }[] } = $props();
	let open = $state(false);
	let summary = $state<HTMLElement | null>(null);
	function onkeydown(e: KeyboardEvent) {
		if (e.key === 'Escape' && open) { e.preventDefault(); open = false; summary?.focus(); }
	}
</script>

<details bind:open class="menu">
	<summary bind:this={summary} onkeydown={onkeydown}>{label}</summary>
	<ul role="menu">
		{#each items as item (item.label)}
			<li role="none">
				{#if item.href}<a role="menuitem" href={item.href} class={{ danger: item.danger }}>{item.label}</a>
				{:else}<button type="button" role="menuitem" class={{ danger: item.danger }} onclick={() => { open = false; item.onclick?.(); }}>{item.label}</button>{/if}
			</li>
		{/each}
	</ul>
</details>

<style>
	.menu { position: relative; display: inline-block; }
	summary { list-style: none; cursor: pointer; min-height: 36px; display: inline-flex; align-items: center; gap: 0.3rem; padding: 0.2rem 0.6rem; border: 1px solid var(--dm-semantic-border); border-radius: 8px; font-size: var(--dm-semantic-text-sm); }
	summary::-webkit-details-marker { display: none; }
	ul { position: absolute; right: 0; z-index: var(--dm-semantic-z-overlay); min-width: 200px; margin: 0.3rem 0 0; padding: 0.3rem; list-style: none; background: var(--dm-semantic-surface); border: 1px solid var(--dm-semantic-border); border-radius: 10px; box-shadow: var(--dm-semantic-shadow-card); }
	button, a { display: block; width: 100%; text-align: left; padding: 0.45rem 0.6rem; border: 0; background: transparent; color: var(--dm-semantic-text); text-decoration: none; border-radius: 6px; font-size: var(--dm-semantic-text-sm); cursor: pointer; }
	button:hover, a:hover { background: var(--dm-semantic-surface-raised); }
	.danger { color: var(--dm-semantic-danger); }
</style>
