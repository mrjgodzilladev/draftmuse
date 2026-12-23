<script lang="ts">
	import { LayoutDashboard, SquareKanban, Users, Clock, Inbox, Palette, Route, Settings, Download } from '@lucide/svelte';
	let { name, size = 16 }: { name?: string; size?: number } = $props();
	const MAP: Record<string, typeof LayoutDashboard> = {
		overview: LayoutDashboard, board: SquareKanban, clients: Users, services: Clock, requests: Inbox,
		design: Palette, journeys: Route, settings: Settings, backup: Download
	};
	const Icon = $derived(name ? MAP[name] : undefined);
</script>

{#if Icon}<Icon {size} aria-hidden="true" />{:else}<span class="icon" aria-hidden="true">{name ?? '·'}</span>{/if}

<style>
	.icon { width: 1.1rem; display: inline-block; text-align: center; }
</style>
