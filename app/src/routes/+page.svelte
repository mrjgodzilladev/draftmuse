<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { commissions, capacityPools, services, requests, proposalVersions, datasetStats, findClient, findService } from '#lib/data/fixtures.ts';
	import { groupByCurrency } from '#lib/money.ts';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import Card from '#lib/components/Card.svelte';
	import Button from '#lib/components/Button.svelte';
	import DataTable from '#lib/components/DataTable.svelte';
	import CapacityIndicator from '#lib/components/CapacityIndicator.svelte';
	import MoneyDisplay from '#lib/components/MoneyDisplay.svelte';
	import StatusBadge from '#lib/components/StatusBadge.svelte';
	import Badge from '#lib/components/Badge.svelte';

	const active = commissions.filter((c) => c.status === 'active').length;
	const pending = requests.filter((r) => r.status === 'submitted' || r.status === 'triage').length;
	const pools = capacityPools.filter((p) => p.period === '2027-01').slice(0, 4);
	const totals = groupByCurrency(proposalVersions.filter((p) => p.accepted).map((p) => ({ minor: p.totalMinor, currency: p.currency })));
	const recent = commissions.slice(0, 6);
	const recentRows = recent.map((c) => ({ id: c.code, title: c.title, client: findClient(c.clientId)?.name ?? '—',
		service: findService(c.serviceId)?.title ?? '—', status: c.status, deadline: c.deadline }));
</script>

<PageHeader title={m.nav_overview()} description={m.app_tagline()}>
	<Button variant="primary">{m.action_new_commission()}</Button>
</PageHeader>

<div class="grid kpis">
	<Card><p class="label">Comissões ativas</p><p class="kpi">{active}</p><p class="muted small">de {commissions.length} no quadro</p></Card>
	<Card><p class="label">Solicitações pendentes</p><p class="kpi">{pending}</p><p class="muted small">{requests.length} recebidas</p></Card>
	<Card>
		<p class="label">Aceito por moeda</p>
		{#each [...totals] as [currency, minor] (currency)}<p class="kpi money"><MoneyDisplay {minor} {currency} /></p>{/each}
		<p class="muted small">{m.money_mixed_warning()}</p>
	</Card>
	<Card><p class="label">Dataset</p><p class="kpi">{datasetStats.commissions}</p><p class="muted small">seed {datasetStats.seed} · {datasetStats.files} arquivos sintéticos</p></Card>
</div>

<div class="grid two-col">
	<Card title={m.board_title()}>
		<DataTable caption={m.table_caption()}
			columns={[{ key: 'title', label: 'Comissão' }, { key: 'client', label: 'Cliente' }, { key: 'status', label: 'Estado' }, { key: 'deadline', label: 'Prazo' }]}
			rows={recentRows} rowHref={(r) => `/board?commission=${r.id}`} />
	</Card>
	<div class="stack">
		<Card title={m.capacity_label()}>
			{#each pools as pool (pool.id)}
				<div class="pool">
					<p class="small"><strong>{findService(pool.serviceId)?.title}</strong> <Badge>{pool.period}</Badge></p>
					<CapacityIndicator capacity={pool.capacity} reserved={pool.reserved} />
				</div>
			{/each}
		</Card>
		<Card title={m.nav_journeys()}>
			<ul class="links">
				<li><a href="/journeys">Jornadas A–H</a></li>
				<li><a href="/portal/demo-active">Portal do cliente (demo ativa)</a></li>
				<li><a href="/design">Design system e tokens</a></li>
				<li><a href="/design/components">Galeria de componentes</a></li>
			</ul>
		</Card>
	</div>
</div>

<style>
	.label { color: var(--dm-semantic-text-muted); font-size: var(--dm-semantic-text-xs); text-transform: uppercase; letter-spacing: 0.06em; margin: 0; }
	.kpi { font-size: var(--dm-semantic-text-kpi); font-weight: var(--dm-semantic-weight-bold); margin: 0.2rem 0; font-variant-numeric: tabular-nums; }
	.money { font-size: var(--dm-semantic-text-md); }
	.pool { margin-bottom: 0.8rem; }
	.pool p { margin: 0 0 0.3rem; }
	.links { margin: 0; padding-left: 1.1rem; }
	.links a { color: var(--dm-semantic-accent); display: inline-flex; align-items: center; min-height: 24px; }
</style>
