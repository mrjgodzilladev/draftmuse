import { describe, expect, test } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import Button from '#lib/components/Button.svelte';

describe('Button', () => {
	test('renders a label and the primary variant', () => {
		render(Button, { props: { label: 'Salvar', variant: 'primary' } });
		const button = screen.getByRole('button', { name: 'Salvar' });
		expect(button).toHaveClass('primary');
		expect(button).toBeEnabled();
	});

	test('loading disables the button and announces busy', () => {
		render(Button, { props: { label: 'Enviando', loading: true } });
		const button = screen.getByRole('button', { name: /Enviando/ });
		expect(button).toBeDisabled();
		expect(button).toHaveAttribute('aria-busy', 'true');
	});

	test('href renders a link with the same visual contract', () => {
		render(Button, { props: { label: 'Abrir', href: '/board' } });
		const link = screen.getByRole('link', { name: 'Abrir' });
		expect(link).toHaveAttribute('href', '/board');
	});
});
