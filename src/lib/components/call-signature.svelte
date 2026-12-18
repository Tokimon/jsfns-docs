<script lang="ts">
	const { name, params }: { name: string; params: string[] } = $props();
</script>

{name}({#each params as param, index (index)}
	{index > 0 ? ', ' : ''}<b>{param}</b>
{/each})

<style>
	b {
		font-size: 0.8em;
		font-weight: normal;
		color: var(--param-color, var(--light-gray));
	}
</style>
