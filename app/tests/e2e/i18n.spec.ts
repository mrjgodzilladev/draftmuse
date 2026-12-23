import { test, expect } from '@playwright/test';

test.describe('i18n', () => {
	test('cookie strategy switches PT-BR and EN without changing the data', async ({ page, context }) => {
		await context.addCookies([{ name: 'PARAGLIDE_LOCALE', value: 'en', domain: '127.0.0.1', path: '/' }]);
		await page.goto('/');
		await expect(page.getByRole('heading', { level: 1 })).toHaveText('Overview');
		await expect(page.getByRole('link', { name: /Board/ }).first()).toBeVisible();

		await context.addCookies([{ name: 'PARAGLIDE_LOCALE', value: 'pt-BR', domain: '127.0.0.1', path: '/' }]);
		await page.reload();
		await expect(page.getByRole('heading', { level: 1 })).toHaveText('Visão geral');
		await expect(page.getByRole('link', { name: /Quadro/ }).first()).toBeVisible();
	});

	test('English board keeps the same commission data', async ({ page, context }) => {
		await context.addCookies([{ name: 'PARAGLIDE_LOCALE', value: 'en', domain: '127.0.0.1', path: '/' }]);
		await page.goto('/board');
		await expect(page.getByRole('heading', { level: 1 })).toHaveText('Commission board');
		await expect(page.getByRole('heading', { name: 'Feiticeira da maré' })).toBeVisible();
	});

	test('html lang reflects the base document and does not invent a native review', async ({ page }) => {
		await page.goto('/');
		await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
	});
});
