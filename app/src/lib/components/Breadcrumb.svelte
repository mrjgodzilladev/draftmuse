<script lang="ts">
	let { items }: { items: { label: string; href?: string }[] } = $props();
</script>

<nav aria-label="Breadcrumb" class="crumbs">
	<ol>
		{#each items as item, i (item.label)}
			<li>
				{#if item.href && i < items.length - 1}<a href={item.href}>{item.label}</a>
				{:else}<span aria-current={i === items.length - 1 ? 'page' : undefined}>{item.label}</span>{/if}
			</li>
		{/each}
	</ol>
</nav>

<style>
	ol { list-style: none; display: flex; flex-wrap: wrap; gap: 0.35rem; padding: 0; margin: 0 0 var(--dm-semantic-space-3); font-size: var(--dm-semantic-text-xs); color: var(--dm-semantic-text-muted); }
	li + li::before { content: '/'; margin-right: 0.35rem; opacity: 0.6; }
	a { color: var(--dm-semantic-text-muted); display: inline-block; padding-block: 3.5px; }
	[aria-current='page'] { color: var(--dm-semantic-text); }
</style>
