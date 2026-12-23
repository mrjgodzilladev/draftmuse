<script lang="ts">
	import { enhance } from '$app/forms';
	import Badge from '#lib/components/Badge.svelte';
	import Button from '#lib/components/Button.svelte';
	import EmptyState from '#lib/components/EmptyState.svelte';

	let { data, form } = $props();
	let busy = $state<string | null>(null);
	const feedbackId = 'clients-feedback';

	function submitting(name: string) {
		busy = name;
		return async ({ update }: { update: () => Promise<void> }) => {
			await update();
			busy = null;
			document.getElementById(feedbackId)?.focus();
		};
	}
	const dateTime = (iso: string) => new Date(iso).toLocaleString('pt-BR');
	const pages = $derived(Math.max(1, Math.ceil(data.total / data.pageSize)));
	function href(overrides: Record<string, string | number | null>) {
		const params = new URLSearchParams();
		const base: Record<string, string | number | null> = {
			workspace: data.selectedWorkspace,
			search: data.query.search || null,
			status: data.query.status !== 'all' ? data.query.status : null,
			page: data.page > 1 ? data.page : null,
			history: data.historyClientId
		};
		for (const [key, value] of Object.entries({ ...base, ...overrides })) {
			if (value !== null && value !== '') params.set(key, String(value));
		}
		return `?${params.toString()}`;
	}
</script>

<svelte:head><title>Clientes · Draftmuse (experimental)</title></svelte:head>

{#if !data.user}
	<section class="panel" aria-labelledby="clients-signin">
		<h1 id="clients-signin">Entre no fluxo experimental</h1>
		<p class="muted">A identidade sintética é compartilhada com o fluxo protegido. Entre em <a href="/lab/flow">/lab/flow</a> e volte para cá.</p>
	</section>
{:else}
	<header class="topbar">
		<div>
			<h1>Clientes persistidos</h1>
			<p class="muted">Sessão experimental de <strong>{data.user.email}</strong> · papel de sessão: {data.user.role}</p>
		</div>
		<form method="POST" action="/lab/flow?/signOut" use:enhance>
			<Button type="submit" label="Sair" />
		</form>
	</header>

	{#if data.dbUnavailable}
		<p class="error" role="alert">Banco de dados indisponível no momento. A página não foi alterada; tente novamente quando o serviço voltar.</p>
	{/if}
	{#if form?.error}<p class="error" role="alert" tabindex="-1" id={feedbackId}>{form.error} <span class="muted">({form.code})</span></p>{/if}
	{#if form?.ok}<p class="ok" role="status" tabindex="-1" id={feedbackId}>{form.message}</p>{/if}

	{#if !data.workspaces.length && !data.dbUnavailable}
		<div class="panel"><EmptyState title="Nenhum workspace" description="Esta identidade não participa de nenhum workspace." /></div>
	{:else if data.workspaces.length}
		<nav class="selector" aria-label="Workspace">
			{#each data.workspaces as ws (ws.id)}
				<a href={href({ workspace: ws.id, page: null, history: null })} aria-current={data.selectedWorkspace === ws.id ? 'page' : undefined} class="chip">{ws.name} <span class="muted">({ws.role}{ws.archived ? ' · arquivado' : ''})</span></a>
			{/each}
		</nav>

		<form class="panel filters" method="GET" aria-label="Pesquisar clientes">
			<input type="hidden" name="workspace" value={data.selectedWorkspace} />
			<label>Pesquisar
				<input name="search" value={data.query.search} placeholder="nome, e-mail ou empresa" maxlength="120" />
			</label>
			<label>Status
				<select name="status" value={data.query.status}>
					<option value="all">todos</option>
					<option value="active">ativo</option>
					<option value="archived">arquivado</option>
				</select>
			</label>
			<Button type="submit" label="Aplicar filtros" />
			<a class="chip" href={href({ search: null, status: null, page: null, history: null })}>Limpar</a>
		</form>

		{#if data.history}
			<section class="panel" aria-labelledby="history-title">
				<div class="card-head">
					<h2 id="history-title">Histórico do cliente #{data.historyClientId}</h2>
					<a class="chip" href={href({ history: null })}>Fechar</a>
				</div>
				{#if !data.history.length}
					<p class="muted">Nenhum evento registrado.</p>
				{:else}
					<ol class="history">
						{#each data.history as event (event.id)}
							<li>
								<strong>{event.action}</strong>
								<span class="muted small"> {dateTime(event.createdAt)} · ator {event.actorUserId ?? 'sistema'}</span>
							</li>
						{/each}
					</ol>
				{/if}
			</section>
		{/if}

		<section class="panel" aria-labelledby="new-client">
			<h2 id="new-client">Novo cliente</h2>
			<form method="POST" action="?/create" use:enhance={() => submitting('create')}>
				<input type="hidden" name="workspaceId" value={data.selectedWorkspace} />
				<div class="grid">
					<label>Nome *<input name="name" required maxlength="120" autocomplete="off" /></label>
					<label>E-mail<input name="email" type="email" maxlength="254" autocomplete="off" /></label>
					<label>Empresa<input name="company" maxlength="120" autocomplete="off" /></label>
					<label>Notas<input name="notes" maxlength="2000" autocomplete="off" /></label>
				</div>
				<Button type="submit" variant="primary" label={busy === 'create' ? 'Criando…' : 'Criar cliente'} loading={busy === 'create'} />
			</form>
		</section>

		<section aria-labelledby="client-list">
			<div class="card-head">
				<h2 id="client-list">Clientes do workspace</h2>
				<p class="muted small" aria-live="polite">{data.total} resultado(s) · página {data.page} de {pages}</p>
			</div>
			{#if !data.clients.length}
				<div class="panel"><EmptyState title="Nenhum cliente" description={data.query.search || data.query.status !== 'all' ? 'Nenhum resultado para os filtros atuais.' : 'Crie o primeiro cliente acima.'} /></div>
			{:else}
				<ul class="cards">
					{#each data.clients as client (client.id)}
						<li class="panel card">
							<header class="card-head">
								<div>
									<strong>{client.name}</strong>
									<p class="muted small">#{client.id} · v{client.version} · {dateTime(client.updatedAt)}</p>
								</div>
								<div class="row">
									<Badge tone={client.status === 'active' ? 'success' : 'default'}>{client.status === 'active' ? 'ativo' : 'arquivado'}</Badge>
									<a class="chip" href={href({ history: client.id })}>Histórico</a>
								</div>
							</header>
							<form method="POST" action="?/update" use:enhance={() => submitting(`update-${client.id}`)}>
								<input type="hidden" name="workspaceId" value={data.selectedWorkspace} />
								<input type="hidden" name="clientId" value={client.id} />
								<input type="hidden" name="version" value={client.version} />
								<div class="grid">
									<label>Nome *<input name="name" value={client.name} required maxlength="120" /></label>
									<label>E-mail<input name="email" type="email" value={client.email ?? ''} maxlength="254" /></label>
									<label>Empresa<input name="company" value={client.company ?? ''} maxlength="120" /></label>
									<label>Notas<input name="notes" value={client.notes ?? ''} maxlength="2000" /></label>
								</div>
								<Button type="submit" label={busy === `update-${client.id}` ? 'Salvando…' : 'Salvar'} loading={busy === `update-${client.id}`} />
							</form>
							<form method="POST" action="?/archive" use:enhance={() => submitting(`archive-${client.id}`)}>
								<input type="hidden" name="workspaceId" value={data.selectedWorkspace} />
								<input type="hidden" name="clientId" value={client.id} />
								<input type="hidden" name="version" value={client.version} />
								<input type="hidden" name="status" value={client.status === 'active' ? 'archived' : 'active'} />
								<Button type="submit" variant="ghost" label={client.status === 'active' ? 'Arquivar' : 'Restaurar'} loading={busy === `archive-${client.id}`} />
							</form>
						</li>
					{/each}
				</ul>
				{#if pages > 1}
					<nav class="pager" aria-label="Paginação">
						{#if data.page > 1}<a class="chip" href={href({ page: data.page - 1, history: null })}>← anterior</a>{/if}
						<span class="muted small">página {data.page} de {pages}</span>
						{#if data.page < pages}<a class="chip" href={href({ page: data.page + 1, history: null })}>próxima →</a>{/if}
					</nav>
				{/if}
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
	.grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 0.75rem; margin-bottom: 0.75rem; }
	label { display: grid; gap: 0.25rem; font-size: var(--dm-semantic-text-sm); font-weight: var(--dm-semantic-weight-semibold); }
	input, select { width: 100%; min-height: var(--dm-component-input-min-height); padding: 0.45rem 0.55rem; border-radius: var(--dm-component-input-radius); border: 1px solid var(--dm-semantic-border); background: var(--dm-semantic-bg); color: var(--dm-semantic-text); }
	.filters { display: flex; gap: 0.75rem; align-items: end; flex-wrap: wrap; }
	.filters label { flex: 1 1 180px; }
	.cards { list-style: none; margin: 0; padding: 0; display: grid; gap: 1rem; }
	.card { display: grid; gap: 0.75rem; }
	.card-head { display: flex; justify-content: space-between; gap: 1rem; align-items: start; flex-wrap: wrap; }
	.row { display: flex; gap: 0.5rem; align-items: center; flex-wrap: wrap; }
	.history { margin: 0; padding-left: 1.2rem; display: grid; gap: 0.35rem; }
	.pager { display: flex; gap: 0.75rem; align-items: center; justify-content: center; margin-top: 1rem; }
	.muted { color: var(--dm-semantic-text-muted); }
	.small { font-size: var(--dm-semantic-text-xs); margin: 0; }
	.error { color: var(--dm-semantic-danger); }
	.ok { color: var(--dm-semantic-success); }
</style>
