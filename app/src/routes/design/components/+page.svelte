<script lang="ts">
	import { Star, Settings, Upload } from '@lucide/svelte';
	import { m } from '#lib/paraglide/messages.js';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import Card from '#lib/components/Card.svelte';
	import Breadcrumb from '#lib/components/Breadcrumb.svelte';
	import Button from '#lib/components/Button.svelte';
	import IconButton from '#lib/components/IconButton.svelte';
	import Input from '#lib/components/Input.svelte';
	import Textarea from '#lib/components/Textarea.svelte';
	import Select from '#lib/components/Select.svelte';
	import Checkbox from '#lib/components/Checkbox.svelte';
	import Radio from '#lib/components/Radio.svelte';
	import Switch from '#lib/components/Switch.svelte';
	import Search from '#lib/components/Search.svelte';
	import FilterBar from '#lib/components/FilterBar.svelte';
	import Badge from '#lib/components/Badge.svelte';
	import StatusBadge from '#lib/components/StatusBadge.svelte';
	import Avatar from '#lib/components/Avatar.svelte';
	import DataTable from '#lib/components/DataTable.svelte';
	import Board from '#lib/components/Board.svelte';
	import Dialog from '#lib/components/Dialog.svelte';
	import Drawer from '#lib/components/Drawer.svelte';
	import DropdownMenu from '#lib/components/DropdownMenu.svelte';
	import Tabs from '#lib/components/Tabs.svelte';
	import Tooltip from '#lib/components/Tooltip.svelte';
	import EmptyState from '#lib/components/EmptyState.svelte';
	import ErrorState from '#lib/components/ErrorState.svelte';
	import LoadingState from '#lib/components/LoadingState.svelte';
	import Pagination from '#lib/components/Pagination.svelte';
	import FileUpload from '#lib/components/FileUpload.svelte';
	import Timeline from '#lib/components/Timeline.svelte';
	import MoneyDisplay from '#lib/components/MoneyDisplay.svelte';
	import CapacityIndicator from '#lib/components/CapacityIndicator.svelte';
	import ConfirmationDialog from '#lib/components/ConfirmationDialog.svelte';
	import Sidebar from '#lib/components/Sidebar.svelte';
	import Topbar from '#lib/components/Topbar.svelte';
	import { pushToast } from '#lib/stores/toasts.svelte.ts';

	let dialogOpen = $state(false);
	let drawerOpen = $state(false);
	let confirmOpen = $state(false);
	let tab = $state('tokens');
	let page = $state(2);
	let search = $state('');
	let checked = $state(true);
	let switched = $state(false);
	let radio = $state('a');
	let selectValue = $state('active');
	let inputValue = $state('');
	let textValue = $state('');
	let boardMoves = $state(0);
	const boardColumns = [
		{ id: 'active', title: 'Em produção', cards: [{ id: 'CO-001', title: 'Feiticeira da maré', client: 'Aurora Ateliê', meta: 'BRL · 12 jan', status: 'ativa', priority: 'alta' }] },
		{ id: 'in_review', title: 'Em revisão', cards: [{ id: 'CO-002', title: 'Guardião de pedra', client: 'Bramble Studio', meta: 'USD · 15 jan', status: 'revisão' }] }
	];
	const tableRows = [
		{ id: 'CO-001', title: 'Feiticeira da maré', client: 'Aurora Ateliê', status: 'active' },
		{ id: 'CO-002', title: 'Guardião de pedra', client: 'Bramble Studio', status: 'in_review' }
	];
	const timeline = [
		{ id: '1', title: 'Proposta v2 enviada', time: '2026-12-18', description: 'Escopo ajustado', status: 'enviada' },
		{ id: '2', title: 'Proposta v2 aceita', time: '2026-12-19', description: 'Cliente aceitou a versão vista', status: 'aceita' }
	];
</script>

<PageHeader title="Galeria de componentes" description="36 componentes implementados, com estados e restrições. Esta página importa todos: se compila, a integração mínima existe.">
	<Breadcrumb items={[{ label: 'Design system', href: '/design' }, { label: 'Componentes' }]} />
</PageHeader>

<section id="layout">
	<Card title="Layout">
		<h3>Sidebar + Topbar</h3>
		<div class="specimen">
			<Sidebar items={[{ href: '/board', label: 'Quadro', icon: '▦' }, { href: '/clients', label: 'Clientes', icon: '☺' }]} current="/board" />
		</div>
		<div class="specimen"><Topbar title="Topbar de exemplo" /></div>
		<h3>Breadcrumb</h3>
		<Breadcrumb items={[{ label: 'Início', href: '/' }, { label: 'Design', href: '/design' }, { label: 'Componentes' }]} />
	</Card>
</section>

<section id="actions">
	<Card title="Ações">
		<div class="row">
			<Button variant="primary">Primary</Button>
			<Button>Secondary</Button>
			<Button variant="ghost">Ghost</Button>
			<Button variant="danger">Danger</Button>
			<Button size="sm">Small</Button>
			<Button loading>Carregando</Button>
			<Button disabled>Disabled</Button>
			<Button href="/design">Link</Button>
		</div>
		<div class="row">
			<IconButton label="Favoritar"><Star size={16} /></IconButton>
			<IconButton label="Configurações"><Settings size={16} /></IconButton>
			<IconButton label="Upload" disabled><Upload size={16} /></IconButton>
		</div>
		<p class="muted small">IconButton exige rótulo acessível. Botão desabilitado mantém contraste e cursor coerentes.</p>
	</Card>
</section>

<section id="forms">
	<Card title="Formulários">
		<div class="grid two-col">
			<div>
				<Input label="Nome" name="name" bind:value={inputValue} hint="Texto de apoio." />
				<Input label="E-mail inválido" name="email" type="email" value="não-é-email" error="E-mail inválido." />
				<Textarea label="Notas" name="notes" bind:value={textValue} />
				<Select label="Estado" name="status" bind:value={selectValue} options={[{ value: 'active', label: 'Em produção' }, { value: 'quoted', label: 'Orçada' }]} />
			</div>
			<div>
				<Checkbox label="Marcado" bind:checked={checked} hint="Hint associado." />
				<Checkbox label="Desabilitado" disabled />
				<Radio label="Opção A" name="demo" value="a" bind:checked={radio} />
				<Radio label="Opção B" name="demo" value="b" bind:checked={radio} />
				<Switch label="Receber e-mails" bind:checked={switched} />
				<Search bind:value={search} label="Pesquisar componentes" placeholder="Pesquisar…" />
			</div>
		</div>
		<FilterBar activeCount={search ? 1 : 0} onreset={() => (search = '')}>
			<Input label="Filtro" name="f" bind:value={search} />
		</FilterBar>
	</Card>
</section>

<section id="display">
	<Card title="Exibição">
		<div class="row">
			<Badge>default</Badge><Badge tone="accent">accent</Badge><Badge tone="success">success</Badge><Badge tone="warning">warning</Badge><Badge tone="danger">danger</Badge>
			<StatusBadge status="active" /><StatusBadge status="delivered" /><StatusBadge status="cancelled" />
			<Avatar name="Artista Sintética" /><Avatar name="Cliente Aurora" size={48} />
		</div>
		<h3>MoneyDisplay · moedas nunca somadas</h3>
		<div class="row">
			<MoneyDisplay minor={123456n} currency="BRL" />
			<MoneyDisplay minor={2500n} currency="USD" />
			<MoneyDisplay minor={1200n} currency="JPY" />
			<MoneyDisplay minor={1234n} currency="KWD" />
		</div>
		<h3>CapacityIndicator</h3>
		<div class="grid three">
			<CapacityIndicator capacity={5} reserved={1} />
			<CapacityIndicator capacity={4} reserved={3} />
			<CapacityIndicator capacity={2} reserved={2} />
		</div>
	</Card>
</section>

<section id="data">
	<Card title="Dados e quadro">
		<h3>DataTable</h3>
		<DataTable caption="Comissões de exemplo" columns={[{ key: 'title', label: 'Comissão' }, { key: 'client', label: 'Cliente' }, { key: 'status', label: 'Estado' }]} rows={tableRows} />
		<h3>Board</h3>
		<Board columns={boardColumns} onmove={() => (boardMoves += 1)} regionLabel="Quadro de exemplo" />
		<p class="muted small">Movimentos: {boardMoves}. Alternativa acessível por select; sem drag-and-drop.</p>
		<h3>Timeline</h3>
		<Timeline items={timeline} />
		<h3>Pagination</h3>
		<Pagination bind:page totalPages={6} totalItems={54} />
	</Card>
</section>

<section id="overlays">
	<Card title="Overlays e feedback">
		<div class="row">
			<Button onclick={() => (dialogOpen = true)}>Abrir Dialog</Button>
			<Button onclick={() => (drawerOpen = true)}>Abrir Drawer</Button>
			<Button variant="danger" onclick={() => (confirmOpen = true)}>Confirmação</Button>
			<Button onclick={() => pushToast('Toast de exemplo', 'success')}>Mostrar Toast</Button>
			<DropdownMenu label="Menu" items={[{ label: 'Editar', onclick: () => pushToast('Editar') }, { label: 'Excluir', danger: true, onclick: () => pushToast('Excluir', 'danger') }]} />
			<Tooltip text="Dica acessível ao foco e ao hover"><Badge>Tooltip trigger</Badge></Tooltip>
		</div>
		<h3>Tabs</h3>
		<Tabs bind:active={tab} items={[{ id: 'tokens', label: 'Tokens' }, { id: 'components', label: 'Componentes' }, { id: 'tests', label: 'Testes' }]} />
		<p class="small">Aba ativa: {tab}</p>
	</Card>
</section>

<section id="states">
	<Card title="Estados">
		<div class="grid three">
			<div><h3>EmptyState</h3><EmptyState title="Nenhum cliente" description="Cadastre o primeiro." /></div>
			<div><h3>ErrorState</h3><ErrorState title="Falha ao carregar" message="A operação não foi concluída." onretry={() => pushToast('Retry')} /></div>
			<div><h3>LoadingState</h3><LoadingState rows={3} /></div>
		</div>
		<h3>FileUpload</h3>
		<FileUpload label="Anexo" hint={m.upload_hint()} onselect={(file) => ({ ok: file.size < 10_000_000, message: file.size < 10_000_000 ? 'Validado localmente.' : 'Arquivo grande.' })} />
	</Card>
</section>

<Dialog bind:open={dialogOpen} title="Dialog de exemplo">
	<p>Conteúdo do diálogo. Escape fecha; o foco retorna ao gatilho pelo diálogo nativo.</p>
</Dialog>
<Drawer bind:open={drawerOpen} title="Drawer de exemplo">
	<p>Conteúdo lateral. Usado para detalhe de comissão no mobile.</p>
</Drawer>
<ConfirmationDialog bind:open={confirmOpen} title="Confirmar exclusão" danger body="Ação de demonstração; nada é apagado de verdade." onconfirm={() => pushToast('Confirmado', 'success')} />

<style>
	section { margin-bottom: 0.5rem; }
	.specimen { border: 1px solid var(--dm-semantic-border); border-radius: var(--dm-semantic-radius-lg); overflow: hidden; max-height: 260px; margin-bottom: 0.5rem; }
	h3 { font-size: var(--dm-semantic-text-md); margin: 0.9rem 0 0.4rem; }
	.grid.two-col { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
	.grid.three { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem; }
	@media (max-width: 900px) { .grid.two-col { grid-template-columns: 1fr; } }
</style>
