// CD-GOV-004B · genera los artefactos de Paraglide con el mismo plugin y las
// mismas opciones que usa el build de Vite, sin compilar la aplicación.
// Uso: node scripts/generate-paraglide.mjs
import { build } from 'vite';
import { paraglideVitePlugin } from '@inlang/paraglide-js';

const virtualEntry = 'virtual:paraglide-generation-entry';

const entryPlugin = {
	name: 'paraglide-generation-entry',
	resolveId(id) {
		if (id === virtualEntry) return '\0' + virtualEntry;
	},
	load(id) {
		if (id === '\0' + virtualEntry) return 'export {};';
	}
};

await build({
	configFile: false,
	root: process.cwd(),
	logLevel: 'warn',
	plugins: [
		entryPlugin,
		paraglideVitePlugin({
			project: './project.inlang',
			outdir: './src/lib/paraglide',
			emitTsDeclarations: true,
			strategy: ['cookie', 'baseLocale', 'preferredLanguage']
		})
	],
	build: {
		write: false,
		rollupOptions: { input: virtualEntry }
	}
});
