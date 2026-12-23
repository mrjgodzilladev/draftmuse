import { describe, expect, test } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/svelte';
import Button from '#lib/components/Button.svelte';
import Input from '#lib/components/Input.svelte';
import Dialog from '#lib/components/Dialog.svelte';
import Tabs from '#lib/components/Tabs.svelte';
import Switch from '#lib/components/Switch.svelte';
import Board from '#lib/components/Board.svelte';
import FileUpload from '#lib/components/FileUpload.svelte';
import { isAcceptable, acceptVersion, isEditable } from '#lib/domain/proposals.ts';
import { hasCapacity, reserveSlot } from '#lib/domain/capacity.ts';
import { canRequestRevision } from '#lib/domain/revisions.ts';
import { canRestore } from '#lib/domain/backup.ts';
import { canMove } from '#lib/domain/board.ts';
import { portalAccess, canApprove, canViewCommission } from '#lib/domain/portal.ts';
import { groupByCurrency } from '#lib/money.ts';
import { isSessionUsable, shouldRotate } from '#lib/domain/session-policy.ts';
import { canHijack } from '#lib/auth/exposure.ts';
import { pickLocale, pluralRevisions, formatDate } from '#lib/domain/i18n.ts';

describe('mutation probes', () => {
	test('M01 loading button is disabled and busy', () => {
		render(Button, { props: { label: 'Enviando', loading: true } });
		const b = screen.getByRole('button', { name: /Enviando/ });
		expect(b).toBeDisabled();
		expect(b).toHaveAttribute('aria-busy', 'true');
	});

	test('M02 invalid input exposes aria-invalid', () => {
		render(Input, { props: { label: 'E-mail', name: 'e', error: 'inválido' } });
		expect(screen.getByLabelText('E-mail')).toHaveAttribute('aria-invalid', 'true');
	});

	test('M03 input error is part of the accessible description', () => {
		render(Input, { props: { label: 'E-mail', name: 'e', error: 'inválido', hint: 'dica' } });
		expect(screen.getByLabelText('E-mail')).toHaveAccessibleDescription(/inválido/);
	});

	test('M04 dialog has an accessible name', () => {
		render(Dialog, { props: { open: true, title: 'Detalhe' } });
		expect(screen.getByRole('dialog', { name: 'Detalhe' })).toBeInTheDocument();
	});

	test('M05 tabs use roving tabindex', () => {
		render(Tabs, { props: { items: [{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }], active: 'a' } });
		expect(screen.getByRole('tab', { name: 'A' })).toHaveAttribute('tabindex', '0');
		expect(screen.getByRole('tab', { name: 'B' })).toHaveAttribute('tabindex', '-1');
	});

	test('M06 switch reports its checked state', async () => {
		render(Switch, { props: { label: 'Notificações' } });
		const sw = screen.getByRole('switch');
		await fireEvent.click(sw);
		expect(sw).toHaveAttribute('aria-checked', 'true');
	});

	test('M07 board move select calls onmove', async () => {
		const calls: unknown[] = [];
		render(Board, { props: { columns: [{ id: 'todo', title: 'A fazer', cards: [{ id: 'c1', title: 'Cartão' }] }, { id: 'done', title: 'Feito', cards: [] }], onmove: (...a: unknown[]) => calls.push(a) } });
		await fireEvent.change(screen.getByLabelText(/Mover Cartão para/), { target: { value: 'done' } });
		expect(calls).toEqual([['c1', 'todo', 'done']]);
	});

	test('M08 upload above the limit is rejected', async () => {
		render(FileUpload, { props: { label: 'Anexo', onselect: () => ({ ok: true }) } });
		const input = screen.getByLabelText('Anexo') as HTMLInputElement;
		const big = new File([new Uint8Array(11 * 1024 * 1024)], 'big.png', { type: 'image/png' });
		await fireEvent.change(input, { target: { files: [big] } });
		await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(/Acima de/));
	});

	test('M09 superseded proposal is not acceptable', () => {
		expect(isAcceptable({ id: 'p', version: 1, accepted: false, superseded: true })).toBe(false);
	});

	test('M10 accepted proposal cannot be accepted twice', () => {
		const versions = [{ id: 'p', version: 1, accepted: true, superseded: false }];
		expect(isAcceptable(versions[0])).toBe(false);
		expect(acceptVersion(versions, 'p')).toEqual(versions);
	});

	test('M11 accepted proposal is not editable', () => {
		expect(isEditable({ id: 'p', version: 1, accepted: true, superseded: false })).toBe(false);
	});

	test('M12 full pool has no capacity', () => {
		expect(hasCapacity({ capacity: 2, reserved: 2 })).toBe(false);
	});

	test('M13 reserving on a full pool returns null', () => {
		expect(reserveSlot({ capacity: 1, reserved: 1 })).toBeNull();
	});

	test('M14 revision limit is exclusive', () => {
		expect(canRequestRevision(2, 2)).toBe(false);
		expect(canRequestRevision(2, 1)).toBe(true);
	});

	test('M15 failed backup cannot be restored even when confirmed', () => {
		expect(canRestore({ id: 'b', integrity: 'failed' }, true)).toBe(false);
	});

	test('M16 invalid production transition is refused', () => {
		expect(canMove('closed', 'active')).toBe(false);
		expect(canMove('active', 'in_review')).toBe(true);
	});

	test('M17 grant expires by time even when state says active', () => {
		expect(portalAccess({ state: 'active', expiresAt: '2020-01-01', scope: 'read' }, new Date('2026-12-21'))).toBe('expired');
	});

	test('M18 revoked grant is revoked', () => {
		expect(portalAccess({ state: 'revoked', expiresAt: '2030-01-01', scope: 'read' })).toBe('revoked');
	});

	test('M19 read scope cannot approve', () => {
		expect(canApprove({ state: 'active', expiresAt: '2030-01-01', scope: 'read' })).toBe(false);
	});

	test('M20 portal grant is pinned to its commission', () => {
		expect(canViewCommission('CO-1', 'CO-2')).toBe(false);
	});

	test('M21 currency grouping sums same-currency amounts', () => {
		const grouped = groupByCurrency([{ minor: 1000n, currency: 'BRL' }, { minor: 250n, currency: 'BRL' }]);
		expect(grouped.get('BRL')).toBe(1250n);
	});

	test('M22 revoked session is unusable', () => {
		expect(isSessionUsable({ expiresAt: '2030-01-01', revokedAt: '2026-12-21' })).toBe(false);
	});

	test('M23 expired session is unusable', () => {
		expect(isSessionUsable({ expiresAt: '2020-01-01' }, new Date('2026-12-21'))).toBe(false);
	});

	test('M24 privilege change requires rotation', () => {
		expect(shouldRotate({ expiresAt: '2030-01-01', tokenIssuedAt: '2026-01-01', privilegeChangedAt: '2026-06-01' })).toBe(true);
	});

	test('M25 read-only DB access alone cannot hijack a session', () => {
		expect(canHijack('db-read')).toBe(false);
		expect(canHijack('db-read-and-secret')).toBe(true);
	});

	test('M26 cookie locale has precedence', () => {
		expect(pickLocale('en', 'pt-BR')).toBe('en');
		expect(pickLocale(undefined, 'en-US')).toBe('en');
	});

	test('M27 singular revision uses the singular form', () => {
		expect(pluralRevisions(1, 'pt-BR')).toContain('revisão');
		expect(pluralRevisions(1, 'pt-BR')).not.toContain('revisões');
	});

	test('M28 date formatting follows the locale', () => {
		expect(formatDate('2026-12-21', 'pt-BR')).not.toBe(formatDate('2026-12-21', 'en'));
	});
});
