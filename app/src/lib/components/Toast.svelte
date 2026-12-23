<script lang="ts">
	import { toasts, dismissToast } from '../stores/toasts.svelte.ts';
</script>

<div class="region" aria-live="polite" aria-atomic="false">
	{#each toasts as t (t.id)}
		<div class="toast {t.tone}" role="status">
			<span>{t.message}</span>
			<button type="button" aria-label="Dispensar" onclick={() => dismissToast(t.id)}>×</button>
		</div>
	{/each}
</div>

<style>
	.region { position: fixed; right: 1rem; bottom: 1rem; z-index: var(--dm-semantic-z-toast); display: grid; gap: 0.5rem; max-width: var(--dm-component-toast-max-width); }
	.toast { background: var(--dm-semantic-surface); border: 1px solid var(--dm-semantic-accent); box-shadow: var(--dm-semantic-shadow-card); padding: 0.7rem 0.9rem; border-radius: 8px; display: flex; gap: 0.6rem; align-items: start; justify-content: space-between; font-size: var(--dm-semantic-text-sm); }
	.toast.success { border-color: var(--dm-semantic-success); }
	.toast.danger { border-color: var(--dm-semantic-danger); }
	button { background: transparent; border: 0; color: var(--dm-semantic-text-muted); cursor: pointer; min-width: 24px; min-height: 24px; }
</style>
