<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Search } from '@lucide/svelte';
	let { title, children, onmenu, crumbs = [], oncommand }: {
		title: string; children?: Snippet; onmenu?: () => void; crumbs?: { label: string; href?: string }[]; oncommand?: () => void;
	} = $props();
</script>

<div class="bar">
	{#if onmenu}<button class="menu" type="button" onclick={onmenu} aria-label="Toggle navigation">☰</button>{/if}
	{#if crumbs.length}
		<nav class="crumbs" aria-label="Breadcrumb">
			{#each crumbs as crumb, i (crumb.label + i)}
				{#if i > 0}<span class="sep" aria-hidden="true">/</span>{/if}
				{#if crumb.href}<a href={crumb.href}>{crumb.label}</a>{:else}<span aria-current="page">{crumb.label}</span>{/if}
			{/each}
		</nav>
	{:else}
		<strong class="title">{title}</strong>
	{/if}
	{#if oncommand}
		<button class="cmd-trigger" type="button" onclick={oncommand} aria-keyshortcuts="Control+K Meta+K">
			<Search size={13} aria-hidden="true" /> Buscar… <kbd>⌘K</kbd>
		</button>
	{/if}
	<div class="actions">{@render children?.()}</div>
</div>

<style>
	.bar { display: flex; align-items: center; gap: var(--dm-semantic-space-3); padding: 0 var(--dm-semantic-space-4); height: var(--dm-component-topbar-height); }
	.title { font-size: var(--dm-semantic-text-sm); letter-spacing: var(--dm-semantic-tracking-snug); }
	.actions { margin-left: auto; display: flex; gap: var(--dm-semantic-space-2); align-items: center; }
	.menu { display: none; background: transparent; border: 1px solid var(--dm-semantic-border); border-radius: var(--dm-semantic-radius-sm); min-height: 36px; min-width: 36px; }
	@media (max-width: 900px) { .menu { display: inline-block; } .cmd-trigger { display: none; } .crumbs { display: none; } }
</style>
