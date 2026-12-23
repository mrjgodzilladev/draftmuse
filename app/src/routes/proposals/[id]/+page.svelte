<script lang="ts">
	import { page } from '$app/state';
	import { m } from '#lib/paraglide/messages.js';
	import { findCommission, findClient, proposalsFor } from '#lib/data/fixtures.ts';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import Breadcrumb from '#lib/components/Breadcrumb.svelte';
	import Card from '#lib/components/Card.svelte';
	import Tabs from '#lib/components/Tabs.svelte';
	import MoneyDisplay from '#lib/components/MoneyDisplay.svelte';
	import Badge from '#lib/components/Badge.svelte';
	import Button from '#lib/components/Button.svelte';
	import EmptyState from '#lib/components/EmptyState.svelte';
	import ErrorState from '#lib/components/ErrorState.svelte';
	import { pushToast } from '#lib/stores/toasts.svelte.ts';
	import { isAcceptable, acceptVersion } from '#lib/domain/proposals.ts';

	const commission = $derived(findCommission(page.params.id ?? ''));
	let versions = $state(proposalsFor(page.params.id ?? ''));
	let active = $state(String(proposalsFor(page.params.id ?? '').at(-1)?.version ?? 1));
	const current = $derived(versions.find((v) => String(v.version) === active) ?? versions.at(-1));
	const latest = $derived(versions.at(-1));
	const accepted = $derived(versions.find((v) => v.accepted));
	const comparison = $derived(versions.length >= 2 ? [versions.at(-2), versions.at(-1)] : []);

	function accept() {
		if (!current || !isAcceptable(current)) return;
		versions = acceptVersion(versions, current.id);
		pushToast('Proposta aceita na demonstração. Snapshot imutável simulado.', 'success');
	}
	function changeOrder() {
		if (!accepted) return;
		const nextVersion = Math.max(...versions.map((v) => v.version)) + 1;
		versions = [...versions, { ...accepted, id: `PV-CO-${nextVersion}`, version: nextVersion, totalMinor: accepted.totalMinor + 5000n,
			scope: `${accepted.scope} + personagem extra`, accepted: false, superseded: false, createdAt: '2026-12-21' }];
		active = String(nextVersion);
		pushToast('Change order criado como nova versão. A proposta aceita permanece intacta.', 'success');
	}
</script>

{#if commission}
	<Breadcrumb items={[{ label: 'Quadro', href: '/board' }, { label: commission.code }]} />
	<PageHeader title="{m.proposal_title()} · {commission.code}" description={`${findClient(commission.clientId)?.name} · ${commission.title}`}>
		{#if accepted}<Button onclick={changeOrder}>{m.change_order()}</Button>{/if}
		<Button variant="primary" onclick={accept} disabled={!current || !isAcceptable(current)}>{m.accept_proposal()}</Button>
	</PageHeader>

	{#if accepted}
		<div class="immutable" role="status">
			<strong>{m.proposal_immutable()}</strong>
			<span class="small">Versão aceita: v{accepted.version} · hash {accepted.contentHash.slice(0, 12)}…</span>
		</div>
	{/if}

	{#if versions.length === 0}
		<EmptyState title="Nenhuma proposta" description="Crie a primeira versão a partir do briefing." />
	{:else}
		<Tabs items={versions.map((v) => ({ id: String(v.version), label: `v${v.version}${v.accepted ? ' · aceita' : v.superseded ? ' · substituída' : ''}` }))} bind:active />
		<div class="grid two-col">
			<Card title={`Versão ${current?.version ?? '—'}`}>
				<p class="row">
					{#if current?.accepted}<Badge tone="success">Aceita</Badge>{:else if current?.superseded}<Badge>Substituída</Badge>{:else}<Badge tone="accent">Atual</Badge>{/if}
					<Badge>{current?.currency}</Badge>
				</p>
				<p class="total"><MoneyDisplay minor={current?.totalMinor ?? 0n} currency={current?.currency ?? 'BRL'} /></p>
				<p><strong>Escopo:</strong> {current?.scope}</p>
				<p><strong>Prazo:</strong> {current?.deadline}</p>
				<p><strong>Revisões:</strong> {m.revision_limit({ included: current?.revisions ?? 0, used: 0 })}</p>
				<p class="muted small">Hash de conteúdo: <span class="mono">{current?.contentHash.slice(0, 24)}…</span></p>
				{#if current?.superseded}
					<div class="stale" role="alert">{m.stale_proposal()}</div>
				{/if}
				{#if current?.accepted}
					<p class="small">Acceptance is append-only: editing this version is impossible by design (trigger + route).</p>
				{/if}
			</Card>
			<Card title={m.compare_versions()}>
				{#if comparison.length === 2}
					<table class="compare">
						<thead><tr><th>Campo</th><th>v{comparison[0]?.version}</th><th>v{comparison[1]?.version}</th></tr></thead>
						<tbody>
							<tr><td>Valor</td><td><MoneyDisplay minor={comparison[0]?.totalMinor ?? 0n} currency={comparison[0]?.currency ?? 'BRL'} /></td><td><MoneyDisplay minor={comparison[1]?.totalMinor ?? 0n} currency={comparison[1]?.currency ?? 'BRL'} /></td></tr>
							<tr><td>Revisões</td><td>{comparison[0]?.revisions}</td><td>{comparison[1]?.revisions}</td></tr>
							<tr><td>Prazo</td><td>{comparison[0]?.deadline}</td><td>{comparison[1]?.deadline}</td></tr>
							<tr><td>Escopo</td><td>{comparison[0]?.scope}</td><td>{comparison[1]?.scope}</td></tr>
						</tbody>
					</table>
				{:else}
					<EmptyState title="Sem versões para comparar" description="A comparação exige ao menos duas versões." />
				{/if}
			</Card>
		</div>
		<Card title="Estados da proposta">
			<div class="row states">
				<Badge tone="warning">Aguardando cliente</Badge><Badge tone="success">Aceita</Badge><Badge>Recusada</Badge><Badge>Expirada</Badge>
			</div>
			<p class="muted small">Uma proposta aceita nunca parece editável: o botão de aceite desaparece e alterações passam por change order.</p>
		</Card>
	{/if}
{:else}
	<ErrorState title="Proposta indisponível" message="A comissão não existe no dataset sintético." />
{/if}

<style>
	.immutable { border: 1px solid var(--dm-semantic-success); border-left-width: 4px; padding: 0.6rem 0.8rem; border-radius: 8px; margin-bottom: var(--dm-semantic-space-4); display: grid; gap: 0.2rem; }
	.stale { border: 1px solid var(--dm-semantic-warning); padding: 0.5rem; border-radius: 8px; font-size: var(--dm-semantic-text-sm); }
	.total { font-size: var(--dm-semantic-text-xl); font-weight: 700; }
	.compare { width: 100%; border-collapse: collapse; font-size: var(--dm-semantic-text-xs); }
	.compare th, .compare td { text-align: left; border-bottom: 1px solid var(--dm-semantic-border); padding: 0.4rem; vertical-align: top; }
</style>
