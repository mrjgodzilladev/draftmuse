<script lang="ts">
	let { label, checked = $bindable(false), disabled = false, hint }: { label: string; checked?: boolean; disabled?: boolean; hint?: string } = $props();
	const id = $props.id();
</script>

<div class="check">
	<input {id} type="checkbox" bind:checked {disabled} aria-describedby={hint ? `${id}-hint` : undefined} />
	<label for={id}>{label}</label>
	{#if hint}<p id={`${id}-hint`} class="hint">{hint}</p>{/if}
</div>

<style>
	.check { display: grid; grid-template-columns: auto 1fr; gap: 0.2rem 0.5rem; align-items: center; margin-bottom: var(--dm-semantic-space-2); }
	input { width: 1.1rem; height: 1.1rem; accent-color: var(--dm-semantic-accent); }
	label { font-size: var(--dm-semantic-text-sm); }
	.hint { grid-column: 2; color: var(--dm-semantic-text-muted); font-size: var(--dm-semantic-text-xs); margin: 0; }
</style>
