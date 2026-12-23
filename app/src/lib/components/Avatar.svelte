<script lang="ts">
	let { name, size = 32 }: { name: string; size?: number } = $props();
	const initials = $derived(name.split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase() ?? '').join(''));
</script>

<span class="avatar" style:width="{size}px" style:height="{size}px" style:font-size="{size * 0.38}px" aria-hidden="true">{initials}</span>

<style>
	.avatar { display: inline-grid; place-items: center; border-radius: 50%; background: var(--dm-semantic-surface-raised); border: 1px solid var(--dm-semantic-border); color: var(--dm-semantic-accent); font-weight: var(--dm-semantic-weight-semibold); flex: 0 0 auto; }
</style>
