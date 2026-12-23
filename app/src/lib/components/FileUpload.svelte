<script lang="ts">
	export type UploadResult = { ok: boolean; message?: string };
	let { label, accept = 'image/png,image/jpeg,application/pdf,application/zip', maxBytes = 10 * 1024 * 1024, hint, onselect }: {
		label: string; accept?: string; maxBytes?: number; hint?: string;
		onselect?: (file: File) => Promise<UploadResult> | UploadResult } = $props();
	const id = $props.id();
	let file = $state<File | null>(null);
	let status = $state<'idle' | 'checking' | 'error' | 'success'>('idle');
	let message = $state('');

	async function handle(e: Event) {
		const input = e.currentTarget as HTMLInputElement;
		const f = input.files?.[0];
		if (!f) return;
		file = f; status = 'checking'; message = '';
		const allowed = accept.split(',').map((x) => x.trim());
		if (f.size === 0) { status = 'error'; message = 'Arquivo vazio.'; return; }
		if (f.size > maxBytes) { status = 'error'; message = `Acima de ${Math.round(maxBytes / 1024 / 1024)} MiB.`; return; }
		if (allowed.length && !allowed.includes(f.type)) { status = 'error'; message = `Tipo não permitido: ${f.type || 'desconhecido'}.`; return; }
		const result = (await onselect?.(f)) ?? { ok: true };
		status = result.ok ? 'success' : 'error';
		message = result.message ?? (result.ok ? 'Arquivo validado. Nenhuma entrega foi persistida.' : 'Falha no upload.');
	}
</script>

<div class="field">
	<label for={id}>{label}</label>
	<input {id} type="file" {accept} onchange={handle} aria-describedby={`${id}-hint`} />
	{#if hint}<p id={`${id}-hint`} class="hint">{hint}</p>{/if}
	{#if file}<p class="small">Selecionado: <span class="mono">{file.name}</span> ({file.size} bytes)</p>{/if}
	{#if status === 'checking'}<p class="small" role="status">Verificando…</p>{/if}
	{#if message}<p class={status === 'error' ? 'error' : 'success'} role={status === 'error' ? 'alert' : 'status'}>{message}</p>{/if}
</div>

<style>
	.field { display: grid; gap: 0.25rem; margin-bottom: var(--dm-semantic-space-3); }
	label { font-size: var(--dm-semantic-text-sm); font-weight: var(--dm-semantic-weight-semibold); }
	input { width: 100%; min-height: var(--dm-component-input-min-height); padding: 0.35rem; border: 1px dashed var(--dm-semantic-border); border-radius: var(--dm-component-input-radius); background: var(--dm-semantic-bg); color: var(--dm-semantic-text); }
	.hint { color: var(--dm-semantic-text-muted); font-size: var(--dm-semantic-text-xs); margin: 0; }
	.error { color: var(--dm-semantic-danger); font-size: var(--dm-semantic-text-xs); margin: 0; }
	.success { color: var(--dm-semantic-success); font-size: var(--dm-semantic-text-xs); margin: 0; }
	.small { font-size: var(--dm-semantic-text-xs); margin: 0; }
</style>
