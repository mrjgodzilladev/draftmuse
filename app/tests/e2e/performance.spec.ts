import { test, expect } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const OUT = resolve('test-results/performance');
const ROUTES = ['/', '/board', '/lab/scale?n=10', '/lab/scale?n=100', '/lab/scale?n=1000'];
const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];

test.describe.configure({ mode: 'serial' });

test('lab performance: LCP, CLS, TBT and transfer size', async ({ page }) => {
	const results: Record<string, unknown>[] = [];
	for (const route of ROUTES) {
		const runs: { lcp: number; cls: number; tbt: number; transfer: number }[] = [];
		for (let i = 0; i < 3; i++) {
			await page.addInitScript(() => {
				(window as unknown as { __perf: { lcp: number; cls: number; tbt: number } }).__perf = { lcp: 0, cls: 0, tbt: 0 };
				new PerformanceObserver((list) => {
					for (const e of list.getEntries()) (window as unknown as { __perf: { lcp: number } }).__perf.lcp = e.startTime;
				}).observe({ type: 'largest-contentful-paint', buffered: true });
				new PerformanceObserver((list) => {
					for (const e of list.getEntries()) {
						const shift = e as PerformanceEntry & { value: number; hadRecentInput: boolean };
						if (!shift.hadRecentInput) (window as unknown as { __perf: { cls: number } }).__perf.cls += shift.value;
					}
				}).observe({ type: 'layout-shift', buffered: true });
				new PerformanceObserver((list) => {
					for (const e of list.getEntries()) (window as unknown as { __perf: { tbt: number } }).__perf.tbt += Math.max(0, e.duration - 50);
				}).observe({ type: 'longtask', buffered: true });
			});
			await page.goto(route);
			await page.waitForLoadState('networkidle');
			await page.waitForTimeout(400);
			const perf = await page.evaluate(() => {
				const p = (window as unknown as { __perf: { lcp: number; cls: number; tbt: number } }).__perf;
				const resources = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
				const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
				const transfer = resources.reduce((sum, r) => sum + (r.transferSize || 0), 0) + (nav?.transferSize || 0);
				return { ...p, transfer, jsBytes: resources.filter((r) => r.name.endsWith('.js')).reduce((s, r) => s + (r.transferSize || 0), 0),
					cssBytes: resources.filter((r) => r.name.endsWith('.css')).reduce((s, r) => s + (r.transferSize || 0), 0) };
			});
			runs.push({ lcp: perf.lcp, cls: perf.cls, tbt: perf.tbt, transfer: perf.transfer });
			await page.reload();
		}
		results.push({ route, runs: 3,
			lcpMs: Math.round(median(runs.map((r) => r.lcp))), cls: +median(runs.map((r) => r.cls)).toFixed(4),
			tbtMs: Math.round(median(runs.map((r) => r.tbt))), transferBytes: median(runs.map((r) => r.transfer)) });
		await page.goto('about:blank');
	}
	await mkdir(OUT, { recursive: true });
	await writeFile(resolve(OUT, 'performance-results.json'), JSON.stringify({ measuredAt: new Date().toISOString(),
		environment: 'Chromium system 158 headless, localhost adapter-node, no network throttling, 1280x900',
		note: 'Laboratory values only. TBT is not field INP.', results }, null, 2));
	for (const r of results) console.log(JSON.stringify(r));
	const baseline = results.find((r) => r.route === '/');
	expect(Number(baseline?.lcpMs)).toBeLessThanOrEqual(2500);
	expect(Number(baseline?.cls)).toBeLessThanOrEqual(0.1);
	expect(Number(baseline?.tbtMs)).toBeLessThanOrEqual(200);
});
