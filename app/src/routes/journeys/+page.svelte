<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import Card from '#lib/components/Card.svelte';
	import Badge from '#lib/components/Badge.svelte';

	type Journey = { id: string; title: string; actor: string; steps: { label: string; href: string }[] };
	const journeys: Journey[] = [
		{ id: 'A', title: m.journey_a(), actor: 'Artista', steps: [
			{ label: 'Solicitação recebida', href: '/requests' }, { label: 'Triagem e aceite', href: '/requests' },
			{ label: 'Quadro', href: '/board' }, { label: 'Briefing', href: '/briefings/CO-001' }, { label: 'Proposta', href: '/proposals/CO-001' }] },
		{ id: 'B', title: m.journey_b(), actor: 'Cliente', steps: [
			{ label: 'Portal', href: '/portal/demo-active' }, { label: 'Ler proposta', href: '/portal/demo-active' }, { label: 'Aceitar', href: '/proposals/CO-001' }] },
		{ id: 'C', title: m.journey_c(), actor: 'Artista', steps: [
			{ label: 'Serviços e vagas', href: '/services' }, { label: 'Capacidade esgotada', href: '/services' }, { label: 'Reserva', href: '/services' }] },
		{ id: 'D', title: m.journey_d(), actor: 'Artista + cliente', steps: [
			{ label: 'Entregas', href: '/deliveries/CO-001' }, { label: 'Revisão', href: '/deliveries/CO-001' }, { label: 'Aprovação', href: '/deliveries/CO-001' }] },
		{ id: 'E', title: m.journey_e(), actor: 'Artista', steps: [
			{ label: 'Proposta aceita', href: '/proposals/CO-001' }, { label: 'Change order', href: '/proposals/CO-001' }] },
		{ id: 'F', title: m.journey_f(), actor: 'Artista', steps: [
			{ label: 'Backup', href: '/backup' }, { label: 'Verificação', href: '/backup' }, { label: 'Restauração demo', href: '/backup' }] },
		{ id: 'G', title: m.journey_g(), actor: 'Cliente', steps: [
			{ label: 'Portal ativo', href: '/portal/demo-active' }, { label: 'Expirado', href: '/portal/demo-expired' }, { label: 'Revogado', href: '/portal/demo-revoked' }] },
		{ id: 'H', title: m.journey_h(), actor: 'Qualquer', steps: [
			{ label: 'Erro de form', href: '/clients' }, { label: 'Estado de erro', href: '/deliveries/CO-999' }, { label: 'Recuperação', href: '/journeys' }] }
	];
</script>

<PageHeader title={m.journeys_title()} description="Oito jornadas navegáveis com dados sintéticos coerentes. Cada etapa abre a tela correspondente." />

<div class="grid three">
	{#each journeys as j (j.id)}
		<Card as="article" title={`${j.title}`}>
			<p class="row"><Badge tone="accent">{j.actor}</Badge><Badge>Jornada {j.id}</Badge></p>
			<ol class="steps">
				{#each j.steps as step, i (step.label)}
					<li><a href={step.href}>{step.label}</a>{#if i < j.steps.length - 1}<span aria-hidden="true">→</span>{/if}</li>
				{/each}
			</ol>
		</Card>
	{/each}
</div>

<style>
	.grid.three { grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); }
	.steps { list-style: none; padding: 0; margin: 0; display: grid; gap: 0.35rem; }
	.steps li { display: flex; gap: 0.4rem; align-items: baseline; font-size: var(--dm-semantic-text-sm); }
	.steps a { color: var(--dm-semantic-accent); }
	.steps span { color: var(--dm-semantic-text-muted); }
</style>
