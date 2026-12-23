import { defineConfig } from '@playwright/test';
import { resolve } from 'node:path';

const evidence = resolve('test-results/evidence');

export default defineConfig({
	testDir: './tests/e2e',
	timeout: 90_000,
	expect: { timeout: 10_000 },
	fullyParallel: false,
	workers: 1,
	reporter: [['list'], ['json', { outputFile: `${evidence}/playwright-report.json` }]],
	use: {
		baseURL: 'http://127.0.0.1:4173',
		// Portable: the bundled Playwright browser by default; a system browser can
		// be injected (the local lab uses /usr/bin/chromium).
		launchOptions: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE
			? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE }
			: {},
		trace: 'off',
		screenshot: 'off'
	},
	webServer: {
		command: 'npm run build && PORT=4173 HOST=127.0.0.1 node build',
		url: 'http://127.0.0.1:4173',
		reuseExistingServer: false,
		timeout: 180_000,
		stdout: 'ignore',
		stderr: 'pipe'
	},
	projects: [{ name: 'chromium-system', use: { browserName: 'chromium' } }]
});
