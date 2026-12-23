<script lang="ts">
	import type { Snippet } from 'svelte';
	let { sidebar, topbar, children, variant = 'd1', route = '/' }: { sidebar?: Snippet; topbar?: Snippet; children: Snippet; variant?: string; route?: string } = $props();
</script>

<div class="shell" data-variant={variant} data-route={route}>
	{#if sidebar}<aside class="side">{@render sidebar()}</aside>{/if}
	<div class="main-col">
		{#if topbar}<header class="top">{@render topbar()}</header>{/if}
		<main id="main" class="content" tabindex="-1">{@render children()}</main>
	</div>
</div>

<style>
	.shell { display: flex; min-height: 100vh; }
	.side { width: var(--dm-component-sidebar-width); flex: 0 0 auto; border-right: 1px solid var(--dm-semantic-border); background: var(--dm-semantic-surface); }
	.main-col { flex: 1 1 auto; min-width: 0; }
	.top { min-height: var(--dm-component-topbar-height); border-bottom: 1px solid var(--dm-semantic-border); background: var(--dm-semantic-surface); position: sticky; top: 0; z-index: var(--dm-semantic-z-sticky); }
	.content { padding: var(--dm-semantic-space-6) var(--dm-semantic-space-4) var(--dm-semantic-space-8); max-width: 1440px; margin-inline: auto; }
	@media (max-width: 900px) { .side { display: none; } .content { padding: var(--dm-semantic-space-4) var(--dm-semantic-space-3) var(--dm-semantic-space-6); } }
</style>
