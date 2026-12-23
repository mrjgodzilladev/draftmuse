<script lang="ts">
	import { initials } from '#lib/format.ts';
	type Card = { id: string; title: string; meta?: string; client?: string; status?: string; priority?: string };
	type Column = { id: string; title: string; cards: Card[] };
	let { columns, onmove, regionLabel = 'Board' }: { columns: Column[]; onmove?: (cardId: string, from: string, to: string) => void; regionLabel?: string } = $props();
</script>

<!-- scrollable region is keyboard focusable so arrow keys can scroll it (WCAG 2.1.1) -->
<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<div class="board" tabindex="0" role="region" aria-label={regionLabel}>
	{#each columns as col (col.id)}
		<section class="column" aria-labelledby={`col-${col.id}`}>
			<h2 id={`col-${col.id}`}>{col.title} <span class="count">{col.cards.length}</span></h2>
			{#each col.cards as card (card.id)}
				<article class="commission-card" aria-label={card.title}>
					<div class="card-top">
						<h3>{card.title}</h3>
						{#if card.priority}<span class="prio" data-p={card.priority}>{card.priority}</span>{/if}
					</div>
					{#if card.client}<p class="client"><span class="avatar" aria-hidden="true">{initials(card.client)}</span>{card.client}</p>{/if}
					{#if card.meta}<p class="meta">{card.meta}</p>{/if}
					{#if card.status}<div class="row"><span class="badge">{card.status}</span></div>{/if}
					{#if onmove}
						<label class="move">
							<span class="sr-only">Mover {card.title} para</span>
							<select value={col.id} onchange={(e) => onmove(card.id, col.id, (e.currentTarget as HTMLSelectElement).value)}>
								{#each columns as target (target.id)}<option value={target.id}>{target.title}</option>{/each}
							</select>
						</label>
					{/if}
				</article>
			{:else}
				<p class="meta empty">Nenhuma comissão.</p>
			{/each}
		</section>
	{/each}
</div>

<style>
	.board { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(240px, 1fr); gap: 0.8rem; overflow-x: auto; padding-bottom: 0.5rem; align-items: start; position: relative; }
	.column { background: linear-gradient(180deg, var(--dm-semantic-surface) 0%, var(--dm-semantic-bg) 100%); border: 1px solid var(--dm-semantic-border); border-radius: var(--dm-semantic-radius-lg); padding: 0.7rem; min-height: 140px; }
	h2 { font-size: var(--dm-semantic-text-sm); text-transform: uppercase; letter-spacing: 0.04em; color: var(--dm-semantic-text-muted); display: flex; justify-content: space-between; align-items: center; margin: 0 0 0.5rem; }
	.count { font-variant-numeric: tabular-nums; border: 1px solid var(--dm-semantic-border); border-radius: 999px; min-width: 20px; height: 20px; display: inline-grid; place-items: center; font-size: 10px; }
	.commission-card { background: var(--dm-semantic-surface-raised); border: 1px solid var(--dm-semantic-border); border-radius: var(--dm-semantic-radius-md); padding: 0.65rem; margin-bottom: 0.55rem; }
	.card-top { display: flex; justify-content: space-between; gap: 0.4rem; align-items: start; }
	h3 { margin: 0 0 0.25rem; font-size: var(--dm-semantic-text-sm); }
	.prio { font-size: 9px; text-transform: uppercase; letter-spacing: 0.05em; border: 1px solid var(--dm-semantic-border); border-radius: 999px; padding: 0.05rem 0.35rem; color: var(--dm-semantic-text-muted); white-space: nowrap; }
	.prio[data-p='alta'] { color: var(--dm-semantic-danger); border-color: var(--dm-semantic-danger); }
	.prio[data-p='média'] { color: var(--dm-semantic-warning); border-color: var(--dm-semantic-warning); }
	.client { display: flex; align-items: center; gap: 0.35rem; color: var(--dm-semantic-text); font-size: var(--dm-semantic-text-xs); margin: 0 0 0.25rem; }
	.avatar { width: 18px; height: 18px; border-radius: 50%; display: inline-grid; place-items: center; background: var(--dm-semantic-accent); color: var(--dm-semantic-accent-contrast); font-size: 8px; font-weight: 700; }
	.meta { color: var(--dm-semantic-text-muted); font-size: var(--dm-semantic-text-xs); margin: 0 0 0.3rem; }
	.row { display: flex; gap: 0.3rem; flex-wrap: wrap; }
	.badge { border: 1px solid var(--dm-semantic-border); border-radius: 999px; padding: 0.05rem 0.4rem; font-size: 0.7rem; }
	.move select { margin-top: 0.4rem; width: 100%; background: var(--dm-semantic-bg); color: var(--dm-semantic-text); border: 1px solid var(--dm-semantic-border); border-radius: 6px; min-height: 30px; font-size: var(--dm-semantic-text-xs); }
	.empty { font-style: italic; }
</style>
