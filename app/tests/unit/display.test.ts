import { describe, expect, test } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import MoneyDisplay from '#lib/components/MoneyDisplay.svelte';
import CapacityIndicator from '#lib/components/CapacityIndicator.svelte';
import StatusBadge from '#lib/components/StatusBadge.svelte';
import DataTable from '#lib/components/DataTable.svelte';
import Pagination from '#lib/components/Pagination.svelte';

describe('display components', () => {
	test('MoneyDisplay formats exact minor units per currency', () => {
		const { unmount } = render(MoneyDisplay, { props: { minor: 123456n, currency: 'BRL' } });
		expect(screen.getByText('1.234,56 BRL')).toBeInTheDocument();
		unmount();
		render(MoneyDisplay, { props: { minor: 1200n, currency: 'JPY' } });
		expect(screen.getByText('1.200 JPY')).toBeInTheDocument();
	});

	test('CapacityIndicator exposes progressbar values and the full state', () => {
		render(CapacityIndicator, { props: { capacity: 2, reserved: 2 } });
		const bar = screen.getByRole('progressbar');
		expect(bar).toHaveAttribute('aria-valuemax', '2');
		expect(bar).toHaveAttribute('aria-valuenow', '2');
		expect(screen.getByText('Capacidade esgotada.')).toBeInTheDocument();
	});

	test('StatusBadge maps a production status without financial meaning', () => {
		render(StatusBadge, { props: { status: 'active' } });
		expect(screen.getByText('Em produção')).toBeInTheDocument();
	});

	test('DataTable renders a caption and the empty row', () => {
		render(DataTable, { props: { caption: 'Tabela vazia', columns: [{ key: 'a', label: 'A' }], rows: [] } });
		expect(screen.getByRole('table', { name: 'Tabela vazia' })).toBeInTheDocument();
		expect(screen.getByText('Sem registros.')).toBeInTheDocument();
	});

	test('Pagination disables previous on page 1 and moves next', async () => {
		render(Pagination, { props: { page: 1, totalPages: 3 } });
		expect(screen.getByRole('button', { name: 'Página anterior' })).toBeDisabled();
		await fireEvent.click(screen.getByRole('button', { name: 'Próxima página' }));
		expect(screen.getByRole('button', { name: '2' })).toHaveAttribute('aria-current', 'page');
	});
});
