<script lang="ts">
	let { capacity, reserved, label = 'Capacidade' }: { capacity: number; reserved: number; label?: string } = $props();
	const available = $derived(Math.max(0, capacity - reserved));
	const tone = $derived(available === 0 ? 'full' : available <= Math.max(1, Math.floor(capacity * 0.2)) ? 'low' : 'ok');
</script>

<div class="capacity">
	<div class="row between">
		<span class="label">{label}</span>
		<span class="value" data-tone={tone}>{available} / {capacity}</span>
	</div>
	<div class="track" role="progressbar" aria-label={label} aria-valuemin="0" aria-valuemax={capacity} aria-valuenow={reserved}
		aria-valuetext="{available} de {capacity} vagas disponíveis">
		<span class="fill" data-tone={tone} style:width="{capacity === 0 ? 100 : Math.min(100, (reserved / capacity) * 100)}%"></span>
	</div>
	{#if available === 0}<p class="full" role="status">Capacidade esgotada.</p>{/if}
</div>

<style>
	.capacity { display: grid; gap: 0.3rem; }
	.label { font-size: var(--dm-semantic-text-xs); color: var(--dm-semantic-text-muted); text-transform: uppercase; letter-spacing: 0.06em; }
	.value { font-variant-numeric: tabular-nums; font-weight: var(--dm-semantic-weight-semibold); font-size: var(--dm-semantic-text-sm); }
	.value[data-tone='full'] { color: var(--dm-semantic-danger); }
	.value[data-tone='low'] { color: var(--dm-semantic-warning); }
	.track { height: 8px; background: var(--dm-semantic-surface-raised); border-radius: 999px; overflow: hidden; border: 1px solid var(--dm-semantic-border); }
	.fill { display: block; height: 100%; background: var(--dm-semantic-accent); }
	.fill[data-tone='full'] { background: var(--dm-semantic-danger); }
	.fill[data-tone='low'] { background: var(--dm-semantic-warning); }
	.full { color: var(--dm-semantic-danger); font-size: var(--dm-semantic-text-xs); margin: 0; }
</style>
