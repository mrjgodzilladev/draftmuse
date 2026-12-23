<script lang="ts">
	import type { Snippet } from 'svelte';
	let { tone = 'default', children }: { tone?: 'default' | 'accent' | 'success' | 'warning' | 'danger'; children: Snippet } = $props();
</script>

<span class="badge {tone}">{@render children()}</span>

<style>
	.badge { display: inline-flex; align-items: center; gap: 0.3rem; border: 1px solid var(--dm-semantic-border); background: var(--dm-semantic-surface-raised); color: var(--dm-semantic-text); padding: 0.12rem 0.5rem; border-radius: var(--dm-component-badge-radius); font-size: var(--dm-semantic-text-xs); white-space: nowrap; }
	.accent { border-color: var(--dm-semantic-accent); color: var(--dm-semantic-accent); background: transparent; }
	.success { border-color: var(--dm-semantic-success); color: var(--dm-semantic-success); background: transparent; }
	.warning { border-color: var(--dm-semantic-warning); color: var(--dm-semantic-warning); background: transparent; }
	.danger { border-color: var(--dm-semantic-danger); color: var(--dm-semantic-danger); background: transparent; }
</style>
