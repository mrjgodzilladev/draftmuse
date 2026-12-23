<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { sessions } from '#lib/data/fixtures.ts';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import Card from '#lib/components/Card.svelte';
	import Tabs from '#lib/components/Tabs.svelte';
	import Input from '#lib/components/Input.svelte';
	import Switch from '#lib/components/Switch.svelte';
	import Select from '#lib/components/Select.svelte';
	import DataTable from '#lib/components/DataTable.svelte';
	import Button from '#lib/components/Button.svelte';
	import Badge from '#lib/components/Badge.svelte';
	import ConfirmationDialog from '#lib/components/ConfirmationDialog.svelte';
	import { pushToast } from '#lib/stores/toasts.svelte.ts';
	import { isSessionUsable, shouldRotate } from '#lib/domain/session-policy.ts';
	import { canHijack, mitigationFor } from '#lib/auth/exposure.ts';

	let active = $state('account');
	let revokeOpen = $state(false);
	let current = $state(sessions.map((s) => ({ ...s })));
	let revokeTarget = $state<string | null>(null);
	let language = $state('pt-BR');
	let emailNotifications = $state(true);
	let marketing = $state(false);
	let displayName = $state('Artista Sintética');

	function revoke() {
		if (!revokeTarget) return;
		current = current.map((s) => (s.id === revokeTarget ? { ...s, current: false, lastSeen: 'revogada agora' } : s));
		pushToast(m.session_revoked(), 'success');
		revokeTarget = null;
	}
	const sessionRows = $derived(current.map((s) => ({ id: s.id, device: s.device, location: s.location, current: s.current ? 'sim' : 'não', lastSeen: s.lastSeen,
		status: !isSessionUsable(s) ? 'inválida/expirada' : shouldRotate(s) ? 'rotação recomendada' : 'válida' })));
</script>

<PageHeader title={m.settings_title()} description="Preferências, sessões e política de acesso. Autenticação real não está conectada neste protótipo." />

<Tabs bind:active items={[{ id: 'account', label: 'Conta' }, { id: 'workspace', label: 'Workspace' }, { id: 'sessions', label: 'Sessões' }, { id: 'preferences', label: 'Preferências' }, { id: 'security', label: 'Segurança' }]} />

{#if active === 'account'}
	<Card title="Conta">
		<Input label="Nome de exibição" name="displayName" bind:value={displayName} />
		<Input label="E-mail" name="email" type="email" value="artista@exemplo.test" />
		<p class="row"><Badge tone="success">Verificado (simulado)</Badge><Badge>Senha gerenciada pelo provedor de auth</Badge></p>
		<Button variant="primary">{m.action_save()}</Button>
	</Card>
{:else if active === 'workspace'}
	<Card title="Workspace">
		<Input label="Nome do workspace" name="ws" value="Draftmuse Demo Studio" />
		<Input label="Slug" name="slug" value="draftmuse-demo" hint="Usado apenas em URLs internas do protótipo." />
		<p class="muted small">Um artista, um workspace no MVP. Equipes e convites ficam para depois.</p>
	</Card>
{:else if active === 'sessions'}
	<Card title="Sessões ativas">
		<DataTable caption="Sessões" columns={[{ key: 'device', label: 'Dispositivo' }, { key: 'location', label: 'Local' }, { key: 'current', label: 'Atual' }, { key: 'lastSeen', label: 'Último uso' }, { key: 'status', label: 'Estado' }]} rows={sessionRows} />
		<div class="row">
			{#each current as s (s.id)}
				{#if !s.current}<Button size="sm" variant="danger" disabled={!isSessionUsable(s)} onclick={() => { revokeTarget = s.id; revokeOpen = true; }}>{m.session_revoke()} · {s.device}</Button>{/if}
			{/each}
		</div>
		<p class="muted small">A revogação é simulada em memória; no produto, sessões são revogáveis no servidor (Better Auth condicional).</p>
	</Card>
{:else if active === 'preferences'}
	<Card title="Preferências">
		<Select label={m.preference_language()} name="lang" bind:value={language} options={[{ value: 'pt-BR', label: 'Português (Brasil)' }, { value: 'en', label: 'English' }]} />
		<Switch label="Notificações por e-mail" bind:checked={emailNotifications} />
		<Switch label="Novidades de marketing" bind:checked={marketing} />
	</Card>
{:else}
	<Card title="Política de acesso">
		<p>{m.security_default_deny()}</p>
		<ul class="small">
			<li>Portal: link opaco, escopo mínimo, expiração e revogação revalidada por requisição.</li>
			<li>Workspace: papéis owner / manager / assistant / viewer.</li>
			<li>Arquivos privados: nunca servidos diretamente.</li>
			<li>Arquivamento: somente leitura.</li>
		</ul>
		<p class="row"><Badge tone="warning">Better Auth: CONDITIONAL</Badge><Badge tone="danger">Token de sessão em texto puro: achado aberto (BA-13)</Badge></p>
		<p class="small">Leitura do banco isolada permite sequestro? <strong>{canHijack('db-read') ? 'SIM' : 'NÃO'}</strong> · banco + secret: <strong>{canHijack('db-read-and-secret') ? 'SIM' : 'NÃO'}</strong></p>
		<p class="muted small">{mitigationFor('db-read')}</p>
		<p class="muted small">Esta página não declara autenticação funcional: o protótipo não conecta sessão real.</p>
	</Card>
{/if}

<ConfirmationDialog bind:open={revokeOpen} title={m.session_revoke()} danger
	body="A sessão selecionada será encerrada na demonstração. Deseja continuar?" confirmLabel={m.session_revoke()} onconfirm={revoke} />
