<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { backups, clients, commissions, deliveries, proposalVersions } from '#lib/data/fixtures.ts';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import Card from '#lib/components/Card.svelte';
	import DataTable from '#lib/components/DataTable.svelte';
	import Button from '#lib/components/Button.svelte';
	import Badge from '#lib/components/Badge.svelte';
	import ConfirmationDialog from '#lib/components/ConfirmationDialog.svelte';
	import FileUpload from '#lib/components/FileUpload.svelte';
	import LoadingState from '#lib/components/LoadingState.svelte';
	import { pushToast } from '#lib/stores/toasts.svelte.ts';
	import { canRestore } from '#lib/domain/backup.ts';

	let confirmRestore = $state(false);
	let restoring = $state(false);
	let restoreResult = $state<'none' | 'success' | 'error'>('none');
	let exportResult = $state('');
	let restoreTargetId = $state(backups[0]?.id ?? '');
	const restoreTarget = $derived(backups.find((b) => b.id === restoreTargetId));
	const restoreAllowed = $derived(restoreTarget ? canRestore(restoreTarget, true) : false);

	const rows = backups.map((b) => ({ id: b.id, createdAt: b.createdAt, size: b.size, integrity: b.integrity, note: b.note }));

	function exportData() {
		const payload = { exportedAt: new Date().toISOString(), format: 'draftmuse-demo-v1', seed: 20261221,
			clients, commissions, proposals: proposalVersions.map((p) => ({ ...p, totalMinor: p.totalMinor.toString() })), deliveries: deliveries.map((d) => ({ id: d.id, files: d.files.map((f) => f.name) })) };
		const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
		const url = URL.createObjectURL(blob);
		const a = document.createElement('a');
		a.href = url; a.download = 'draftmuse-demo-export.json'; a.click();
		URL.revokeObjectURL(url);
		exportResult = m.export_ready();
		pushToast(m.export_ready(), 'success');
	}
	function verify(id: string) {
		const item = backups.find((b) => b.id === id);
		if (!item) return;
		if (item.integrity === 'ok') pushToast(`${id}: ${m.backup_integrity_ok()} (simulado)`, 'success');
		else pushToast(`${id}: ${m.backup_integrity_failed()}. Não restaurar.`, 'danger');
	}
	function fakeRestore() {
		restoring = true; restoreResult = 'none';
		setTimeout(() => { restoring = false; restoreResult = 'success'; pushToast('Restauração demonstrativa concluída. Nenhum dado foi apagado.', 'success'); }, 1200);
	}
	function onselect(file: File) {
		if (!file.name.endsWith('.json') && !file.name.endsWith('.zip')) return { ok: false, message: m.file_rejected({ reason: 'formato não suportado' }) };
		return { ok: true, message: `${file.name}: arquivo lido localmente. Nenhuma restauração foi executada.` };
	}
</script>

<PageHeader title={m.backup_title()} description="Exportação real do dataset no navegador; backup e restauração são demonstrações explícitas.">
	<Button variant="primary" onclick={exportData}>Exportar dados</Button>
</PageHeader>

{#if exportResult}<div class="ok" role="status">{exportResult}</div>{/if}

<div class="grid two-col">
	<Card title="Histórico de backups">
		<DataTable caption="Backups" columns={[{ key: 'id', label: 'ID' }, { key: 'createdAt', label: 'Data' }, { key: 'size', label: 'Tamanho' }, { key: 'integrity', label: 'Integridade' }, { key: 'note', label: 'Nota' }]} rows={rows} />
		<div class="row">
			{#each backups as b (b.id)}<Button size="sm" onclick={() => verify(b.id)}>Verificar {b.id}</Button>{/each}
		</div>
		<p class="muted small">“Verificado” é um estado simulado do dataset, não um hash recalculado de backup real.</p>
	</Card>

	<div class="stack">
		<Card title="Restauração">
			<p class="warn">{m.backup_restore_warning()}</p>
			{#if restoring}<LoadingState label="Restaurando (demonstração)…" rows={4} />
			{:else if restoreResult === 'success'}
				<div class="ok" role="status">Restauração demonstrativa concluída. Nenhuma escrita real ocorreu.</div>
			{:else}
				<label class="small">Backup alvo
					<select bind:value={restoreTargetId}>
						{#each backups as b (b.id)}<option value={b.id}>{b.id} · integridade {b.integrity}</option>{/each}
					</select>
				</label>
				<Button variant="danger" disabled={!restoreAllowed} onclick={() => (confirmRestore = true)}>Restaurar demonstrativamente</Button>
				{#if !restoreAllowed}<p class="small warn">Backup não verificado não pode ser restaurado.</p>{/if}
			{/if}
			<p class="muted small">{m.restore_demo_only()}</p>
		</Card>
		<Card title="Importar backup">
			<FileUpload label="Arquivo de backup" accept="application/json,application/zip" onselect={onselect} hint="Apenas leitura local no protótipo." />
		</Card>
		<Card title="Portabilidade">
			<p class="small">A exportação inclui clientes, comissões, propostas (valores como string decimal de unidades mínimas) e nomes de arquivos. Nenhum token de portal é incluído.</p>
			<p class="row"><Badge tone="success">Sem tokens</Badge><Badge tone="success">Sem dados reais</Badge><Badge tone="warning">Sem restauração destrutiva</Badge></p>
		</Card>
	</div>
</div>

<ConfirmationDialog bind:open={confirmRestore} title="Confirmar restauração demonstrativa" danger
	body="Esta é uma simulação: nenhum dado real é apagado ou sobrescrito. Continuar?"
	confirmLabel="Restaurar (demo)" onconfirming={async () => { fakeRestore(); }} />

<style>
	.warn { color: var(--dm-semantic-warning); font-size: var(--dm-semantic-text-sm); }
	.ok { color: var(--dm-semantic-success); font-size: var(--dm-semantic-text-sm); margin-bottom: var(--dm-semantic-space-3); }
</style>
