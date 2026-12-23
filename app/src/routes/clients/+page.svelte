<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { clients, commissionsForClient } from '#lib/data/fixtures.ts';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import Search from '#lib/components/Search.svelte';
	import DataTable from '#lib/components/DataTable.svelte';
	import Card from '#lib/components/Card.svelte';
	import Button from '#lib/components/Button.svelte';
	import Dialog from '#lib/components/Dialog.svelte';
	import Input from '#lib/components/Input.svelte';
	import EmptyState from '#lib/components/EmptyState.svelte';
	import { isValidEmail } from '#lib/domain/validation.ts';

	let query = $state('');
	let open = $state(false);
	let name = $state('');
	let email = $state('');
	let error = $state('');
	let created = $state<{ name: string; email: string }[]>([]);

	const all = $derived([...clients, ...created.map((c, i) => ({ id: `NEW-${i}`, name: c.name, email: c.email, since: '2026-12-21', archived: false, note: '' }))]);
	const filtered = $derived(all.filter((c) => `${c.name} ${c.email}`.toLowerCase().includes(query.toLowerCase())));
	const rows = $derived(filtered.map((c) => ({ id: c.id, name: c.name, email: c.email, since: c.since,
		commissions: commissionsForClient(c.id).length, archived: c.archived ? m.common_yes() : m.common_no() })));

	function submit() {
		error = '';
		if (name.trim().length < 2) { error = m.error_name_min(); return; }
		if (!isValidEmail(email)) { error = m.error_email_invalid(); return; }
		created = [...created, { name: name.trim(), email: email.trim() }];
		open = false; name = ''; email = '';
	}
</script>

<PageHeader title={m.clients_title()} description={m.clients_description()}>
	<Button variant="primary" onclick={() => (open = true)}>{m.clients_new()}</Button>
</PageHeader>

<Card>
	<Search bind:value={query} label={m.search_clients()} placeholder={m.search_clients()} />
	<DataTable caption={m.clients_caption()} rowHref={(r) => `/clients/${r.id}`}
		columns={[{ key: 'name', label: m.col_client() }, { key: 'email', label: m.col_email() }, { key: 'since', label: m.col_since() }, { key: 'commissions', label: m.col_commissions() }, { key: 'archived', label: m.col_archived() }]}
		rows={rows}>
		{#snippet empty()}
			<EmptyState title={m.no_results({ query })} description={m.clients_empty_description()} />
		{/snippet}
	</DataTable>
</Card>

<Dialog bind:open title={m.dialog_new_client()}>
	<form onsubmit={(e) => { e.preventDefault(); submit(); }}>
		<Input label={m.field_name()} name="name" bind:value={name} required />
		<Input label={m.field_email()} name="email" type="email" bind:value={email} required hint={m.clients_email_hint()} />
		{#if error}<p class="error" role="alert">{error}</p>{/if}
		<div class="row between">
			<Button variant="ghost" onclick={() => (open = false)}>{m.action_cancel()}</Button>
			<Button type="submit" variant="primary">{m.action_save()}</Button>
		</div>
	</form>
</Dialog>

<style>
	.error { color: var(--dm-semantic-danger); font-size: var(--dm-semantic-text-sm); }
</style>
