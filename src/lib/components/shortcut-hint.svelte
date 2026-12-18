<!--
	Keyboard shortcut keys, hidden until the parent sets `--shortcut-hint-shown: 1` on an ancestor.
	Shown only on keyboard focus, as that's when the shortcut is wanted.
-->
<script lang="ts">
	const { keys }: { keys: string[] } = $props();
</script>

<span class="shortcut-hint" aria-hidden="true">
	{#each keys as key (key)}<kbd>{key}</kbd>{/each}
</span>

<style>
	.shortcut-hint {
		--shown: var(--shortcut-hint-shown, 0);
		display: flex;
		gap: 0.2rem;
		padding: 0.2rem 0.3rem;
		border-radius: 0.3rem;
		background: var(--dark-1);
		box-shadow: var(--card-shadow);
		opacity: var(--shown);
		translate: 0 calc((1 - var(--shown)) * -0.2rem);
		pointer-events: none;
		transition:
			opacity 150ms ease-out,
			translate 150ms ease-out;
	}

	kbd {
		font: inherit;
		font-size: 0.75rem;
		line-height: 1;
		padding: 0.15rem 0.3rem;
		border: 1px solid var(--border-color);
		border-radius: 0.2rem;
		color: var(--light-gray);
	}
</style>
