import { describe, expect, test, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/svelte';
import Tabs from '#lib/components/Tabs.svelte';
import Board from '#lib/components/Board.svelte';
import Dialog from '#lib/components/Dialog.svelte';
import ConfirmationDialog from '#lib/components/ConfirmationDialog.svelte';

describe('interaction components', () => {
	test('Tabs selects by click and by ArrowRight', async () => {
		render(Tabs, { props: { items: [{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }], active: 'a' } });
		const tabA = screen.getByRole('tab', { name: 'A' });
		expect(tabA).toHaveAttribute('aria-selected', 'true');
		await fireEvent.keyDown(tabA, { key: 'ArrowRight' });
		expect(screen.getByRole('tab', { name: 'B' })).toHaveAttribute('aria-selected', 'true');
		await fireEvent.click(screen.getByRole('tab', { name: 'A' }));
		expect(tabA).toHaveAttribute('aria-selected', 'true');
	});

	test('Board offers a keyboard/select alternative to drag-and-drop', async () => {
		const onmove = vi.fn();
		render(Board, { props: {
			columns: [
				{ id: 'todo', title: 'A fazer', cards: [{ id: 'c1', title: 'Cartão 1' }] },
				{ id: 'done', title: 'Feito', cards: [] }
			], onmove } });
		const select = screen.getByLabelText(/Mover Cartão 1 para/);
		await fireEvent.change(select, { target: { value: 'done' } });
		expect(onmove).toHaveBeenCalledWith('c1', 'todo', 'done');
	});

	test('Dialog reflects the open prop and closes', async () => {
		render(Dialog, { props: { open: true, title: 'Detalhe' } });
		const dialog = screen.getByRole('dialog', { name: 'Detalhe' });
		await waitFor(() => expect(dialog).toHaveAttribute('open'));
		await fireEvent.click(screen.getByRole('button', { name: 'Fechar' }));
		await waitFor(() => expect(dialog).not.toHaveAttribute('open'));
	});

	test('ConfirmationDialog calls onconfirm only after confirmation', async () => {
		const onconfirm = vi.fn();
		render(ConfirmationDialog, { props: { open: true, title: 'Excluir', onconfirm } });
		expect(onconfirm).not.toHaveBeenCalled();
		await fireEvent.click(screen.getByRole('button', { name: 'Confirmar' }));
		expect(onconfirm).toHaveBeenCalledTimes(1);
	});
});
