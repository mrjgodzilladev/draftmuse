<script lang="ts">
	import Dialog from './Dialog.svelte';
	import Button from './Button.svelte';
	let { open = $bindable(false), title = 'Confirmar ação', body = 'Esta ação será registrada. Deseja continuar?',
		confirmLabel = 'Confirmar', cancelLabel = 'Cancelar', danger = false, onconfirm, onconfirming }: {
		open?: boolean; title?: string; body?: string; confirmLabel?: string; cancelLabel?: string; danger?: boolean;
		onconfirm?: () => void; onconfirming?: () => Promise<void> } = $props();
	let busy = $state(false);
	async function confirm() {
		busy = true;
		try { await onconfirming?.(); onconfirm?.(); open = false; } finally { busy = false; }
	}
</script>

<Dialog bind:open {title}>
	{#snippet footer()}
		<Button variant="ghost" onclick={() => (open = false)}>{cancelLabel}</Button>
		<Button variant={danger ? 'danger' : 'primary'} loading={busy} onclick={confirm}>{confirmLabel}</Button>
	{/snippet}
	<p>{body}</p>
</Dialog>
