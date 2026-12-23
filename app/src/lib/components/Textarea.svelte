<script lang="ts">
	let { label, name, value = $bindable(''), hint, error, rows = 4, required = false }: {
		label: string; name: string; value?: string; hint?: string; error?: string; rows?: number; required?: boolean } = $props();
	const id = $props.id();
</script>

<div class="field">
	<label for={id}>{label}{#if required}<span aria-hidden="true"> *</span>{/if}</label>
	<textarea {id} {name} bind:value {rows} {required} aria-invalid={error ? 'true' : undefined}
		aria-describedby={hint ? `${id}-hint` : undefined}></textarea>
	{#if hint}<p id={`${id}-hint`} class="hint">{hint}</p>{/if}
	{#if error}<p class="error" role="alert">{error}</p>{/if}
</div>

<style>
	.field { display: grid; gap: 0.25rem; margin-bottom: var(--dm-semantic-space-3); }
	label { font-size: var(--dm-semantic-text-sm); font-weight: var(--dm-semantic-weight-semibold); }
	textarea { width: 100%; min-height: 90px; padding: 0.45rem 0.55rem; border-radius: var(--dm-component-input-radius); border: 1px solid var(--dm-semantic-border); background: var(--dm-semantic-bg); color: var(--dm-semantic-text); resize: vertical; }
	.hint { color: var(--dm-semantic-text-muted); font-size: var(--dm-semantic-text-xs); margin: 0; }
	.error { color: var(--dm-semantic-danger); font-size: var(--dm-semantic-text-xs); margin: 0; }
</style>
