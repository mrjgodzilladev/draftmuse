<script lang="ts">
	import Badge from './Badge.svelte';
	let { status }: { status: string } = $props();
	const MAP: Record<string, { label: string; tone: 'default' | 'accent' | 'success' | 'warning' | 'danger' }> = {
		draft: { label: 'Rascunho', tone: 'default' }, quoted: { label: 'Orçada', tone: 'accent' },
		active: { label: 'Em produção', tone: 'accent' }, in_review: { label: 'Em revisão', tone: 'warning' },
		delivered: { label: 'Entregue', tone: 'success' }, closed: { label: 'Concluída', tone: 'success' },
		cancelled: { label: 'Cancelada', tone: 'danger' }, submitted: { label: 'Enviada', tone: 'accent' },
		triage: { label: 'Triagem', tone: 'warning' }, accepted: { label: 'Aceita', tone: 'success' },
		declined: { label: 'Recusada', tone: 'danger' }, withdrawn: { label: 'Retirada', tone: 'default' },
		held: { label: 'Reserva temporária', tone: 'warning' }, confirmed: { label: 'Confirmada', tone: 'success' },
		expired: { label: 'Expirada', tone: 'default' }, released: { label: 'Liberada', tone: 'default' },
		unpaid: { label: 'Não pago', tone: 'warning' }, deposit_paid: { label: 'Depósito pago', tone: 'accent' },
		paid: { label: 'Pago', tone: 'success' }, superseded: { label: 'Substituída', tone: 'default' }
	};
	const entry = $derived(MAP[status] ?? { label: status, tone: 'default' as const });
</script>

<Badge tone={entry.tone}>{entry.label}</Badge>
