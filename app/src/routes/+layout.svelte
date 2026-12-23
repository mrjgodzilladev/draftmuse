<script lang="ts">
	import '../app.css';
	import { page } from '$app/state';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale, setLocale, locales } from '#lib/paraglide/runtime.js';
	import AppShell from '#lib/components/AppShell.svelte';
	import Sidebar from '#lib/components/Sidebar.svelte';
	import Topbar from '#lib/components/Topbar.svelte';
	import Drawer from '#lib/components/Drawer.svelte';
	import Avatar from '#lib/components/Avatar.svelte';
	import Toast from '#lib/components/Toast.svelte';
	import CommandPalette from '#lib/components/CommandPalette.svelte';
	import type { Snippet } from 'svelte';

	let { data, children }: { data: Record<string, unknown>; children: Snippet } = $props();
	const variant = $derived((data.variant as string) ?? 'd1');
	let mobileNav = $state(false);
	let commandOpen = $state(false);
	const isPortal = $derived(page.url.pathname.startsWith('/portal'));

	const items = $derived([
		{ href: '/', label: m.nav_overview(), icon: 'overview' },
		{ href: '/board', label: m.nav_board(), icon: 'board' },
		{ href: '/clients', label: m.nav_clients(), icon: 'clients' },
		{ href: '/services', label: m.nav_services(), icon: 'services' },
		{ href: '/requests', label: m.nav_requests(), icon: 'requests' },
		{ href: '/design', label: m.nav_design(), icon: 'design' },
		{ href: '/journeys', label: m.nav_journeys(), icon: 'journeys' },
		{ href: '/settings', label: m.nav_settings(), icon: 'settings' },
		{ href: '/backup', label: m.nav_backup(), icon: 'backup' }
	]);
	const groups = $derived(
		variant === 'e2'
			? [{ items }]
			: [
					{ items: items.slice(0, 1) },
					{ label: m.nav_group_work(), items: items.slice(1, 5) },
					{ label: m.nav_group_create(), items: items.slice(5, 7) },
					{ label: m.nav_group_system(), items: items.slice(7) }
				]
	);
	const ROUTE_LABELS: Record<string, string> = {
		board: 'Quadro', clients: 'Clientes', services: 'Serviços', requests: 'Solicitações', design: 'Design system',
		journeys: 'Jornadas', settings: 'Configurações', backup: 'Backup', proposals: 'Propostas', briefings: 'Briefings',
		deliveries: 'Entregas', portal: 'Portal', lab: 'Laboratório', components: 'Componentes'
	};
	const crumbs = $derived.by(() => {
		const parts = page.url.pathname.split('/').filter(Boolean);
		if (!parts.length) return [];
		const out: { label: string; href?: string }[] = [{ label: 'Início', href: '/' }];
		parts.forEach((seg, i) => {
			out.push({ label: ROUTE_LABELS[seg] ?? decodeURIComponent(seg), href: i === parts.length - 1 ? undefined : '/' + parts.slice(0, i + 1).join('/') });
		});
		return out;
	});
	const locale = $derived(getLocale());

	function changeLocale(next: string) {
		void setLocale(next as (typeof locales)[number], { reload: true });
	}
</script>

<svelte:head><title>Draftmuse · CD-GOV-003</title></svelte:head>

{#if isPortal}
	{@render children()}
{:else}
	<a class="skip-link" href="#main">{m.skip_to_content()}</a>
	<AppShell {variant} route={page.url.pathname}>
		{#snippet sidebar()}
			<Sidebar {groups} current={page.url.pathname} onnavigate={() => (mobileNav = false)} />
		{/snippet}
		{#snippet topbar()}
			<Topbar title={m.app_name()} onmenu={() => (mobileNav = true)} {crumbs} oncommand={() => (commandOpen = true)}>
				<label class="locale">
					<span class="sr-only">{m.language()}</span>
					<select value={locale} onchange={(e) => changeLocale(e.currentTarget.value)}>
						{#each locales as l (l)}<option value={l}>{l}</option>{/each}
					</select>
				</label>
				<Avatar name="Artista Sintética" size={30} />
			</Topbar>
		{/snippet}
		{@render children()}
	</AppShell>

	<Drawer bind:open={mobileNav} title={m.app_name()}>
		<nav aria-label="Primary mobile">
			<ul class="mobile-nav">
				{#each items as item (item.href)}
					<li><a href={item.href} aria-current={page.url.pathname === item.href ? 'page' : undefined}>{item.icon} {item.label}</a></li>
				{/each}
			</ul>
		</nav>
	</Drawer>
	<Toast />
	<CommandPalette {variant} />
{/if}

<style>
	.locale select { min-height: 36px; background: var(--dm-semantic-bg); color: var(--dm-semantic-text); border: 1px solid var(--dm-semantic-border); border-radius: 8px; padding: 0 0.4rem; }
	.mobile-nav { list-style: none; padding: 0; margin: 0; display: grid; gap: 0.25rem; }
	.mobile-nav a { color: var(--dm-semantic-text-muted); text-decoration: none; display: block; padding: 0.6rem; border-radius: 8px; }
	.mobile-nav a[aria-current='page'] { background: var(--dm-semantic-accent); color: var(--dm-semantic-accent-contrast); }
</style>
