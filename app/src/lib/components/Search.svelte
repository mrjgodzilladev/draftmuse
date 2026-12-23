<script lang="ts">
	let { value = $bindable(''), label = 'Search', placeholder = '', onsearch }: {
		value?: string; label?: string; placeholder?: string; onsearch?: (v: string) => void } = $props();
	const id = $props.id();
</script>

<div class="search" role="search">
	<label class="sr-only" for={id}>{label}</label>
	<span aria-hidden="true" class="icon">⌕</span>
	<input {id} type="search" bind:value {placeholder} oninput={() => onsearch?.(value)} />
</div>

<style>
	.search { position: relative; display: flex; align-items: center; }
	.icon { position: absolute; left: 0.6rem; color: var(--dm-semantic-text-muted); pointer-events: none; }
	input { width: 100%; min-height: var(--dm-component-input-min-height); padding: 0.45rem 0.6rem 0.45rem 2rem; border-radius: var(--dm-component-input-radius); border: 1px solid var(--dm-semantic-border); background: var(--dm-semantic-bg); color: var(--dm-semantic-text); }
</style>
