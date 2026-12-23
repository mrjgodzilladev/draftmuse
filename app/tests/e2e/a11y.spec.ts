import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { ROUTES } from './routes.ts';

for (const route of ROUTES) {
	test(`axe · ${route}`, async ({ page }) => {
		await page.goto(route);
		await page.waitForLoadState('networkidle');
		const results = await new AxeBuilder({ page })
			.withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
			.analyze();
		const summary = results.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length, help: v.help }));
		expect(summary, JSON.stringify(summary, null, 2)).toEqual([]);
	});
}
