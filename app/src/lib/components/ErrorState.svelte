<script lang="ts">
	let { title = 'Algo deu errado', message = 'Tente novamente.', onretry }: { title?: string; message?: string; onretry?: () => void } = $props();
</script>

<div class="error" role="alert">
	<strong>{title}</strong>
	<p>{message}</p>
	{#if onretry}<button type="button" onclick={onretry}>Tentar novamente</button>{/if}
</div>

<style>
	.error { border: 1px solid var(--dm-semantic-danger); border-left-width: 4px; border-radius: var(--dm-semantic-radius-md); padding: 0.8rem 1rem; background: var(--dm-semantic-surface); }
	strong { color: var(--dm-semantic-danger); display: block; margin-bottom: 0.2rem; }
	p { margin: 0 0 0.5rem; font-size: var(--dm-semantic-text-sm); }
	button { border: 1px solid var(--dm-semantic-danger); background: transparent; color: var(--dm-semantic-danger); border-radius: 8px; min-height: 36px; padding: 0.2rem 0.7rem; cursor: pointer; }
</style>
