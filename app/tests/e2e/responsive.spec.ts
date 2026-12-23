import { test, expect } from '@playwright/test';

const WIDTHS = [320, 360, 390, 430, 640, 768, 1024, 1280, 1440, 1920];
const ROUTES = ['/', '/board', '/clients', '/services', '/proposals/CO-001', '/deliveries/CO-001', '/design/components', '/portal/demo-active', '/backup'];

for (const route of ROUTES) {
	test(`no global horizontal overflow · ${route}`, async ({ page }) => {
		page.setDefaultTimeout(15_000);
		for (const width of WIDTHS) {
			await page.setViewportSize({ width, height: 900 });
			await page.goto(route);
			await page.waitForLoadState('networkidle');
			const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
			expect(overflow, `route ${route} at ${width}px overflows by ${overflow}px`).toBeLessThanOrEqual(1);
		}
	});
}
