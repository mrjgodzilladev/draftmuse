<script lang="ts">
	import { enhance } from '$app/forms';
	import Badge from '#lib/components/Badge.svelte';
	import Button from '#lib/components/Button.svelte';
	import CapacityIndicator from '#lib/components/CapacityIndicator.svelte';
	import EmptyState from '#lib/components/EmptyState.svelte';
	import ErrorState from '#lib/components/ErrorState.svelte';
	import LoadingState from '#lib/components/LoadingState.svelte';

	let { data, form } = $props();
	let busy = $state<string | null>(null);
	const feedbackId = 'flow-feedback';

	function focusFeedback() {
		const el = document.getElementById(feedbackId);
		el?.focus();
	}
	function submitting(name: string) {
		busy = name;
		return async ({ update }: { update: () => Promise<void> }) => {
			await update();
			busy = null;
			focusFeedback();
		};
	}
	const dateTime = (iso: string) => new Date(iso).toLocaleString('pt-BR');
</script>

<svelte:head><title>Fluxo protegido · Draftmuse (experimental)</title></svelte:head>

{#if !data.user}
	<section class="panel" aria-labelledby="signin-title">
		<h1 id="signin-title">Entrar com identidade sintética</h1>
		<p class="muted">Contas descartáveis do laboratório. Nenhuma senha é necessária: o provedor de identidade de teste só existe neste ambiente.</p>
		{#if form?.signInError}<p class="error" role="alert">{form.signInError}</p>{/if}
		<div class="identities">
			{#each data.identities as identity (identity.email)}
				<div class="identity">
					<strong>{identity.label}</strong>
					<span class="muted">{identity.email}</span>
					<form method="POST" action="?/signIn" use:enhance={() => { busy = identity.email; return submitting(identity.email); }}>
						<input type="hidden" name="email" value={identity.email} />
						<Button type="submit" variant="primary" label={busy === identity.email ? 'Entrando…' : 'Entrar como esta identidade'} loading={busy === identity.email} />
					</form>
				</div>
			{/each}
		</div>
	</section>
{:else}
	<header class="topbar">
		<div>
			<h1>Fluxo de reserva de capacidade</h1>
			<p class="muted">Sessão experimental de <strong>{data.user.email}</strong> · papel de sessão: {data.user.role}</p>
		</div>
		<form method="POST" action="?/signOut" use:enhance={() => submitting('signOut')}>
			<Button type="submit" label="Sair" />
		</form>
	</header>

	{#if !data.workspaces.length}
		<div class="panel"><EmptyState title="Nenhum workspace" description="Esta identidade não participa de nenhum workspace." /></div>
	{:else}
		<nav class="selector" aria-label="Workspace e período">
			<div class="group">
				<span class="label">Workspace</span>
				{#each data.workspaces as ws (ws.id)}
					<a href="?workspace={ws.id}" aria-current={data.selectedWorkspace === ws.id ? 'page' : undefined} class="chip">{ws.name} <span class="muted">({ws.role}{ws.archived ? ' · arquivado' : ''})</span></a>
				{/each}
			</div>
			{#if data.pools.length}
				<div class="group">
					<span class="label">Período</span>
					{#each data.pools as pool (pool.id)}
						<a href="?workspace={data.selectedWorkspace}&pool={pool.id}" aria-current={data.selectedPool === pool.id ? 'page' : undefined} class="chip">{pool.period} · {pool.service}</a>
					{/each}
				</div>
			{/if}
		</nav>

		{#if !data.pools.length}
			<div class="panel"><EmptyState title="Sem capacidade neste workspace" description="Nenhum período de capacidade está configurado, ou seu papel não permite lê-lo." /></div>
		{:else}
			<div class="grid">
				<section class="panel" aria-labelledby="capacity-title">
					<h2 id="capacity-title">Capacidade do período</h2>
					{#if data.capacity?.ok}
						<CapacityIndicator capacity={data.capacity.data.capacity} reserved={data.capacity.data.reserved} label={`${data.pools.find((p) => p.id === data.selectedPool)?.period ?? ''} · ${data.pools.find((p) => p.id === data.selectedPool)?.service ?? ''}`} />
						<p class="muted small">Disponível: <strong>{data.capacity.data.available}</strong> de {data.capacity.data.capacity} · versão da linha {data.capacity.data.version}</p>
					{:else if data.capacity}
						<ErrorState title={`${data.capacity.status} · ${data.capacity.code}`} message={data.capacity.message} />
					{:else}
						<LoadingState rows={2} />
					{/if}
				</section>

				<section class="panel" aria-labelledby="reserve-title">
					<h2 id="reserve-title">Nova reserva</h2>
					<p class="muted small">A autorização e a validação acontecem no servidor. A confirmação abaixo é lida do PostgreSQL.</p>
					<form method="POST" action="?/reserve" use:enhance={() => { busy = 'reserve'; return submitting('reserve'); }}>
						<input type="hidden" name="workspaceId" value={data.selectedWorkspace} />
						<input type="hidden" name="capacityPoolId" value={data.selectedPool} />
						<input type="hidden" name="commissionId" value={data.pools.find((p) => p.id === data.selectedPool)?.commissionId ?? ''} />
						<label class="field">
							<span>Chave da operação</span>
							<input name="requestId" value={form?.values?.requestId ?? data.suggestedRequestId} required maxlength="200" />
							<small class="muted">Reutilize a mesma chave para testar duplicidade ou conflito.</small>
						</label>
						<label class="field">
							<span>Briefing</span>
							<textarea name="brief" rows="2" maxlength="500" placeholder="Resumo sintético do pedido">{form?.values?.brief ?? ''}</textarea>
						</label>
						<Button type="submit" variant="primary" label={busy === 'reserve' ? 'Reservando…' : 'Reservar vaga'} loading={busy === 'reserve'} />
					</form>
				</section>
			</div>

			<div id={feedbackId} tabindex="-1" class="feedback">
				{#if form?.reserveError}
					<div class="error" role="alert">
						<strong>{form.reserveCode} · não foi possível reservar</strong>
						<p>{form.reserveError}</p>
						<p class="muted small">Os campos foram preservados. Ajuste e tente novamente; nada foi gravado parcialmente.</p>
					</div>
				{:else if form?.reserveResult}
					<div class="ok" role="status">
						<strong>{form.reserveResult.outcome === 'created' ? 'Reserva confirmada' : 'Operação já existia (idempotente)'}</strong>
						<p>Reserva #{form.reserveResult.reservation.id} · {form.reserveResult.reservation.status} · chave <code>{form.reserveResult.reservation.requestId}</code></p>
						<p>Persistido: {form.reserveResult.capacity.reserved}/{form.reserveResult.capacity.capacity} (disponível {form.reserveResult.capacity.available}).</p>
					</div>
				{/if}
			</div>

			<section class="panel" aria-labelledby="list-title">
				<h2 id="list-title">Reservas persistidas deste período</h2>
				{#if data.reservations?.ok && data.reservations.data.length}
					<div class="table-wrap">
					<table>
						<caption class="muted small">Leitura autorizada direto do banco experimental.</caption>
						<thead><tr><th scope="col">#</th><th scope="col">Status</th><th scope="col">Chave</th><th scope="col">Hash do payload</th><th scope="col">Criada</th></tr></thead>
						<tbody>
							{#each data.reservations.data as r (r.id)}
								<tr><td>{r.id}</td><td>{r.status}</td><td><code>{r.requestId}</code></td><td><code>{r.payloadHash.slice(0, 12)}…</code></td><td>{dateTime(r.createdAt)}</td></tr>
							{/each}
						</tbody>
					</table>
					</div>
				{:else if data.reservations?.ok}
					<EmptyState title="Nenhuma reserva" description="A primeira reserva deste período aparecerá aqui." />
				{:else if data.reservations}
					<ErrorState title={`${data.reservations.status} · ${data.reservations.code}`} message={data.reservations.message} />
				{/if}
			</section>
		{/if}
	{/if}
{/if}

<style>
	.panel { border: 1px solid var(--dm-semantic-border); border-radius: var(--dm-semantic-radius-lg); padding: 1rem; background: var(--dm-semantic-surface); min-width: 0; }
	h1 { font-size: var(--dm-semantic-text-xl); margin: 0 0 0.2rem; }
	h2 { font-size: var(--dm-semantic-text-md); margin: 0 0 0.5rem; }
	.muted { color: var(--dm-semantic-text-muted); }
	.small { font-size: var(--dm-semantic-text-xs); }
	.topbar { display: flex; justify-content: space-between; align-items: flex-start; gap: 1rem; flex-wrap: wrap; }
	.identities { display: grid; gap: 0.75rem; grid-template-columns: repeat(auto-fit, minmax(min(240px, 100%), 1fr)); margin-top: 0.75rem; }
	.identity { border: 1px solid var(--dm-semantic-border); border-radius: var(--dm-semantic-radius-md); padding: 0.75rem; display: grid; gap: 0.35rem; }
	.selector { display: grid; gap: 0.5rem; }
	.group { display: flex; gap: 0.4rem; align-items: center; flex-wrap: wrap; }
	.label { font-size: var(--dm-semantic-text-xs); text-transform: uppercase; letter-spacing: 0.06em; color: var(--dm-semantic-text-muted); }
	.chip { border: 1px solid var(--dm-semantic-border); border-radius: 999px; padding: 0.2rem 0.6rem; font-size: var(--dm-semantic-text-xs); text-decoration: none; color: var(--dm-semantic-text); }
	.chip[aria-current='page'] { border-color: var(--dm-semantic-accent); color: var(--dm-semantic-accent); }
	.grid { display: grid; gap: 1rem; grid-template-columns: repeat(auto-fit, minmax(min(320px, 100%), 1fr)); }
	.field { display: grid; gap: 0.25rem; margin-bottom: 0.6rem; font-size: var(--dm-semantic-text-sm); }
	input, textarea { width: 100%; border: 1px solid var(--dm-semantic-border); border-radius: var(--dm-component-input-radius, 8px); background: var(--dm-semantic-bg); color: var(--dm-semantic-text); padding: 0.45rem 0.55rem; min-height: var(--dm-component-input-min-height, 36px); font: inherit; }
	.feedback:focus { outline: 3px solid var(--dm-semantic-accent); outline-offset: 2px; }
	.error { border-left: 4px solid var(--dm-semantic-danger); padding: 0.5rem 0.8rem; }
	.error strong { color: var(--dm-semantic-danger); }
	.ok { border-left: 4px solid var(--dm-semantic-success); padding: 0.5rem 0.8rem; }
	.table-wrap { overflow-x: auto; max-width: 100%; }
	table { width: 100%; border-collapse: collapse; font-size: var(--dm-semantic-text-sm); }
	th, td { text-align: left; padding: 0.35rem 0.4rem; border-bottom: 1px solid var(--dm-semantic-border); }
	code { font-size: var(--dm-semantic-text-xs); overflow-wrap: anywhere; }
</style>
