<script lang="ts">
	import { page } from '$app/state';
	import { m } from '#lib/paraglide/messages.js';
	import { commissions, findClient, findService, findPool, proposalsFor } from '#lib/data/fixtures.ts';
	import { pushToast } from '#lib/stores/toasts.svelte.ts';
	import { canMove } from '#lib/domain/board.ts';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import Search from '#lib/components/Search.svelte';
	import Select from '#lib/components/Select.svelte';
	import Board from '#lib/components/Board.svelte';
	import Card from '#lib/components/Card.svelte';
	import EmptyState from '#lib/components/EmptyState.svelte';
	import StatusBadge from '#lib/components/StatusBadge.svelte';
	import CapacityIndicator from '#lib/components/CapacityIndicator.svelte';
	import MoneyDisplay from '#lib/components/MoneyDisplay.svelte';
	import Button from '#lib/components/Button.svelte';

	const LABELS: Record<string, string> = {
		draft: 'Rascunho', quoted: 'Orçada', active: 'Em produção', in_review: 'Em revisão',
		delivered: 'Entregue', closed: 'Concluída', cancelled: 'Cancelada'
	};
	let query = $state('');
	let priority = $state('all');
	let local = $state(commissions.map((c) => ({ ...c })));

	const filtered = $derived(local.filter((c) => {
		const q = query.toLowerCase();
		const matches = !q || c.title.toLowerCase().includes(q) || (findClient(c.clientId)?.name.toLowerCase().includes(q) ?? false);
		return matches && (priority === 'all' || c.priority === priority);
	}));
	const columns = $derived(Object.entries(LABELS).map(([id, title]) => ({
		id, title,
		cards: filtered.filter((c) => c.status === id).map((c) => ({
			id: c.id, title: c.title, client: findClient(c.clientId)?.name,
			meta: `${findService(c.serviceId)?.title} · ${m.deadline()}: ${c.deadline}`,
			status: LABELS[c.status], priority: c.priority
		}))
	})));
	const selectedId = $derived(page.url.searchParams.get('commission'));
	const selected = $derived(selectedId ? local.find((c) => c.id === selectedId) : undefined);
	const selectedProposal = $derived(selected ? proposalsFor(selected.id).at(-1) : undefined);
	const selectedPool = $derived(selected ? findPool(selected.capacityPoolId) : undefined);

	function move(cardId: string, from: string, to: string) {
		if (from === to) return;
		if (!canMove(from as never, to as never)) { pushToast('Transição de produção inválida.', 'danger'); return; }
		local = local.map((c) => (c.id === cardId ? { ...c, status: to as typeof c.status } : c));
		pushToast(`Estado alterado localmente: ${LABELS[from]} → ${LABELS[to]}. O protótipo não persiste no banco.`, 'success');
	}
</script>

<PageHeader title={m.board_title()} description={m.board_subtitle()}>
	<Button variant="primary">{m.action_new_commission()}</Button>
</PageHeader>

<div class="filters">
	<Search bind:value={query} label={m.action_search()} placeholder={m.action_search()} />
	<Select label={m.priority()} name="priority" bind:value={priority} options={[
		{ value: 'all', label: 'Todas' }, { value: 'urgent', label: 'Urgente' }, { value: 'high', label: 'Alta' },
		{ value: 'normal', label: 'Normal' }, { value: 'low', label: 'Baixa' }
	]} />
</div>

<p class="muted small note">Alternativa acessível ao drag-and-drop: cada cartão tem um seletor “Mover para…”. A interação por arrasto não é necessária.</p>

<Board {columns} onmove={move} regionLabel={m.board_region()} />

<div class="grid two-col">
	<Card title="Detalhe da comissão">
		{#if selected}
			<h3>{selected.code} · {selected.title}</h3>
			<p class="row"><StatusBadge status={selected.status} /> <span class="badge">Financeiro: {selected.ledger}</span> <span class="badge">Aceite: {selected.acceptance}</span></p>
			<p class="muted small">{findClient(selected.clientId)?.name} · {findService(selected.serviceId)?.title}</p>
			{#if selectedProposal}
				<p>Proposta v{selectedProposal.version} · <MoneyDisplay minor={selectedProposal.totalMinor} currency={selectedProposal.currency} /></p>
			{/if}
			{#if selectedPool}
				<CapacityIndicator capacity={selectedPool.capacity} reserved={selectedPool.reserved} />
			{/if}
			<p class="muted small">Produção, financeiro e aceite são estados separados. O quadro mostra apenas produção.</p>
		{:else}
			<EmptyState title="Nenhuma comissão selecionada" description="Use o link de uma comissão na tabela da visão geral ou mova um cartão para ver o detalhe." />
		{/if}
	</Card>
	<Card title="Resumo do quadro">
		<ul class="summary">
			{#each Object.entries(LABELS) as [id, label] (id)}
				<li><span>{label}</span><strong>{local.filter((c) => c.status === id).length}</strong></li>
			{/each}
		</ul>
	</Card>
</div>

<style>
	.filters { display: flex; gap: var(--dm-semantic-space-3); flex-wrap: wrap; margin-bottom: var(--dm-semantic-space-2); max-width: 640px; }
	.filters :global(.search), .filters :global(.field) { flex: 1 1 220px; margin-bottom: 0; }
	.note { margin: 0 0 var(--dm-semantic-space-3); }
	.summary { list-style: none; padding: 0; margin: 0; display: grid; gap: 0.35rem; }
	.summary li { display: flex; justify-content: space-between; border-bottom: 1px solid var(--dm-semantic-border); padding-bottom: 0.25rem; font-size: var(--dm-semantic-text-sm); }
	.badge { border: 1px solid var(--dm-semantic-border); border-radius: 999px; padding: 0.05rem 0.45rem; font-size: var(--dm-semantic-text-xs); }
</style>
