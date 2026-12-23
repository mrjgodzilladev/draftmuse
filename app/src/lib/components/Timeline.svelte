<script lang="ts">
	let { items }: { items: { id: string; title: string; time: string; description?: string; status?: string }[] } = $props();
</script>

<ol class="timeline">
	{#each items as item (item.id)}
		<li>
			<span class="dot" aria-hidden="true"></span>
			<time>{item.time}</time>
			<strong>{item.title}</strong>
			{#if item.description}<p class="muted small">{item.description}</p>{/if}
			{#if item.status}<span class="badge">{item.status}</span>{/if}
		</li>
	{/each}
</ol>

<style>
	.timeline { list-style: none; padding: 0; margin: 0; display: grid; gap: 0.55rem; }
	li { border-left: 2px solid var(--dm-semantic-border); padding-left: 0.7rem; font-size: var(--dm-semantic-text-sm); position: relative; }
	time { color: var(--dm-semantic-text-muted); font-size: var(--dm-semantic-text-xs); display: block; }
	strong { display: block; }
	.dot { position: absolute; left: -5px; top: 0.35rem; width: 8px; height: 8px; border-radius: 50%; background: var(--dm-semantic-accent); }
	p { margin: 0.15rem 0; }
	.badge { border: 1px solid var(--dm-semantic-border); border-radius: 999px; padding: 0.05rem 0.4rem; font-size: 0.7rem; }
</style>
