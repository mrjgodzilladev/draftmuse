<script lang="ts">
	import { goto } from '$app/navigation';
	import { Search, CornerDownLeft } from '@lucide/svelte';

	type Command = { id: string; label: string; hint: string; group: string; run: () => void };
	let { variant = 'd1' }: { variant?: string } = $props();

	let open = $state(false);
	let query = $state('');
	let index = $state(0);
	let input = $state<HTMLInputElement | null>(null);
	let restoreTo: HTMLElement | null = null;

	const go = (href: string) => {
		close();
		void goto(href);
	};
	const commands: Command[] = [
		{ id: 'overview', label: 'Visão geral', hint: '/', group: 'Navegar', run: () => go('/') },
		{ id: 'board', label: 'Commission Board', hint: '/board', group: 'Navegar', run: () => go('/board') },
		{ id: 'clients', label: 'Clientes', hint: '/clients', group: 'Navegar', run: () => go('/clients') },
		{ id: 'services', label: 'Serviços e vagas', hint: '/services', group: 'Navegar', run: () => go('/services') },
		{ id: 'requests', label: 'Solicitações', hint: '/requests', group: 'Navegar', run: () => go('/requests') },
		{ id: 'proposal', label: 'Proposta versionada', hint: '/proposals/CO-001', group: 'Navegar', run: () => go('/proposals/CO-001') },
		{ id: 'deliveries', label: 'Entregas e revisões', hint: '/deliveries/CO-001', group: 'Navegar', run: () => go('/deliveries/CO-001') },
		{ id: 'portal', label: 'Portal do cliente (demo ativa)', hint: '/portal/demo-active', group: 'Navegar', run: () => go('/portal/demo-active') },
		{ id: 'design', label: 'Design system', hint: '/design', group: 'Sistema', run: () => go('/design') },
		{ id: 'components', label: 'Galeria de componentes', hint: '/design/components', group: 'Sistema', run: () => go('/design/components') },
		{ id: 'journeys', label: 'Jornadas integradas', hint: '/journeys', group: 'Sistema', run: () => go('/journeys') },
		{ id: 'settings', label: 'Segurança e configurações', hint: '/settings', group: 'Sistema', run: () => go('/settings') },
		{ id: 'backup', label: 'Backup e portabilidade', hint: '/backup', group: 'Sistema', run: () => go('/backup') }
	];
	const filtered = $derived(commands.filter((c) => `${c.label} ${c.hint} ${c.group}`.toLowerCase().includes(query.toLowerCase())));

	function close() {
		open = false;
		query = '';
		index = 0;
		restoreTo?.focus();
		restoreTo = null;
	}
	function openPalette() {
		restoreTo = document.activeElement instanceof HTMLElement ? document.activeElement : null;
		open = true;
		query = '';
		index = 0;
	}
	function selectFirst() {
		queueMicrotask(() => input?.focus());
	}
	function onkeydown(event: KeyboardEvent) {
		if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
			event.preventDefault();
			if (open) close();
			else openPalette();
			return;
		}
		if (!open) return;
		if (event.key === 'Escape') {
			event.preventDefault();
			close();
		} else if (event.key === 'ArrowDown') {
			event.preventDefault();
			index = Math.min(index + 1, filtered.length - 1);
		} else if (event.key === 'ArrowUp') {
			event.preventDefault();
			index = Math.max(index - 1, 0);
		} else if (event.key === 'Enter') {
			event.preventDefault();
			filtered[index]?.run();
		} else if (event.key === 'Tab') {
			event.preventDefault();
		}
	}
	$effect(() => {
		if (open) selectFirst();
	});
</script>

<svelte:window onkeydown={onkeydown} />

{#if open}
	<div class="overlay" data-variant={variant} role="presentation" onclick={(e) => { if (e.target === e.currentTarget) close(); }}>
		<div class="panel" role="dialog" aria-modal="true" aria-label="Paleta de comandos" tabindex="-1">
			<div class="field">
				<Search size={16} aria-hidden="true" />
				<!-- svelte-ignore a11y_autofocus -->
				<input bind:this={input} bind:value={query} oninput={() => (index = 0)} placeholder="Buscar páginas e ações…" aria-label="Buscar páginas e ações"
					role="combobox" aria-expanded="true" aria-controls="cmd-list" aria-autocomplete="list"
					aria-activedescendant={filtered[index] ? 'cmd-' + filtered[index].id : undefined} />
				<kbd>esc</kbd>
			</div>
			<ul id="cmd-list" role="listbox" aria-label="Comandos">
				{#each filtered as cmd, i (cmd.id)}
					<!-- Keyboard interaction is handled by the combobox input (aria-activedescendant) per the APG combobox pattern; the click is a pointer convenience. -->
					<!-- svelte-ignore a11y_click_events_have_key_events -->
					<li id={'cmd-' + cmd.id} role="option" aria-selected={i === index} class={i === index ? 'active' : ''}
						onclick={() => cmd.run()} onmousemove={() => (index = i)}>
						<span>{cmd.label}</span>
						<span class="hint">{cmd.group} · <span class="mono">{cmd.hint}</span></span>
					</li>
				{:else}
					<li class="empty" role="presentation">Nenhum comando corresponde a “{query}”.</li>
				{/each}
			</ul>
			<div class="footer"><span><CornerDownLeft size={12} aria-hidden="true" /> abrir</span><span>↑↓ navegar</span><span>⌘K fechar</span></div>
		</div>
	</div>
{/if}

<style>
	.overlay { position: fixed; inset: 0; z-index: var(--dm-semantic-z-command); background: var(--dm-semantic-overlay); display: flex; justify-content: center; align-items: flex-start; padding: 12vh 1rem 1rem; }
	.panel { width: min(var(--dm-component-command-width), 100%); background: var(--dm-semantic-surface-raised); border: 1px solid var(--dm-semantic-border); border-radius: var(--dm-component-command-radius); box-shadow: 0 24px 60px rgb(0 0 0 / 0.5); overflow: hidden; }
	.field { display: flex; align-items: center; gap: 0.6rem; padding: 0 0.9rem; border-bottom: 1px solid var(--dm-semantic-border); color: var(--dm-semantic-text-muted); }
	.field input { flex: 1; min-height: 52px; background: transparent; border: 0; color: var(--dm-semantic-text); font-size: var(--dm-semantic-text-md); }
	.field input:focus { outline: none; }
	.field input:focus-visible { outline: none; }
	.field:focus-within { box-shadow: inset 0 -2px 0 var(--dm-semantic-accent); }
	kbd { font-family: var(--dm-semantic-font-mono); font-size: 0.7rem; border: 1px solid var(--dm-semantic-border); border-radius: 4px; padding: 0.1rem 0.3rem; }
	ul { list-style: none; margin: 0; padding: 0.35rem; max-height: 46vh; overflow-y: auto; }
	li { display: flex; justify-content: space-between; gap: 1rem; padding: 0.55rem 0.7rem; border-radius: 8px; cursor: pointer; font-size: var(--dm-semantic-text-sm); }
	li.active { background: var(--dm-semantic-accent); color: var(--dm-semantic-accent-contrast); }
	li.active .hint { color: var(--dm-semantic-accent-contrast); opacity: 0.75; }
	li.empty { color: var(--dm-semantic-text-muted); cursor: default; }
	.hint { color: var(--dm-semantic-text-muted); font-size: var(--dm-semantic-text-xs); white-space: nowrap; }
	.footer { display: flex; gap: 1rem; padding: 0.5rem 0.9rem; border-top: 1px solid var(--dm-semantic-border); color: var(--dm-semantic-text-muted); font-size: var(--dm-semantic-text-xs); }
	.footer span { display: inline-flex; align-items: center; gap: 0.25rem; }
</style>
