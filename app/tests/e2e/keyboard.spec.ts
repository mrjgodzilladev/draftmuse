import { test, expect } from '@playwright/test';

test.describe('keyboard', () => {
	test('skip link is first, focuses main content', async ({ page }) => {
		await page.goto('/');
		await page.keyboard.press('Tab');
		const skip = page.locator(':focus');
		await expect(skip).toHaveText('Pular para o conteúdo');
		await page.keyboard.press('Enter');
		await expect(page).toHaveURL(/#main/);
		await expect(page.locator('#main')).toBeFocused();
	});

	test('dialog closes with Escape and returns focus to the trigger', async ({ page }) => {
		await page.goto('/design/components');
		const trigger = page.getByRole('button', { name: 'Abrir Dialog' });
		await trigger.click();
		const dialog = page.getByRole('dialog', { name: 'Dialog de exemplo' });
		await expect(dialog).toBeVisible();
		await page.keyboard.press('Escape');
		await expect(dialog).toBeHidden();
		await expect(trigger).toBeFocused();
	});

	test('tabs support ArrowRight and Home', async ({ page }) => {
		await page.goto('/design/components');
		const tokens = page.getByRole('tab', { name: 'Tokens' });
		await tokens.focus();
		await page.keyboard.press('ArrowRight');
		await expect(page.getByRole('tab', { name: 'Componentes' })).toHaveAttribute('aria-selected', 'true');
		await expect(page.getByRole('tab', { name: 'Componentes' })).toBeFocused();
		await page.keyboard.press('Home');
		await expect(tokens).toHaveAttribute('aria-selected', 'true');
	});

	test('board move is operable without a pointer drag', async ({ page }) => {
		await page.goto('/board');
		const move = page.getByLabel(/Mover .* para/).first();
		await move.selectOption('quoted');
		await expect(page.getByRole('status').filter({ hasText: /Estado alterado localmente/ })).toBeVisible();
	});
});
