<script lang="ts">
	import { page } from '$app/state';
	import { findClient, commissionsForClient, findService } from '#lib/data/fixtures.ts';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import Breadcrumb from '#lib/components/Breadcrumb.svelte';
	import Card from '#lib/components/Card.svelte';
	import Button from '#lib/components/Button.svelte';
	import DataTable from '#lib/components/DataTable.svelte';
	import Timeline from '#lib/components/Timeline.svelte';
	import StatusBadge from '#lib/components/StatusBadge.svelte';
	import ConfirmationDialog from '#lib/components/ConfirmationDialog.svelte';
	import { pushToast } from '#lib/stores/toasts.svelte.ts';

	const client = $derived(findClient(page.params.id ?? ''));
	const commissions = $derived(client ? commissionsForClient(client.id) : []);
	let confirmArchive = $state(false);
	let archived = $state(false);

	const rows = $derived(commissions.map((c) => ({ id: c.code, title: c.title, service: findService(c.serviceId)?.title ?? '—', status: c.status, deadline: c.deadline })));
	const history = $derived([
		{ id: 'h1', title: 'Cliente criado', time: client?.since ?? '—', description: 'Registro sintético.' },
		...commissions.slice(0, 4).map((c) => ({ id: c.id, title: `Comissão ${c.code}`, time: c.updatedAt, description: c.title }))
	]);
</script>

{#if client}
	<Breadcrumb items={[{ label: 'Clientes', href: '/clients' }, { label: client.name }]} />
	<PageHeader title={client.name} description={`${client.email} · cliente desde ${client.since}`}>
		<Button variant="danger" onclick={() => (confirmArchive = true)} disabled={archived}>{archived ? 'Arquivado' : 'Arquivar cliente'}</Button>
	</PageHeader>
	<div class="grid two-col">
		<Card title="Comissões relacionadas">
			<DataTable caption="Comissões do cliente" columns={[{ key: 'title', label: 'Comissão' }, { key: 'service', label: 'Serviço' }, { key: 'status', label: 'Estado' }, { key: 'deadline', label: 'Prazo' }]} rows={rows} />
		</Card>
		<div class="stack">
			<Card title="Perfil">
				<p><strong>E-mail:</strong> {client.email}</p>
				<p><strong>Nota privada:</strong> {client.note || 'Nenhuma.'}</p>
				<p><StatusBadge status={archived ? 'expired' : 'confirmed'} /> {archived ? 'Arquivado (somente leitura)' : 'Ativo'}</p>
				<p class="muted small">Notas privadas nunca aparecem no portal do cliente.</p>
			</Card>
			<Card title="Histórico"><Timeline items={history} /></Card>
		</div>
	</div>
	<ConfirmationDialog bind:open={confirmArchive} title="Arquivar cliente" danger
		body="O cliente fica somente leitura. Comissões existentes não são apagadas. Esta é uma demonstração em memória."
		confirmLabel="Arquivar" onconfirm={() => { archived = true; pushToast('Cliente arquivado na demonstração.', 'success'); }} />
{:else}
	<PageHeader title="Cliente não encontrado" description="O identificador não corresponde a nenhum cliente sintético." />
	<Button href="/clients">Voltar aos clientes</Button>
{/if}
