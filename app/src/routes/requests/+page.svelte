<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { requests, findClient, findService } from '#lib/data/fixtures.ts';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import Card from '#lib/components/Card.svelte';
	import DataTable from '#lib/components/DataTable.svelte';
	import Button from '#lib/components/Button.svelte';
	import StatusBadge from '#lib/components/StatusBadge.svelte';
	import DropdownMenu from '#lib/components/DropdownMenu.svelte';
	import Badge from '#lib/components/Badge.svelte';
	import { pushToast } from '#lib/stores/toasts.svelte.ts';

	let local = $state(requests.map((r) => ({ ...r, duplicate: r.id === 'RQ-006' })));
	const rows = $derived(local.map((r) => ({ id: r.id, client: findClient(r.clientId)?.name ?? '—', service: findService(r.serviceId)?.title ?? '—',
		source: r.source, status: r.status, created: r.createdAt, flags: r.incomplete ? 'incompleta' : r.duplicate ? 'possível duplicata' : '' })));
	function setStatus(id: string, status: string) {
		local = local.map((r) => (r.id === id ? { ...r, status: status as typeof r.status } : r));
		pushToast(`Solicitação ${id}: ${status} (demonstração em memória).`, 'success');
	}
</script>

<PageHeader title={m.requests_title()} description="Triagem, aceitação, recusa e conversão. Nenhuma solicitação é persistida neste protótipo.">
	<Button variant="primary">Nova solicitação manual</Button>
</PageHeader>

<Card>
	<DataTable caption="Solicitações" columns={[{ key: 'id', label: 'ID' }, { key: 'client', label: 'Cliente' }, { key: 'service', label: 'Serviço' },
		{ key: 'source', label: 'Canal' }, { key: 'status', label: 'Estado' }, { key: 'created', label: 'Recebida' }, { key: 'flags', label: 'Alertas' }]} rows={rows} />
</Card>

<div class="grid three">
	{#each local as r (r.id)}
		<Card as="article" title={`${r.id} · ${findClient(r.clientId)?.name}`}>
			<p class="row"><StatusBadge status={r.status} /> <Badge>{r.source}</Badge>{#if r.incomplete}<Badge tone="warning">Incompleta</Badge>{/if}{#if r.duplicate}<Badge tone="danger">Possível duplicata</Badge>{/if}</p>
			<p class="muted small">{findService(r.serviceId)?.title} · {r.createdAt}</p>
			{#if r.incomplete}<p class="warn small" role="status">Faltam referências e prazo desejado. Pedir complemento antes de aceitar.</p>{/if}
			{#if r.duplicate}<p class="warn small" role="status">Mesma cliente e serviço de RQ-001 em menos de 24h. Confirmar antes de converter.</p>{/if}
			<div class="row">
				<Button size="sm" variant="primary" onclick={() => setStatus(r.id, 'accepted')} disabled={r.incomplete}>Aceitar</Button>
				<Button size="sm" onclick={() => setStatus(r.id, 'triage')}>Triagem</Button>
				<DropdownMenu label="Mais" items={[{ label: 'Recusar', onclick: () => setStatus(r.id, 'declined'), danger: true },
					{ label: 'Converter em comissão', onclick: () => setStatus(r.id, 'accepted') }, { label: 'Marcar expirada', onclick: () => setStatus(r.id, 'withdrawn') }]} />
			</div>
		</Card>
	{/each}
</div>

<style>
	.grid.three { grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); }
	.warn { color: var(--dm-semantic-warning); margin: 0 0 0.5rem; }
</style>
