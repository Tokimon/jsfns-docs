<script>
	import { resolve } from '$app/paths';

	const { data } = $props();
</script>

<svelte:head>
	<title>@jsfns</title>
</svelte:head>

<main>
	<h1>@jsfns</h1>
	{#each data.packages as { name, version } (name)}
		<a class="package-link" href={resolve('/[package]/[version]', { package: name, version })}
			>{name} <small>v{version}</small></a
		>
	{/each}
</main>

<style>
	main {
		min-height: 100vh;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: 50px;
	}

	.package-link {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 8px;
		border: 1px solid var(--border-color);
		border-radius: 0.5rem;
		background: var(--card-bg-color);
		box-shadow: var(--card-shadow);
		height: 100px;
		width: 100px;
		font-size: 20px;
		font-weight: 600;
		text-decoration: none;
		transition: var(--card-transition);
		color: var(--text-color);

		& small {
			color: var(--highlight-contrast);
			font-size: 10px;
			position: absolute;
			translate: 0 -130%;
			margin: 0 auto;
			opacity: 0;
			transition:
				opacity 0.2s,
				translate 0.5s;
		}

		&:hover,
		&:focus-visible {
			text-decoration: none;
			/* Small boxes need a bigger lift to read as floating */
			scale: calc(1 + (var(--card-float-scale) - 1) * 3);
			background: var(--card-hover-bg-color);
			border-color: var(--highlight);
			box-shadow: var(--card-shadow-float);

			& small {
				opacity: 1;
				translate: 0 -230%;
			}
		}
	}
</style>
