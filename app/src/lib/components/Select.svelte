<script lang="ts">
	let { label, name, value = $bindable(''), options, hint, error }: {
		label: string; name: string; value?: string; options: { value: string; label: string }[]; hint?: string; error?: string } = $props();
	const id = $props.id();
</script>

<div class="field">
	<label for={id}>{label}</label>
	<select {id} {name} bind:value aria-invalid={error ? 'true' : undefined}>
		{#each options as o (o.value)}<option value={o.value}>{o.label}</option>{/each}
	</select>
	{#if hint}<p class="hint">{hint}</p>{/if}
	{#if error}<p class="error" role="alert">{error}</p>{/if}
</div>

<style>
	.field { display: grid; gap: 0.25rem; margin-bottom: var(--dm-semantic-space-3); }
	label { font-size: var(--dm-semantic-text-sm); font-weight: var(--dm-semantic-weight-semibold); }
	select { width: 100%; min-height: var(--dm-component-input-min-height); padding: 0.45rem 0.55rem; border-radius: var(--dm-component-input-radius); border: 1px solid var(--dm-semantic-border); background: var(--dm-semantic-bg); color: var(--dm-semantic-text); }
	.hint { color: var(--dm-semantic-text-muted); font-size: var(--dm-semantic-text-xs); margin: 0; }
	.error { color: var(--dm-semantic-danger); font-size: var(--dm-semantic-text-xs); margin: 0; }
</style>
