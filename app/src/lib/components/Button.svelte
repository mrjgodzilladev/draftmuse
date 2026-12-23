<script lang="ts">
	import type { Snippet } from 'svelte';
	let {
		variant = 'secondary', size = 'md', type = 'button', disabled = false, loading = false, onclick, children, label, href
	}: {
		variant?: 'primary' | 'secondary' | 'ghost' | 'danger'; size?: 'sm' | 'md'; type?: 'button' | 'submit' | 'reset';
		disabled?: boolean; loading?: boolean; onclick?: (e: MouseEvent) => void; children?: Snippet; label?: string; href?: string;
	} = $props();
</script>

{#snippet content()}
	{#if loading}<span class="spin" aria-hidden="true">◌</span>{/if}{#if label && !children}{label}{:else}{@render children?.()}{/if}
{/snippet}

{#if href}
	<a {href} class="btn {variant} {size}">{@render content()}</a>
{:else}
	<button {type} class="btn {variant} {size}" disabled={disabled || loading} aria-busy={loading} {onclick}>{@render content()}</button>
{/if}

<style>
	.btn { display: inline-flex; align-items: center; justify-content: center; gap: 0.4rem; min-height: var(--dm-component-button-min-height); padding: 0.45rem var(--dm-component-button-padding-x); border-radius: var(--dm-component-button-radius); border: 1px solid var(--dm-semantic-border); background: var(--dm-semantic-surface-raised); color: var(--dm-semantic-text); cursor: pointer; font-size: var(--dm-semantic-text-sm); font-weight: var(--dm-semantic-weight-medium); text-decoration: none; }
	.btn:hover:not(:disabled) { border-color: var(--dm-semantic-accent); }
	.btn:disabled { opacity: var(--dm-semantic-disabled-opacity); cursor: not-allowed; }
	.primary { background: var(--dm-semantic-accent); color: var(--dm-semantic-accent-contrast); border-color: transparent; }
	.ghost { background: transparent; }
	.danger { color: var(--dm-semantic-danger); border-color: var(--dm-semantic-danger); background: transparent; }
	.sm { min-height: 32px; padding: 0.2rem 0.5rem; font-size: var(--dm-semantic-text-xs); }
	.spin { display: inline-block; animation: spin 1s linear infinite; }
	@keyframes spin { to { transform: rotate(360deg); } }
</style>
