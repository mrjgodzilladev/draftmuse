import { test } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { ROUTES, slug } from './routes.ts';

const OUT = process.env.E2E_SCREENSHOT_DIR
	? resolve(process.env.E2E_SCREENSHOT_DIR)
	: resolve('test-results/screenshots');
const WIDTHS = [320, 768, 1440];

test.describe('visual evidence', () => {
	for (const route of ROUTES) {
		test(`screenshots · ${route}`, async ({ page }) => {
			for (const width of WIDTHS) {
				const dir = resolve(OUT, slug(route), String(width));
				await mkdir(dir, { recursive: true });
				await page.setViewportSize({ width, height: width < 640 ? 800 : 900 });
				await page.goto(route);
				await page.waitForLoadState('networkidle');
				await page.screenshot({ path: resolve(dir, 'default.png'), fullPage: true });
			}
		});
	}

	const STATES: { route: string; state: string; action: (p: import('@playwright/test').Page) => Promise<void> }[] = [
		{ route: '/clients', state: 'dialog-new-client', action: async (p) => { await p.getByRole('button', { name: 'Novo cliente' }).click(); } },
		{ route: '/design/components', state: 'dialog-open', action: async (p) => { await p.getByRole('button', { name: 'Abrir Dialog' }).click(); } },
		{ route: '/backup', state: 'restore-confirmation', action: async (p) => { await p.getByRole('button', { name: /Restaurar demonstrativamente/ }).click(); } },
		{ route: '/services', state: 'capacity-refused', action: async (p) => { await p.getByRole('button', { name: 'Reservar vaga' }).first().click(); } }
	];
	for (const s of STATES) {
		test(`state · ${s.state}`, async ({ page }) => {
			await page.setViewportSize({ width: 1280, height: 900 });
			await page.goto(s.route);
			await page.waitForLoadState('networkidle');
			await s.action(page);
			const dir = resolve(OUT, slug(s.route), '1280');
			await mkdir(dir, { recursive: true });
			await page.screenshot({ path: resolve(dir, `${s.state}.png`), fullPage: true });
		});
	}
});
