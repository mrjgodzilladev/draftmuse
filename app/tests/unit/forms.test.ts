import { describe, expect, test } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/svelte';
import Input from '#lib/components/Input.svelte';
import Switch from '#lib/components/Switch.svelte';
import Checkbox from '#lib/components/Checkbox.svelte';
import FileUpload from '#lib/components/FileUpload.svelte';

describe('form components', () => {
	test('Input associates label, hint and error', () => {
		render(Input, { props: { label: 'E-mail', name: 'email', error: 'E-mail inválido.', hint: 'Usado para contato.' } });
		const input = screen.getByLabelText(/E-mail/);
		expect(input).toHaveAttribute('aria-invalid', 'true');
		expect(input).toHaveAccessibleDescription(/E-mail inválido/);
		expect(screen.getByRole('alert')).toHaveTextContent('E-mail inválido.');
	});

	test('Switch toggles aria-checked and exposes its name', async () => {
		render(Switch, { props: { label: 'Receber e-mails' } });
		const sw = screen.getByRole('switch', { name: 'Receber e-mails' });
		expect(sw).toHaveAttribute('aria-checked', 'false');
		await fireEvent.click(sw);
		expect(sw).toHaveAttribute('aria-checked', 'true');
	});

	test('Checkbox is labelled and toggles', async () => {
		render(Checkbox, { props: { label: 'Concordo' } });
		const cb = screen.getByRole('checkbox', { name: 'Concordo' });
		await fireEvent.click(cb);
		expect(cb).toBeChecked();
	});

	test('FileUpload rejects a disallowed type before any persistence', async () => {
		render(FileUpload, { props: { label: 'Anexo', onselect: () => ({ ok: true }) } });
		const input = screen.getByLabelText('Anexo') as HTMLInputElement;
		const bad = new File(['<html>'], 'x.html', { type: 'text/html' });
		await fireEvent.change(input, { target: { files: [bad] } });
		await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(/Tipo não permitido/));
	});

	test('FileUpload validates an accepted file locally and says nothing was persisted', async () => {
		render(FileUpload, { props: { label: 'Anexo', onselect: () => ({ ok: true, message: 'Validado localmente.' }) } });
		const input = screen.getByLabelText('Anexo') as HTMLInputElement;
		const good = new File([new Uint8Array([1, 2, 3])], 'a.png', { type: 'image/png' });
		await fireEvent.change(input, { target: { files: [good] } });
		await waitFor(() => expect(screen.getByText('Validado localmente.')).toBeInTheDocument());
	});
});
