<script lang="ts">
	import type { Snippet } from 'svelte';
	import Badge from '#lib/components/Badge.svelte';
	let { children }: { children: Snippet } = $props();
</script>

<div class="flow">
	<div class="experimental" role="note">
		<Badge tone="warning">Ambiente sintético</Badge>
		<p>
			Fluxo experimental da CD-GOV-006. Identidade de <strong>candidata C não homologada</strong>; dados sintéticos;
			não é o produto definitivo e não deve receber dados reais.
		</p>
	</div>
	{@render children()}
</div>

<style>
	.flow { max-width: 1100px; margin-inline: auto; padding: 1rem; display: grid; gap: 1rem; min-width: 0; }
	.experimental { display: flex; gap: 0.6rem; align-items: center; flex-wrap: wrap; border: 1px solid var(--dm-semantic-warning); border-radius: var(--dm-semantic-radius-md); padding: 0.5rem 0.8rem; background: var(--dm-semantic-surface); }
	.experimental p { margin: 0; font-size: var(--dm-semantic-text-sm); }
</style>
