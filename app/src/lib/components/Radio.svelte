<script lang="ts">
	let { label, name, value, checked = $bindable(''), disabled = false }: { label: string; name: string; value: string; checked?: string; disabled?: boolean } = $props();
	const id = $props.id();
</script>

<div class="radio">
	<input {id} type="radio" {name} {value} bind:group={checked} {disabled} />
	<label for={id}>{label}</label>
</div>

<style>
	.radio { display: flex; gap: 0.5rem; align-items: center; margin-bottom: var(--dm-semantic-space-2); }
	input { width: 1.1rem; height: 1.1rem; accent-color: var(--dm-semantic-accent); }
	label { font-size: var(--dm-semantic-text-sm); }
</style>
