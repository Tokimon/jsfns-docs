<script lang="ts">
	import CloseIcon from '#lib/components/icons/close-icon.svelte';
	import SearchIcon from '#lib/components/icons/search-icon.svelte';
	import { browser } from '$app/env';

	type Props = {
		search: string;
		/** Called when ArrowDown is pressed in the field, e.g. to move focus to the results */
		onarrowdown?: () => void;
		disabled?: boolean;
	};
	let { search = $bindable(), onarrowdown, disabled = false }: Props = $props();

	const id = $props.id();
	let inputEl: HTMLInputElement;

	// Not `userAgent`, as that's another device in the device mode of the dev tools
	const isMac = browser && /Mac|iPhone|iPad/.test(navigator.platform);

	const clearFilter = () => (search = '');

	function onInputKeydown(e: KeyboardEvent) {
		const hasModifier = e.ctrlKey || e.metaKey || e.altKey;
		if (hasModifier) return;

		if (e.key === 'ArrowDown' && onarrowdown && !e.shiftKey) {
			e.preventDefault();
			onarrowdown();
			return;
		}

		if (e.key === 'Delete' || e.key === 'Escape') {
			e.preventDefault();
			clearFilter();

			if (e.key === 'Escape') inputEl.blur();
		}
	}

	function onWindowKeyDown(e: KeyboardEvent) {
		if (e.repeat || disabled) return;

		const hasModifier = isMac ? e.metaKey : e.ctrlKey;

		if (hasModifier && e.key.toLowerCase() === 'k') {
			e.preventDefault();
			inputEl.focus();
		}
	}
</script>

<svelte:window onkeydown={onWindowKeyDown} />

<!-- Only on narrow screens: focusing the field is what shows it, so ⌘K and Tab do that too -->
<label class="toggle" for={id}><SearchIcon /></label>

<label class="field">
	<input
		{id}
		{disabled}
		aria-label="Search modules"
		name="menu-filter"
		type="text"
		autocomplete="off"
		placeholder="search..."
		onkeydown={onInputKeydown}
		bind:value={search}
		bind:this={inputEl}
	/>

	<kbd>
		<!-- The prerendered HTML can't know which one it is -->
		{#if browser}[{isMac ? '⌘K' : 'Ctrl-K'}]{/if}
	</kbd>

	<!-- Safari doesn't focus a clicked button, so the field has to keep the focus or the button hides -->
	<button
		class="clear-filter"
		{disabled}
		onmousedown={(e) => e.preventDefault()}
		onclick={clearFilter}
		aria-label="clear filter"
	>
		<CloseIcon />
	</button>
</label>

<style>
	.toggle {
		display: none;
		width: 1.6rem;
		margin-inline-start: auto;
		color: var(--highlight-contrast);
		cursor: pointer;

		:global(svg) {
			display: block;
		}
	}

	/* Same as the list, which is disabled together with the search */
	.field:has(input:disabled),
	.toggle:has(+ .field input:disabled) {
		opacity: 0.4;
		pointer-events: none;
	}

	.field {
		display: grid;
		grid-template-columns: 1fr auto;
		align-items: center;
		border: 1px solid var(--highlight);
		border-radius: 0.5rem;
		flex: 1 1 auto;
		margin-inline: auto;
		min-width: 20rem;
		max-width: 35rem;

		input {
			background-color: transparent;
			border: none;
			padding-inline: 0.5rem 2.5rem;
			height: 2.5rem;
			color: var(--text-color);
			font-size: 1rem;
			grid-column: 1/3;
			grid-row: 1/1;
			outline: none;

			&::placeholder {
				color: var(--text-neutral-color);
			}
		}

		kbd {
			pointer-events: none;
			font-size: 1rem;
			color: var(--highlight-contrast);
			padding: 0 0.5em;
			grid-column: 2/2;
			grid-row: 1/1;
			transition: opacity 0.2s ease;
			white-space: nowrap;
		}

		.clear-filter {
			padding: 0.2rem;
			background: none;
			border: none;
			cursor: pointer;
			grid-column: 2/2;
			grid-row: 1/1;
			transition: opacity 0.2s ease;
			justify-self: end;
			width: 2rem;
			height: 2rem;
			color: var(--highlight-contrast);
		}

		&:has(input:placeholder-shown),
		&:not(:focus-within) {
			.clear-filter {
				opacity: 0;
				pointer-events: none;
			}
		}

		&:focus-within {
			border-color: var(--highlight-contrast);
			kbd {
				opacity: 0;
			}
		}
	}

	@media (width < 740px) {
		.toggle {
			display: block;
			border-radius: 0.3rem;

			/* A click on it then just takes the focus away from the field, which hides it again */
			&:has(+ .field:focus-within) {
				pointer-events: none;
			}

			/* There's a filter, also when the field is hidden */
			&:has(+ .field input:not(:placeholder-shown)) {
				color: var(--white);
				background-color: var(--highlight);
				box-shadow: 0 0 0 0.3rem var(--highlight);
			}
		}

		/* A drawer on top of the content, sliding out from below the bar */
		.field {
			position: absolute;
			inset: 100% 0 auto;
			min-width: 0;
			max-width: none;
			padding: 0.4rem 0.5rem;
			border-width: 0 0 1px;
			border-radius: 0;
			background-color: var(--header-bg-color);
			box-shadow: var(--card-shadow);
			/* The negative inset leaves room for the shadow */
			clip-path: inset(0 0 -1rem);
			transition:
				translate 250ms var(--ease-out),
				clip-path 250ms var(--ease-out);

			/* Hidden, but still focusable. The part that would be on top of the bar is clipped */
			&:not(:focus-within) {
				translate: 0 -100%;
				clip-path: inset(100% 0 0);
				pointer-events: none;
			}

			@media (prefers-reduced-motion: reduce) {
				transition: none;
			}
		}
	}
</style>
