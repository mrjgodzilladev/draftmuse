<script lang="ts">
	import { page } from '$app/state';
	import { m } from '#lib/paraglide/messages.js';
	import { findCommission, findClient } from '#lib/data/fixtures.ts';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import Breadcrumb from '#lib/components/Breadcrumb.svelte';
	import Card from '#lib/components/Card.svelte';
	import Input from '#lib/components/Input.svelte';
	import Textarea from '#lib/components/Textarea.svelte';
	import Select from '#lib/components/Select.svelte';
	import FileUpload from '#lib/components/FileUpload.svelte';
	import Button from '#lib/components/Button.svelte';
	import ErrorState from '#lib/components/ErrorState.svelte';
	import { pushToast } from '#lib/stores/toasts.svelte.ts';

	const commission = $derived(findCommission(page.params.id ?? ''));
	let project = $state('Ilustração de personagem em pose dinâmica, fundo transparente.');
	let references = $state('3 referências de roupa, 1 de paleta.');
	let requirements = $state('Linhas limpas, sombreamento suave, resolução mínima 3000px.');
	let restrictions = $state('Sem elementos religiosos; não usar a paleta da marca concorrente.');
	let deadline = $state('2027-02-15');
	let missing = $state(true);
	let revisionReason = $state('');

	function save() {
		missing = false;
		pushToast('Briefing salvo na demonstração (versão 2). Nada foi persistido no banco.', 'success');
	}
	function onselect(file: File) {
		return { ok: file.size > 0, message: file.size > 0 ? `${file.name} validado localmente. Nenhum upload real foi feito.` : 'Arquivo vazio.' };
	}
</script>

{#if commission}
	<Breadcrumb items={[{ label: 'Quadro', href: '/board' }, { label: commission.code }]} />
	<PageHeader title="{m.briefing_title()} · {commission.code}" description={`${findClient(commission.clientId)?.name} · ${commission.title}`}>
		<Button variant="primary" onclick={save}>{m.action_save()}</Button>
	</PageHeader>
	{#if missing}
		<div class="alert" role="status">Informações ausentes: prazo do cliente e referência de fundo. O briefing pode ser salvo como rascunho incompleto.</div>
	{/if}
	<div class="grid two-col">
		<Card title="Conteúdo do briefing (v1)">
			<Textarea label="Resumo do projeto" name="project" bind:value={project} />
			<Textarea label="Referências" name="references" bind:value={references} hint="Descreva as imagens; nenhum arquivo real é copiado." />
			<Textarea label="Requisitos" name="requirements" bind:value={requirements} />
			<Textarea label="Restrições" name="restrictions" bind:value={restrictions} />
			<Input label="Prazo desejado" name="deadline" type="date" bind:value={deadline} />
			<FileUpload label="Anexos" hint={m.upload_hint()} onselect={onselect} />
			<div class="row between">
				<Button variant="ghost">Descartar alterações</Button>
				<Button variant="primary" onclick={save}>{m.action_save()}</Button>
			</div>
		</Card>
		<div class="stack">
			<Card title="Validação">
				<p class="small"><strong>Campos obrigatórios:</strong> projeto, requisitos e prazo.</p>
				<p class="small"><strong>Faltando:</strong> {missing ? 'referência de fundo, prazo do cliente' : 'nada'}</p>
				<p class="small muted">A validação é local. O protótipo não grava no PostgreSQL.</p>
			</Card>
			<Card title="Revisão do briefing">
				<p class="small">Versão atual: v1 · rascunho.</p>
				<Select label="Motivo de revisão" name="reason" bind:value={revisionReason} options={[{ value: '', label: 'Selecione…' }, { value: 'missing', label: 'Informação faltante' }, { value: 'change', label: 'Cliente mudou a ideia' }]} />
				<Button size="sm">Criar v2 para revisão</Button>
			</Card>
		</div>
	</div>
{:else}
	<ErrorState title="Briefing indisponível" message="A comissão não existe no dataset sintético." />
{/if}

<style>
	.alert { border: 1px solid var(--dm-semantic-warning); border-left-width: 4px; padding: 0.6rem 0.8rem; border-radius: 8px; margin-bottom: var(--dm-semantic-space-4); font-size: var(--dm-semantic-text-sm); }
</style>
