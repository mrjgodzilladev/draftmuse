<script lang="ts">
	import type { Snippet } from 'svelte';
	type Row = Record<string, unknown>;
	let { columns, rows, caption, rowHref, empty, sticky = false }: {
		columns: { key: string; label: string }[]; rows: Row[]; caption: string;
		rowHref?: (row: Row) => string; empty?: Snippet; sticky?: boolean } = $props();
</script>

<div class={sticky ? 'table-wrap sticky' : 'table-wrap'}>
	<table>
		<caption class="sr-only">{caption}</caption>
		<thead><tr>{#each columns as c (c.key)}<th scope="col">{c.label}</th>{/each}</tr></thead>
		<tbody>
			{#each rows as row, i (row.id ?? i)}
				<tr>
					{#each columns as c, j (c.key)}
						<td>
							{#if j === 0 && rowHref}<a href={rowHref(row)}>{row[c.key]}</a>
							{:else}{row[c.key]}{/if}
						</td>
					{/each}
				</tr>
			{:else}
				<tr><td colspan={columns.length}>{#if empty}{@render empty()}{:else}Sem registros.{/if}</td></tr>
			{/each}
		</tbody>
	</table>
</div>

<style>
	.table-wrap { overflow-x: auto; max-width: 100%; }
	.table-wrap.sticky { max-height: 62vh; overflow-y: auto; }
	.table-wrap.sticky thead th { position: sticky; top: 0; background: var(--dm-semantic-surface); z-index: 1; }
	tbody tr:hover { background: var(--dm-semantic-surface-raised); }
	table { width: 100%; border-collapse: collapse; font-size: var(--dm-semantic-text-sm); }
	td a { display: inline-block; padding-block: 3.5px; }
	th, td { text-align: left; padding: 0.55rem 0.4rem; border-bottom: 1px solid var(--dm-semantic-border); vertical-align: top; }
	th { color: var(--dm-semantic-text-muted); font-size: var(--dm-semantic-text-xs); text-transform: uppercase; letter-spacing: 0.05em; font-weight: 600; }
	tr:last-child td { border-bottom: 0; }
	@media (max-width: 560px) { table { table-layout: fixed; } th, td { overflow-wrap: anywhere; padding: 0.45rem 0.25rem; } }
</style>
