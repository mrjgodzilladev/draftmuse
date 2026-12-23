<script lang="ts">
	import { page } from '$app/state';
	import { m } from '#lib/paraglide/messages.js';
	import { findPortalGrant, findClient, findCommission, proposalsFor, deliveriesFor } from '#lib/data/fixtures.ts';
	import Logo from '#lib/brand/Logo.svelte';
	import Badge from '#lib/components/Badge.svelte';
	import MoneyDisplay from '#lib/components/MoneyDisplay.svelte';
	import { portalAccess, canApprove } from '#lib/domain/portal.ts';
	import ErrorState from '#lib/components/ErrorState.svelte';
	import Timeline from '#lib/components/Timeline.svelte';
	import { initials } from '#lib/format.ts';

	let { data }: { data: Record<string, unknown> } = $props();
	const variant = $derived((data.variant as string) ?? 'd1');
	const grant = $derived(findPortalGrant(page.params.grant ?? ''));
	const client = $derived(grant ? findClient(grant.clientId) : undefined);
	const commission = $derived(grant ? findCommission(grant.commissionId) : undefined);
	const proposal = $derived(commission ? proposalsFor(commission.id).at(-1) : undefined);
	const deliveries = $derived(commission ? deliveriesFor(commission.id) : []);
	const steps = ['submitted', 'triage', 'active', 'in_review', 'delivered', 'closed'];
	const currentStep = $derived(commission ? Math.max(0, steps.indexOf(commission.status)) : 0);
	const access = $derived(portalAccess(grant));
	const approveAllowed = $derived(canApprove(grant));
</script>

<svelte:head><title>{m.portal_title()} · Draftmuse</title></svelte:head>

<div class="portal" data-variant={variant}>
	<header>
		<Logo variant="combined" size={28} />
		<span class="row" style="gap:.4rem">
			{#if client}<span class="client-chip" aria-hidden="true">{initials(client.name)}</span>{/if}
			{#if access === 'active'}<Badge>{approveAllowed ? 'Aprovação disponível' : m.portal_read_only()}</Badge>{/if}
		</span>
	</header>

	{#if access === 'unavailable' || !grant || !client || !commission}
		<main id="main">
			<ErrorState title={m.portal_unavailable()} message="Este link não corresponde a nenhum acesso. Nada é revelado sobre outros clientes." />
		</main>
	{:else if access === 'expired'}
		<main id="main"><ErrorState title={m.portal_expired()} message="Peça um novo link ao artista. Nenhum dado é exibido." /></main>
	{:else if access === 'revoked'}
		<main id="main"><ErrorState title={m.portal_revoked()} message="O artista encerrou este acesso. Nenhum dado é exibido." /></main>
	{:else}
		<main id="main">
			<section class="hero">
				<p class="eyebrow">Draftmuse · Portal do cliente</p>
				<h1>{m.portal_greeting({ name: client.name })}</h1>
				<p class="muted">{commission.title} · {commission.code}</p>
			</section>

			<section class="card" aria-labelledby="progress-title">
				<h2 id="progress-title">{m.portal_progress()}</h2>
				<ol class="steps">
					{#each steps as step, i (step)}
						<li data-done={i < currentStep} data-current={i === currentStep} aria-current={i === currentStep ? 'step' : undefined}>{step}</li>
					{/each}
				</ol>
				<p class="small muted">{m.step_of({ current: currentStep + 1, total: steps.length })}</p>
			</section>

			{#if proposal}
				<section class="card" aria-labelledby="proposal-title">
					<h2 id="proposal-title">{m.proposal_title()} · v{proposal.version}</h2>
					<p class="total"><MoneyDisplay minor={proposal.totalMinor} currency={proposal.currency} /></p>
					<p>{proposal.scope}</p>
					<p class="small muted">Prazo: {proposal.deadline} · revisões: {proposal.revisions}</p>
					{#if proposal.accepted}<Badge tone="success">Aceita</Badge>{:else}<Badge tone="warning">Aguardando seu aceite</Badge>{/if}
				</section>
			{/if}

			<section class="card" aria-labelledby="deliveries-title">
				<h2 id="deliveries-title">{m.portal_deliveries()}</h2>
				{#if deliveries.length}
					<Timeline items={deliveries.map((d) => ({ id: d.id, title: `Entrega v${d.version}`, time: d.createdAt,
						description: d.note, status: d.approved ? 'aprovada' : 'em revisão' }))} />
					<ul class="files">
						{#each deliveries.flatMap((d) => d.files) as file (file.id)}
							<li><span class="mono">{file.name}</span> <span class="muted small">{Math.round(file.size / 1024)} KiB</span>
								<button type="button" disabled title="Download real exige backend autorizado">Baixar</button></li>
						{/each}
					</ul>
				{:else}
					<p class="muted">Nenhuma entrega disponível ainda.</p>
				{/if}
				<p class="small muted">{m.portal_revisions_left({ count: Math.max(0, commission.revisionsIncluded - commission.revisionsUsed) })}</p>
			</section>
		</main>
	{/if}
</div>

<style>
	.portal { min-height: 100vh; padding: 1rem; }
	header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.2rem; }
	.client-chip { width: 30px; height: 30px; border-radius: 50%; display: inline-grid; place-items: center; background: var(--dm-semantic-accent); color: var(--dm-semantic-accent-contrast); font-size: 11px; font-weight: 700; }
	.hero { padding: 1.2rem 0 0.4rem; }
	.eyebrow { text-transform: uppercase; letter-spacing: 0.08em; font-size: 11px; color: var(--dm-semantic-accent); margin: 0 0 0.3rem; }
	main { width: min(760px, 100%); margin-inline: auto; display: grid; gap: 1rem; }
	h1 { font-size: var(--dm-semantic-text-xl); margin-bottom: 0; }
	h2 { font-size: var(--dm-semantic-text-lg); margin: 0 0 0.5rem; }
	.card { background: var(--dm-semantic-surface); border: 1px solid var(--dm-semantic-border); border-radius: var(--dm-semantic-radius-xl); padding: 1rem; }
	.steps { display: flex; flex-wrap: wrap; gap: 0.35rem; list-style: none; padding: 0; counter-reset: step; }
	.steps li { font-size: var(--dm-semantic-text-xs); padding: 0.25rem 0.5rem; border-radius: 999px; border: 1px solid var(--dm-semantic-border); color: var(--dm-semantic-text-muted); }
	.steps li[data-done='true'] { border-color: var(--dm-semantic-success); color: var(--dm-semantic-success); }
	.steps li[data-current='true'] { border-color: var(--dm-semantic-accent); color: var(--dm-semantic-accent); font-weight: 700; }
	.total { font-size: var(--dm-semantic-text-lg); font-weight: 700; }
	.files { list-style: none; padding: 0; display: grid; gap: 0.4rem; }
	.files li { display: flex; gap: 0.5rem; align-items: center; justify-content: space-between; border: 1px solid var(--dm-semantic-border); border-radius: 8px; padding: 0.4rem 0.5rem; flex-wrap: wrap; }
	.files button { border: 1px solid var(--dm-semantic-border); background: transparent; color: var(--dm-semantic-text-muted); border-radius: 6px; min-height: 32px; }
</style>
