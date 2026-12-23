<script lang="ts">
	import { page } from '$app/state';
	import { m } from '#lib/paraglide/messages.js';
	import { findCommission, deliveriesFor, revisionsFor } from '#lib/data/fixtures.ts';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import Breadcrumb from '#lib/components/Breadcrumb.svelte';
	import Card from '#lib/components/Card.svelte';
	import Badge from '#lib/components/Badge.svelte';
	import Timeline from '#lib/components/Timeline.svelte';
	import DataTable from '#lib/components/DataTable.svelte';
	import FileUpload from '#lib/components/FileUpload.svelte';
	import Button from '#lib/components/Button.svelte';
	import ConfirmationDialog from '#lib/components/ConfirmationDialog.svelte';
	import ErrorState from '#lib/components/ErrorState.svelte';
	import { pushToast } from '#lib/stores/toasts.svelte.ts';
	import { canRequestRevision, revisionsLeft } from '#lib/domain/revisions.ts';

	const commission = $derived(findCommission(page.params.id ?? ''));
	const deliveries = $derived(commission ? deliveriesFor(commission.id) : []);
	const revisions = $derived(commission ? revisionsFor(commission.id) : []);
	let revisionsUsed = $state(findCommission(page.params.id ?? '')?.revisionsUsed ?? 0);
	let approved = $state(false);
	let confirmApprove = $state(false);

	const files = $derived(deliveries.flatMap((d) => d.files.map((f) => ({ ...f, delivery: d.version,
		status: f.rejected ? `rejeitado: ${f.rejected}` : 'aceito' }))));
	const timeline = $derived(deliveries.map((d) => ({ id: d.id, title: `Entrega v${d.version}`, time: d.createdAt,
		description: d.note, status: d.approved ? 'aprovada' : 'aguardando' })));

	function onselect(file: File) {
		if (file.type === 'application/x-msdownload') return { ok: false, message: 'Tipo não permitido. Nenhuma entrega foi confirmada.' };
		return { ok: true, message: `${file.name} validado localmente. Nenhum upload real foi executado.` };
	}
</script>

{#if commission}
	<Breadcrumb items={[{ label: 'Quadro', href: '/board' }, { label: commission.code }]} />
	<PageHeader title="{m.deliveries_title()} · {commission.code}" description={commission.title}>
		<Button variant="primary" onclick={() => (confirmApprove = true)} disabled={approved}>{approved ? 'Aprovada' : m.approve_delivery()}</Button>
	</PageHeader>
	<div class="grid two-col">
		<Card title="Entregas">
			<Timeline items={timeline} />
			<h3>Arquivos</h3>
			<DataTable caption="Arquivos de entrega" columns={[{ key: 'name', label: 'Arquivo' }, { key: 'mime', label: 'Tipo' }, { key: 'size', label: 'Bytes' }, { key: 'delivery', label: 'Entrega' }, { key: 'status', label: 'Estado' }]} rows={files} />
			<p class="muted small">Arquivos privados: no produto, o download exige autorização. O protótipo não serve arquivos reais.</p>
			<FileUpload label="Nova versão de entrega" hint={m.upload_hint()} onselect={onselect} />
		</Card>
		<div class="stack">
			<Card title="Revisões">
				<p>{m.revision_limit({ included: commission.revisionsIncluded, used: revisionsUsed })} · restantes: {revisionsLeft(commission.revisionsIncluded, revisionsUsed)}</p>
				<p class="row"><Badge tone={!canRequestRevision(commission.revisionsIncluded, revisionsUsed) ? 'danger' : 'success'}>
					{!canRequestRevision(commission.revisionsIncluded, revisionsUsed) ? 'Limite atingido' : 'Revisões disponíveis'}</Badge></p>
				<Button size="sm" disabled={!canRequestRevision(commission.revisionsIncluded, revisionsUsed)}
					onclick={() => { revisionsUsed += 1; pushToast('Revisão solicitada na demonstração.', 'success'); }}>{m.revision_request()}</Button>
				{#if !canRequestRevision(commission.revisionsIncluded, revisionsUsed)}<p class="small warn">Excedente exige change order (nova versão de proposta).</p>{/if}
				<ul class="revisions">
					{#each revisions as r (r.id)}<li><strong>{r.id}</strong> · {r.status} · {r.note}</li>{/each}
				</ul>
			</Card>
			<Card title="Estados de upload">
				<Badge tone="success">Sucesso</Badge> <Badge tone="danger">Falha</Badge> <Badge tone="warning">Em processamento</Badge> <Badge>Rejeitado</Badge>
				<p class="muted small">Nenhum estado confirma entrega sem persistência verificada.</p>
			</Card>
		</div>
	</div>
	<ConfirmationDialog bind:open={confirmApprove} title={m.approve_delivery()} body="A aprovação registra a versão vista. O protótipo apenas altera estado em memória."
		confirmLabel="Aprovar" onconfirm={() => { approved = true; pushToast('Entrega aprovada na demonstração.', 'success'); }} />
{:else}
	<ErrorState title="Entrega indisponível" message="A comissão não existe no dataset sintético." />
{/if}

<style>
	.revisions { padding-left: 1.1rem; font-size: var(--dm-semantic-text-xs); }
	.warn { color: var(--dm-semantic-warning); }
</style>
