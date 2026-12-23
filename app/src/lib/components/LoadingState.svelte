<script lang="ts">
	let { label = 'Carregando…', rows = 3 }: { label?: string; rows?: number } = $props();
</script>

<div class="loading" role="status" aria-live="polite" aria-busy="true">
	<span class="sr-only">{label}</span>
	{#each Array(rows) as _, i (i)}<div class="skeleton" style:width={`${100 - i * 12}%`} aria-hidden="true"></div>{/each}
</div>

<style>
	.loading { display: grid; gap: 0.5rem; padding: 0.5rem 0; }
	.skeleton { height: 0.9rem; border-radius: 6px; background: linear-gradient(90deg, var(--dm-semantic-surface-raised), var(--dm-semantic-surface), var(--dm-semantic-surface-raised)); background-size: 200% 100%; animation: shimmer 1.4s infinite linear; }
	@keyframes shimmer { to { background-position: -200% 0; } }
	@media (prefers-reduced-motion: reduce) { .skeleton { animation: none; } }
</style>
