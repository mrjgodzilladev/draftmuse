<script lang="ts">
	import { page } from '$app/state';
	let status = $derived(page.status);
	let message = $derived(page.error?.message ?? 'Falha inesperada');
</script>

<svelte:head><title>{status} · Fluxo experimental</title></svelte:head>

<div class="panel" role="alert">
	<h2>{status} · a operação não foi concluída</h2>
	<p>{status === 404 ? 'O fluxo experimental está desativado neste ambiente.' : message}</p>
	{#if status >= 500}
		<p class="muted">A persistência pode estar indisponível. Nada foi aplicado parcialmente. Tente novamente.</p>
	{/if}
	<a href="/lab/flow">Voltar ao fluxo</a>
</div>

<style>
	.panel { border: 1px solid var(--dm-semantic-danger); border-left-width: 4px; border-radius: var(--dm-semantic-radius-md); padding: 1rem; background: var(--dm-semantic-surface); }
	h2 { margin: 0 0 0.4rem; font-size: var(--dm-semantic-text-md); }
	.muted { color: var(--dm-semantic-text-muted); }
	a { color: var(--dm-semantic-accent); min-height: 44px; display: inline-flex; align-items: center; }
</style>
