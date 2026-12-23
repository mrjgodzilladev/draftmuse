<script lang="ts">
	let {
		label, name, type = 'text', value = $bindable(''), error, hint, required = false, placeholder = '', disabled = false
	}: { label: string; name: string; type?: string; value?: string; error?: string; hint?: string; required?: boolean; placeholder?: string; disabled?: boolean } = $props();
	const id = $props.id();
	const hintId = `${id}-hint`;
	const errorId = `${id}-error`;
</script>

<div class="field">
	<label for={id}>{label}{#if required}<span aria-hidden="true"> *</span>{/if}</label>
	<input {id} {name} {type} bind:value {placeholder} {disabled} {required}
		aria-invalid={error ? 'true' : undefined} aria-describedby={[hint ? hintId : '', error ? errorId : ''].filter(Boolean).join(' ') || undefined} />
	{#if hint}<p id={hintId} class="hint">{hint}</p>{/if}
	{#if error}<p id={errorId} class="error" role="alert">{error}</p>{/if}
</div>

<style>
	.field { display: grid; gap: 0.25rem; margin-bottom: var(--dm-semantic-space-3); }
	label { font-size: var(--dm-semantic-text-sm); font-weight: var(--dm-semantic-weight-semibold); }
	input { width: 100%; min-height: var(--dm-component-input-min-height); padding: 0.45rem 0.55rem; border-radius: var(--dm-component-input-radius); border: 1px solid var(--dm-semantic-border); background: var(--dm-semantic-bg); color: var(--dm-semantic-text); }
	input[aria-invalid='true'] { border-color: var(--dm-semantic-danger); }
	.hint { color: var(--dm-semantic-text-muted); font-size: var(--dm-semantic-text-xs); margin: 0; }
	.error { color: var(--dm-semantic-danger); font-size: var(--dm-semantic-text-xs); margin: 0; }
</style>
