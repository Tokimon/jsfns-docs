<script lang="ts">
	import { fuzzySearch } from 'jsfns-core-latest/fuzzySearch';
	import { afterNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import ModuleSection from '#lib/components/module-section.svelte';
	import PackageVersion from '#lib/components/package-version.svelte';
	import PageTitle from '#lib/components/page-title.svelte';
	import SearchInput from '#lib/components/search-input.svelte';
	import { findGridNeighbor, isArrowKey } from '#lib/utils/grid-navigation.js';
	import { setupModuleTransition } from '#lib/utils/module-transition.js';

	import 'highlight.js/styles/github-dark.css';

	const { data, children } = $props();

	const modulePageOpen = $derived(page.params.module !== undefined);

	// Since @jsfns/core 4, `fuzzySearch` only matches at the start of the input, so try it from
	// each word of the name as well: "case" finds camelCase, "hex" finds RGBToHex
	const wordStarts = (name: string) =>
		name.split(/(?=[A-Z])/).map((_, index, words) => words.slice(index).join(''));

	let search = $state('');
	const modules = $derived(
		search
			? data.modules.filter((m) => wordStarts(m.name).some((part) => fuzzySearch(part, search)))
			: data.modules,
	);

	let modulesEl: HTMLUListElement | undefined = $state();

	setupModuleTransition(
		(name) => modulesEl?.querySelector<HTMLElement>(`[data-module="${CSS.escape(name)}"]`) ?? null,
	);

	function focusFirstModule(options?: FocusOptions) {
		const first = modulesEl?.querySelector<HTMLElement>('.module-link');
		if (!first) return;

		first.focus({ preventScroll: true, ...options });
		first.closest('li')?.scrollIntoView({ block: 'nearest' });
	}

	// On arriving at the list, the arrow keys work right away. Not when closing a module page,
	// as that puts the focus back on its card, nor when the focus is somewhere already.
	afterNavigate(({ from }) => {
		if (modulePageOpen || from?.params?.module) return;
		if (document.activeElement && document.activeElement !== document.body) return;

		// Without the focus style, which would look like a hovered card until a key is pressed
		focusFirstModule({ focusVisible: false });
	});

	function handleArrowNavigation(e: KeyboardEvent) {
		if (!isArrowKey(e.key) || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;

		// Only when a card itself has focus, not a link or button inside it
		const link = e.target as HTMLElement;
		if (!link.classList.contains('module-link')) return;

		const items = Array.from((e.currentTarget as HTMLElement).children) as HTMLElement[];
		const index = items.findIndex((li) => li.contains(link));
		if (index < 0) return;

		// Also at an edge, so the arrow doesn't scroll the list instead
		e.preventDefault();

		const target = findGridNeighbor(items, index, e.key);
		const targetLink = target?.querySelector<HTMLElement>('.module-link');
		if (!target || !targetLink) return;

		targetLink.focus({ preventScroll: true });
		target.scrollIntoView({ block: 'nearest' });
	}
</script>

<svelte:head>
	<title>@jsfns/{data.packageName} v. {data.version}</title>
</svelte:head>

<main class="page">
	<header class="header">
		<PageTitle packageName={data.packageName} />

		<SearchInput bind:search onarrowdown={focusFirstModule} disabled={modulePageOpen} />

		<PackageVersion
			packageName={data.packageName}
			allVersions={data.allVersions}
			version={data.version}
		/>

		<a
			target="_blank"
			href="https://www.npmjs.com/package/@jsfns/{data.packageName}"
			class="repository"
		>
			<img src="https://static.npmjs.com/f1786e9b7cba9753ca7b9c40e8b98f67.png" alt="npm" />
		</a>

		<a
			target="_blank"
			href="https://github.com/Tokimon/jsfns/tree/main/packages/{data.packageName}"
			class="repository"
		>
			<img src="https://github.githubassets.com/favicons/favicon-dark.svg" alt="Github" />
		</a>
	</header>

	<ul
		class="modules"
		bind:this={modulesEl}
		inert={modulePageOpen}
		onkeydown={handleArrowNavigation}
	>
		{#each modules as module (module.name)}
			<li>
				<ModuleSection {module} packageName={data.packageName} version={data.version} />
			</li>
		{/each}
	</ul>

	<!-- The module page: a dialog anchored on top of the list -->
	{@render children()}
</main>

<style>
	.page {
		display: grid;
		grid-template-rows: auto minmax(0, 1fr);
		grid-template-columns: minmax(0, 1fr);
		height: 100dvh;
	}

	.header {
		background-color: var(--header-bg-color);
		color: white;
		padding: 0 2rem;
		height: 4rem;
		display: flex;
		align-items: center;
		gap: 15px;
		box-shadow: 0 0 1rem var(--dark-1);
		position: relative;
		z-index: 9;

		@media (width < 740px) {
			gap: 0.75rem;
			padding-inline: 1rem;
		}
	}

	.repository {
		flex: 0 0 auto;
		border-radius: 0.3rem;

		&:focus-visible {
			outline: 2px solid var(--highlight-contrast);
			outline-offset: 3px;
		}
	}

	.repository img {
		width: 1.8rem;
		aspect-ratio: 1;
	}

	.modules {
		/* The module page is placed over this area */
		anchor-name: --modules;
		margin: 0;
		padding: 1.5rem;
		overflow: auto;
		position: relative;
		list-style: none;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 40rem), auto));
		gap: 1rem;
		align-content: start;

		li {
			display: flex;
		}

		/* A module page is open on top */
		&[inert] {
			opacity: 0.4;
		}
	}
</style>
