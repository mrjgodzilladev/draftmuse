<script lang="ts">
	import Logo from '../brand/Logo.svelte';
	import NavIcon from './NavIcon.svelte';
	import { m } from '#lib/paraglide/messages.js';
	type Item = { href: string; label: string; icon?: string };
	type Group = { label?: string; items: Item[] };
	let { items = [], groups, current = '/', onnavigate }: { items?: Item[]; groups?: Group[]; current?: string; onnavigate?: () => void } = $props();
	const list = $derived(groups ?? [{ items }]);
</script>

<div class="inner">
	<a class="brand" href="/" aria-label="Draftmuse home"><Logo variant="combined" size={30} /></a>
	<nav aria-label="Primary">
		{#each list as group, gi (group.label ?? gi)}
			<div class="nav-group">
				{#if group.label}<p class="group-label">{group.label}</p>{/if}
				<ul>
					{#each group.items as item (item.href)}
						<li>
							<a href={item.href} aria-current={current === item.href || (item.href !== '/' && current.startsWith(item.href + '/')) ? 'page' : undefined} onclick={() => onnavigate?.()}>
								<NavIcon name={item.icon} />{item.label}
							</a>
						</li>
					{/each}
				</ul>
			</div>
		{/each}
	</nav>
	<p class="small muted tag">{m.sidebar_demo_tag()}</p>
</div>

<style>
	.inner { padding: var(--dm-semantic-space-4) var(--dm-semantic-space-3); display: grid; gap: var(--dm-semantic-space-5); position: sticky; top: 0; max-height: 100vh; overflow-y: auto; }
	.brand { text-decoration: none; color: var(--dm-semantic-text); padding: 0 var(--dm-semantic-space-2); }
	ul { list-style: none; margin: 0; padding: 0; display: grid; gap: var(--dm-semantic-space-1); }
	a { display: flex; align-items: center; gap: var(--dm-semantic-space-2); color: var(--dm-semantic-text-muted); text-decoration: none; padding: 0.5rem 0.7rem; border-radius: 8px; font-size: var(--dm-semantic-text-sm); }
	a:hover { background: var(--dm-semantic-surface-raised); color: var(--dm-semantic-text); }
	a[aria-current='page'] { background: var(--dm-semantic-selected-bg); color: var(--dm-semantic-selected-text); font-weight: var(--dm-semantic-weight-semibold); }
	.tag { padding: 0 var(--dm-semantic-space-2); }
</style>
