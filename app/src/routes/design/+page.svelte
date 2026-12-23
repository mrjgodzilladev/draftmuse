<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { tokens, breakpoints } from '#lib/tokens/generated/tokens.ts';
	import { d1Contrast } from '#lib/color.ts';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import Card from '#lib/components/Card.svelte';
	import Badge from '#lib/components/Badge.svelte';
	import Button from '#lib/components/Button.svelte';

	const entries = Object.entries(tokens) as [string, string][];
	const group = (prefix: string) => entries.filter(([k]) => k.startsWith(prefix));
	const colorPrimitives = group('primitive-color');
	const semanticColors = group('semantic-').filter(([k]) => !k.includes('font') && !k.includes('text-') && !k.includes('weight') && !k.includes('leading') && !k.includes('tracking') && !k.includes('space') && !k.includes('radius') && !k.includes('border') && !k.includes('shadow') && !k.includes('motion') && !k.includes('ease') && !k.includes('breakpoint') && !k.includes('page') && !k.includes('disabled') && !k.includes('overlay') && !k.includes('selected'));
	const spacing = group('semantic-space');
	const radii = group('semantic-radius');
	const typeScale = group('semantic-text-').filter(([k]) => !k.includes('muted'));
	const components = group('component-');
</script>

<PageHeader title={m.design_title()} description="Tokens em três níveis. Fonte de verdade: tokens.json → gerador → CSS e TS. A base é a D1 real, não uma descrição.">
	<Button href="/design/components">Galeria de componentes</Button>
</PageHeader>

<Card title="Níveis de token">
	<div class="levels">
		<div><Badge tone="accent">Primitivo</Badge><p class="small">Valores crus da D1: cores, fontes, tamanhos, raios, durações.</p></div>
		<div><Badge tone="accent">Semântico</Badge><p class="small">Aliases por intenção: bg, surface, text, border, accent, estados.</p></div>
		<div><Badge tone="accent">Componente</Badge><p class="small">Só quando há consumidor real: botão, card, input, drawer, toast.</p></div>
	</div>
	<p class="muted small">{entries.length} tokens gerados. Nada de abstração sem uso.</p>
</Card>

<div class="grid two-col">
	<Card title="Cores primitivas (D1)">
		<ul class="swatches">
			{#each colorPrimitives as [name, value] (name)}
				<li><span class="chip" style:background={value}></span><span class="mono small">{name.replace('primitive-color-', '')}</span><span class="muted small">{value}</span></li>
			{/each}
		</ul>
	</Card>
	<Card title="Matriz de contraste (WCAG 2.x)">
		<table class="matrix">
			<thead><tr><th>Par</th><th>Ratio</th><th>AA normal</th><th>AA grande</th></tr></thead>
			<tbody>
				{#each d1Contrast as p (p.name)}
					<tr><td>{p.name}</td><td>{p.ratio}:1</td><td>{p.aaNormal ? '✓' : '✗'}</td><td>{p.aaLarge ? '✓' : '✗'}</td></tr>
				{/each}
			</tbody>
		</table>
		<p class="muted small">Calculado dos hex reais da D1. Menor par: {Math.min(...d1Contrast.map((p) => p.ratio))}:1.</p>
	</Card>
</div>

<Card title="Cores semânticas">
	<div class="chips">
		{#each semanticColors as [name, value] (name)}
			<span class="chip-line"><span class="dot" style:background={value.startsWith('#') ? value : 'var(--dm-' + name + ')'}></span><span class="mono small">{name}</span></span>
		{/each}
	</div>
</Card>

<div class="grid two-col">
	<Card title="Escala tipográfica">
		{#each typeScale as [name, value] (name)}
			<p class="type-row"><span class="mono small">{name.replace('semantic-', '')}</span><span style:font-size={value}>{value}</span></p>
		{/each}
		<p class="muted small">Base 15px/1.5 da D1. Inter referenciada por nome; nenhuma fonte embarcada.</p>
	</Card>
	<Card title="Espaçamento e raios">
		<ul class="list">
			{#each spacing as [name, value] (name)}<li><span class="mono small">{name.replace('semantic-', '')}</span><span>{value}</span></li>{/each}
		</ul>
		<ul class="list">
			{#each radii as [name, value] (name)}<li><span class="mono small">{name.replace('semantic-', '')}</span><span>{value}</span></li>{/each}
		</ul>
	</Card>
</div>

<Card title="Tokens de componente">
	<table class="matrix">
		<thead><tr><th>Token</th><th>Valor</th></tr></thead>
		<tbody>{#each components as [name, value] (name)}<tr><td class="mono">{name}</td><td>{value}</td></tr>{/each}</tbody>
	</table>
</Card>

<Card title="Breakpoints e movimento">
	<p class="small">Breakpoints: md = {breakpoints.md} · sm = {breakpoints.sm}. Media queries usam valores literais, pois CSS não aceita var() em @media.</p>
	<p class="small">Movimento: a D1 não tinha transições explícitas. Extensões de 120/180 ms são usadas apenas em drawer/toast, respeitando reduced motion.</p>
</Card>

<style>
	.levels { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem; }
	.swatches { list-style: none; padding: 0; margin: 0; display: grid; gap: 0.35rem; }
	.swatches li { display: flex; gap: 0.5rem; align-items: center; }
	.chip { width: 22px; height: 22px; border-radius: 6px; border: 1px solid var(--dm-semantic-border); display: inline-block; }
	.matrix { width: 100%; border-collapse: collapse; font-size: var(--dm-semantic-text-xs); }
	.matrix th, .matrix td { text-align: left; padding: 0.35rem; border-bottom: 1px solid var(--dm-semantic-border); }
	.chips { display: flex; flex-wrap: wrap; gap: 0.6rem; }
	.chip-line { display: inline-flex; align-items: center; gap: 0.3rem; }
	.dot { width: 14px; height: 14px; border-radius: 50%; border: 1px solid var(--dm-semantic-border); display: inline-block; }
	.type-row { display: flex; justify-content: space-between; gap: 1rem; align-items: baseline; border-bottom: 1px solid var(--dm-semantic-border); padding-bottom: 0.25rem; }
	.list { list-style: none; padding: 0; margin: 0 0 0.8rem; display: grid; gap: 0.25rem; }
	.list li { display: flex; justify-content: space-between; border-bottom: 1px solid var(--dm-semantic-border); font-size: var(--dm-semantic-text-sm); }
</style>
