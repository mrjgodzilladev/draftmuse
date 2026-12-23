<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { services, capacityPools } from '#lib/data/fixtures.ts';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import Card from '#lib/components/Card.svelte';
	import MoneyDisplay from '#lib/components/MoneyDisplay.svelte';
	import CapacityIndicator from '#lib/components/CapacityIndicator.svelte';
	import Badge from '#lib/components/Badge.svelte';
	import Button from '#lib/components/Button.svelte';
	import { pushToast } from '#lib/stores/toasts.svelte.ts';
	import { hasCapacity, reserveSlot } from '#lib/domain/capacity.ts';

	let pools = $state(capacityPools.filter((p) => p.period === '2027-01').map((p) => ({ ...p })));
	const serviceRows = $derived(services.map((service) => ({ service, pool: pools.find((p) => p.serviceId === service.id) })));

	function reserve(serviceId: string) {
		const pool = pools.find((p) => p.serviceId === serviceId);
		if (!pool) return;
		if (!hasCapacity(pool)) {
			// The interface must not simulate success when the invariant says no.
			pushToast(m.capacity_conflict(), 'danger');
			return;
		}
		const next = reserveSlot(pool);
		if (!next) { pushToast(m.capacity_conflict(), 'danger'); return; }
		pools = pools.map((p) => (p.id === pool.id ? next : p));
		pushToast(`Reserva confirmada na demonstração (${next.reserved}/${next.capacity}). Nada foi gravado no banco.`, 'success');
	}
</script>

<PageHeader title={m.services_title()} description="Serviços, preços por moeda e capacidade. A interface respeita a invariante de concorrência da CD-GOV-002." />

<div class="grid three">
	{#each serviceRows as { service, pool } (service.id)}
		<Card as="article" title={service.title}>
			<p class="price"><MoneyDisplay minor={service.priceMinor} currency={service.currency} /></p>
			<p class="muted small">Prazo estimado: {service.turnaroundDays} dias</p>
			<p class="row"><Badge tone={service.active ? 'success' : 'warning'}>{service.active ? 'Ativo' : 'Pausado'}</Badge>
				<Badge>{service.currency}</Badge></p>
			{#if pool}
				<CapacityIndicator capacity={pool.capacity} reserved={pool.reserved} label={`Vagas · ${pool.period}`} />
				<div class="row actions">
					<Button variant="primary" size="sm" disabled={!service.active || !hasCapacity(pool)} onclick={() => reserve(service.id)}>Reservar vaga</Button>
					{#if !hasCapacity(pool)}<span class="full small">{m.status_capacity_full()}</span>{/if}
				</div>
			{/if}
		</Card>
	{/each}
</div>

<p class="muted small">A reserva é uma simulação em memória. Quando a capacidade está esgotada, a ação é recusada com mensagem de conflito, nunca com sucesso falso.</p>

<style>
	.grid.three { grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); }
	.price { font-size: var(--dm-semantic-text-lg); margin: 0 0 0.2rem; }
	.actions { margin-top: 0.5rem; }
	.full { color: var(--dm-semantic-danger); }
</style>
