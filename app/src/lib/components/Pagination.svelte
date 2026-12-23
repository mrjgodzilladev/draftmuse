<script lang="ts">
	let { page = $bindable(1), totalPages, totalItems, label = 'Paginação' }: { page?: number; totalPages: number; totalItems?: number; label?: string } = $props();
	const pages = $derived(Array.from({ length: totalPages }, (_, i) => i + 1).filter((p) => p === 1 || p === totalPages || Math.abs(p - page) <= 1));
</script>

<nav aria-label={label} class="pagination">
	{#if totalItems !== undefined}<span class="muted small">{totalItems} itens</span>{/if}
	<button type="button" onclick={() => (page = Math.max(1, page - 1))} disabled={page <= 1} aria-label="Página anterior">‹</button>
	{#each pages as p, i (p)}
		{#if i > 0 && p - pages[i - 1] > 1}<span aria-hidden="true">…</span>{/if}
		<button type="button" aria-current={p === page ? 'page' : undefined} onclick={() => (page = p)}>{p}</button>
	{/each}
	<button type="button" onclick={() => (page = Math.min(totalPages, page + 1))} disabled={page >= totalPages} aria-label="Próxima página">›</button>
</nav>

<style>
	.pagination { display: flex; align-items: center; gap: 0.25rem; flex-wrap: wrap; margin-top: var(--dm-semantic-space-3); }
	button { min-width: 36px; min-height: 36px; border-radius: 8px; border: 1px solid var(--dm-semantic-border); background: transparent; color: var(--dm-semantic-text); cursor: pointer; }
	button[aria-current='page'] { background: var(--dm-semantic-accent); color: var(--dm-semantic-accent-contrast); border-color: transparent; font-weight: 650; }
	button:disabled { opacity: var(--dm-semantic-disabled-opacity); cursor: not-allowed; }
</style>
