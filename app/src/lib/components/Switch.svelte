<script lang="ts">
	let { label, checked = $bindable(false), disabled = false, onchange }: { label: string; checked?: boolean; disabled?: boolean; onchange?: (v: boolean) => void } = $props();
	const id = $props.id();
</script>

<div class="switch">
	<button {id} type="button" role="switch" aria-checked={checked} aria-label={label} {disabled}
		onclick={() => { checked = !checked; onchange?.(checked); }}>
		<span class="track" aria-hidden="true"><span class="thumb"></span></span>
	</button>
	<span class="label" aria-hidden="true">{label}</span>
</div>

<style>
	.switch { display: flex; align-items: center; gap: 0.5rem; margin-bottom: var(--dm-semantic-space-2); }
	button { background: none; border: 0; padding: 0; cursor: pointer; }
	.track { display: block; width: 2.4rem; height: 1.3rem; border-radius: 999px; background: var(--dm-semantic-surface-raised); border: 1px solid var(--dm-semantic-border); padding: 2px; transition: background var(--dm-semantic-motion-fast) var(--dm-semantic-ease-out); }
	.thumb { display: block; width: 1rem; height: 1rem; border-radius: 50%; background: var(--dm-semantic-text-muted); transition: transform var(--dm-semantic-motion-fast) var(--dm-semantic-ease-out); }
	[aria-checked='true'] .track { background: var(--dm-semantic-accent); }
	[aria-checked='true'] .thumb { transform: translateX(1.05rem); background: var(--dm-semantic-accent-contrast); }
	.label { font-size: var(--dm-semantic-text-sm); }
</style>
