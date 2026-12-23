<script lang="ts">
	import { page } from '$app/state';
	import { m } from '#lib/paraglide/messages.js';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import Card from '#lib/components/Card.svelte';
	import DataTable from '#lib/components/DataTable.svelte';
	import Badge from '#lib/components/Badge.svelte';
	import { mulberry32 } from '#lib/data/fixtures.ts';

	const n = $derived(Math.min(10000, Math.max(0, Number(page.url.searchParams.get('n') ?? 100))));
	const rows = $derived.by(() => {
		const rand = mulberry32(20261221);
		return Array.from({ length: n }, (_, i) => ({
			id: `CO-${String(i + 1).padStart(5, '0')}`,
			client: `Cliente ${(i % 50) + 1}`,
			service: `Serviço ${(i % 8) + 1}`,
			status: ['draft', 'quoted', 'active', 'in_review', 'delivered'][i % 5],
			amount: `${(1000 + Math.floor(rand() * 9000)) / 100} BRL`
		}));
	});
	const columns = [
		{ key: 'id', label: 'ID' }, { key: 'client', label: 'Cliente' }, { key: 'service', label: 'Serviço' },
		{ key: 'status', label: 'Estado' }, { key: 'amount', label: 'Valor' }
	];
</script>

<PageHeader title="Laboratório de escala" description="Dataset determinístico para medir custo de renderização. Não é uma página do produto.">
	<Badge tone="warning">{m.simulated_badge()}</Badge>
</PageHeader>
<Card title={`${n} registros`}>
	<p class="small muted">Mesmo seed (20261221), cinco colunas, sem virtualização. A medição decide se virtualização é necessária.</p>
	<DataTable caption={`Tabela sintética com ${n} registros`} {columns} rows={rows} />
</Card>
