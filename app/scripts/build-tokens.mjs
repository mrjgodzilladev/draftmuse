#!/usr/bin/env node
// Generates CSS custom properties and a typed TS module from tokens.json (single source of truth).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const data = JSON.parse(readFileSync(join(root, 'src/lib/tokens/tokens.json'), 'utf8'));

const kebab = (s) => s.replace(/[^a-zA-Z0-9]+/g, '-').replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
const lines = ['/* GENERATED from tokens.json by scripts/build-tokens.mjs. Do not edit by hand. */', ':root {'];

function walk(group, prefix, level) {
  for (const [name, raw] of Object.entries(group)) {
    const [value, origin] = Array.isArray(raw) ? raw : [raw, ''];
    const key = kebab(name);
    if (typeof value === 'object') { walk(value, prefix ? `${prefix}-${key}` : key, level); continue; }
    lines.push(`  --dm-${[level, prefix, key].filter(Boolean).join('-')}: ${value}; /* ${origin} */`);
  }
}
for (const [level, group] of Object.entries(data)) {
  if (level === 'meta') continue;
  walk(group, '', level);
}
lines.push('}', '');
mkdirSync(join(root, 'src/lib/tokens/generated'), { recursive: true });
writeFileSync(join(root, 'src/lib/tokens/generated/tokens.css'), lines.join('\n'));

const flat = {};
function flatten(group, prefix, level) {
  for (const [name, raw] of Object.entries(group)) {
    const [value] = Array.isArray(raw) ? raw : [raw];
    if (typeof value === 'object') { flatten(value, `${prefix}${kebab(name)}-`, level); continue; }
    flat[`${level}-${prefix}${kebab(name)}`] = value;
  }
}
for (const [level, group] of Object.entries(data)) if (level !== 'meta') flatten(group, '', level);
const ts = `// GENERATED from tokens.json. Do not edit by hand.
export const tokens = ${JSON.stringify(flat, null, 2)} as const;
export type TokenName = keyof typeof tokens;
export const cssVar = (name: TokenName) => \`var(--dm-\${name})\` as const;
export const breakpoints = { md: ${JSON.stringify(data.semantic['breakpoint-md'][0])}, sm: ${JSON.stringify(data.semantic['breakpoint-sm'][0])} } as const;
`;
writeFileSync(join(root, 'src/lib/tokens/generated/tokens.ts'), ts);
console.log(`generated ${Object.keys(flat).length} tokens`);
