<script lang="ts">
	import { enhance } from '$app/forms';
	import Badge from '#lib/components/Badge.svelte';
	import Button from '#lib/components/Button.svelte';
	import EmptyState from '#lib/components/EmptyState.svelte';
	import { canTransition, isCommissionStatus, COMMISSION_STATUSES } from '../../../../lib/domain/commissions';

	let { data, form } = $props();
	let busy = $state<string | null>(null);
	const feedbackId = 'commissions-feedback';
	const LABELS: Record<string, string> = {
		draft: 'rascunho', quoted: 'orçada', active: 'ativa', in_review: 'em revisão',
		delivered: 'entregue', closed: 'fechada', cancelled: 'cancelada'
	};
	const nextStatuses = (status: string) => isCommissionStatus(status) ? COMMISSION_STATUSES.filter((s) => canTransition(status, s)) : [];
	const money = (minor: number, currency: string) =>
		new Intl.NumberFormat('pt-BR', { style: 'currency', currency }).format(minor / 100);

	function submitting(name: string) {
		busy = name;
		return async ({ update }: { update: () => Promise<void> }) => {
			await update();
			busy = null;
			document.getElementById(feedbackId)?.focus();
		};
	}
</script>

<svelte:head><title>Comissões · Draftmuse (experimental)</title></svelte:head>

{#if !data.user}
	<section class="panel" aria-labelledby="commissions-signin">
		<h1 id="commissions-signin">Entre no fluxo experimental</h1>
		<p class="muted">A identidade sintética é compartilhada com o fluxo protegido. Entre em <a href="/lab/flow">/lab/flow</a> e volte para cá.</p>
	</section>
{:else}
	<header class="topbar">
		<div>
			<h1>Comissões persistidas</h1>
			<p class="muted">Sessão experimental de <strong>{data.user.email}</strong> · papel: {data.user.role}</p>
		</div>
		<a class="chip" href="/lab/flow/clients">Clientes</a>
	</header>

	{#if data.dbUnavailable}
		<p class="error" role="alert">Banco de dados indisponível no momento; a página não foi alterada.</p>
	{/if}
	{#if form?.error}<p class="error" role="alert" tabindex="-1" id={feedbackId}>{form.error} <span class="muted">({form.code})</span></p>{/if}
	{#if form?.ok}<p class="ok" role="status" tabindex="-1" id={feedbackId}>{form.message}</p>{/if}

	{#if !data.workspaces.length && !data.dbUnavailable}
		<div class="panel"><EmptyState title="Nenhum workspace" description="Esta identidade não participa de nenhum workspace." /></div>
	{:else if data.workspaces.length}
		<nav class="selector" aria-label="Workspace">
			{#each data.workspaces as ws (ws.id)}
				<a href="?workspace={ws.id}" aria-current={data.selectedWorkspace === ws.id ? 'page' : undefined} class="chip">{ws.name} <span class="muted">({ws.role}{ws.archived ? ' · arquivado' : ''})</span></a>
			{/each}
		</nav>

		<form class="panel filters" method="GET" aria-label="Pesquisar comissões">
			<input type="hidden" name="workspace" value={data.selectedWorkspace} />
			<label>Pesquisar<input name="search" value={data.query.search} placeholder="código, título ou descrição" maxlength="160" /></label>
			<label>Status
				<select name="status" value={data.query.status}>
					<option value="all">todos</option>
					{#each COMMISSION_STATUSES as s}<option value={s}>{LABELS[s]}</option>{/each}
				</select>
			</label>
			<Button type="submit" label="Filtrar" />
		</form>

		<section class="panel" aria-labelledby="new-commission">
			<h2 id="new-commission">Nova comissão</h2>
			{#if !data.clients.length}
				<p class="muted">Crie um cliente antes de abrir uma comissão. <a href="/lab/flow/clients">Ir para clientes</a></p>
			{:else}
				<form method="POST" action="?/create" use:enhance={() => submitting('create')}>
					<input type="hidden" name="workspaceId" value={data.selectedWorkspace} />
					<div class="grid">
						<label>Cliente *
							<select name="clientId" required>
								{#each data.clients as c (c.id)}<option value={c.id}>{c.name}</option>{/each}
							</select>
						</label>
						<label>Código *<input name="code" required maxlength="40" placeholder="CO-EXEMPLO-001" /></label>
						<label>Título *<input name="title" required maxlength="160" /></label>
						<label>Valor (unidades mínimas) *<input name="amountMinor" required inputmode="numeric" pattern={"[0-9]{1,16}"} value="0" /></label>
						<label>Moeda<input name="currency" maxlength="3" value="BRL" /></label>
						<label>Prazo<input name="dueAt" type="date" /></label>
						<label>Descrição<input name="description" maxlength="2000" /></label>
					</div>
					<Button type="submit" variant="primary" label={busy === 'create' ? 'Criando…' : 'Criar comissão'} loading={busy === 'create'} />
				</form>
			{/if}
		</section>

		<section aria-labelledby="commission-list">
			<div class="card-head">
				<h2 id="commission-list">Comissões do workspace</h2>
				<p class="muted small" aria-live="polite">{data.total} resultado(s)</p>
			</div>
			{#if !data.commissions.length}
				<div class="panel"><EmptyState title="Nenhuma comissão" description="Crie a primeira comissão acima." /></div>
			{:else}
				<ul class="cards">
					{#each data.commissions as c (c.id)}
						{@const nexts = nextStatuses(c.status)}
						<li class="panel card">
							<header class="card-head">
								<div>
									<strong>{c.code} · {c.title}</strong>
									<p class="muted small">#{c.id} · v{c.version} · {c.dueAt ? `prazo ${c.dueAt}` : 'sem prazo'} · {money(c.amountMinor, c.currency)}</p>
								</div>
								<Badge tone={c.status === 'closed' ? 'success' : c.status === 'cancelled' ? 'danger' : 'default'}>{LABELS[c.status] ?? c.status}</Badge>
							</header>
							{#if c.description}<p class="small">{c.description}</p>{/if}
							{#if nexts.length}
								<form class="row" method="POST" action="?/transition" use:enhance={() => submitting(`t-${c.id}`)}>
									<input type="hidden" name="workspaceId" value={data.selectedWorkspace} />
									<input type="hidden" name="commissionId" value={c.id} />
									<input type="hidden" name="version" value={c.version} />
									<label class="inline">Próximo status
										<select name="to">{#each nexts as s}<option value={s}>{LABELS[s]}</option>{/each}</select>
									</label>
									<Button type="submit" label={busy === `t-${c.id}` ? 'Aplicando…' : 'Aplicar transição'} loading={busy === `t-${c.id}`} />
								</form>
							{:else}
								<p class="muted small">Estado terminal.</p>
							{/if}
						</li>
					{/each}
				</ul>
			{/if}
		</section>
	{/if}
{/if}

<style>
	.topbar { display: flex; justify-content: space-between; align-items: start; gap: 1rem; flex-wrap: wrap; }
	h1 { font-size: var(--dm-semantic-text-xl); margin: 0; }
	h2 { font-size: var(--dm-semantic-text-lg); margin: 0 0 0.75rem; }
	.panel { border: 1px solid var(--dm-semantic-border); border-radius: var(--dm-semantic-radius-lg); padding: 1rem; background: var(--dm-semantic-surface); min-width: 0; }
	.selector { display: flex; gap: 0.5rem; flex-wrap: wrap; }
	.chip { padding: 0.25rem 0.6rem; border: 1px solid var(--dm-semantic-border); border-radius: 999px; text-decoration: none; color: inherit; font-size: var(--dm-semantic-text-sm); }
	.chip[aria-current='page'] { border-color: var(--dm-semantic-primary); font-weight: var(--dm-semantic-weight-semibold); }
	.grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 0.75rem; margin-bottom: 0.75rem; }
	label { display: grid; gap: 0.25rem; font-size: var(--dm-semantic-text-sm); font-weight: var(--dm-semantic-weight-semibold); }
	label.inline { display: flex; gap: 0.5rem; align-items: center; }
	input, select { width: 100%; min-height: var(--dm-component-input-min-height); padding: 0.45rem 0.55rem; border-radius: var(--dm-component-input-radius); border: 1px solid var(--dm-semantic-border); background: var(--dm-semantic-bg); color: var(--dm-semantic-text); }
	.filters { display: flex; gap: 0.75rem; align-items: end; flex-wrap: wrap; }
	.filters label { flex: 1 1 180px; }
	.cards { list-style: none; margin: 0; padding: 0; display: grid; gap: 1rem; }
	.card { display: grid; gap: 0.75rem; }
	.card-head { display: flex; justify-content: space-between; gap: 1rem; align-items: start; flex-wrap: wrap; }
	.row { display: flex; gap: 0.75rem; align-items: end; flex-wrap: wrap; }
	.muted { color: var(--dm-semantic-text-muted); }
	.small { font-size: var(--dm-semantic-text-xs); margin: 0; }
	.error { color: var(--dm-semantic-danger); }
	.ok { color: var(--dm-semantic-success); }
</style>
