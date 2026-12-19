<script lang="ts">
	import CallSignature from '#lib/components/call-signature.svelte';
	import CloseIcon from '#lib/components/icons/close-icon.svelte';
	import ShortcutHint from '#lib/components/shortcut-hint.svelte';
	import { afterNavigate, beforeNavigate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { toOverloadParam } from '#lib/utils/overload.js';
	import type { PropertyDoc } from '#lib/doc-builder/type-parsing/buildProperty.js';
	import type { PageProps } from './$types.js';

	const { data, params }: PageProps = $props();

	const functions = $derived(data.module.functions);

	const active = $derived(functions[data.overloadIndex]);
	const types = $derived(
		(active?.types ?? []).flatMap(
			(name) => data.customTypes.find((type) => type.name === name) ?? [],
		),
	);

	let dialog: HTMLDialogElement | undefined = $state();
	let closeLink: HTMLAnchorElement | undefined = $state();
	const overloadLinks: HTMLAnchorElement[] = $state([]);

	// Safari loses the scroll position when the content changes, so it's put back explicitly
	let scrollTop = 0;
	beforeNavigate(() => {
		scrollTop = dialog?.scrollTop ?? 0;
	});

	afterNavigate(({ from, to }) => {
		// From the top for another module, at the same place for another overload
		const top = from?.params?.module === to?.params?.module ? scrollTop : 0;
		dialog?.scrollTo({ top, behavior: 'instant' });
	});

	/** Shift+Up/Down: the overload above or below, like Shift+Left/Right on a card of the list */
	const overloadSteps: Record<string, number> = { ArrowUp: -1, ArrowDown: 1 };

	/**
	 * The keys do exactly what clicking the × or an overload does. Listened for in the capture
	 * phase, so it runs before other handlers can swallow the key. It leaves the keys alone while
	 * a popover is open (version list), so Escape closes that first.
	 */
	function onWindowKeydown(e: KeyboardEvent) {
		if (e.altKey || e.ctrlKey || e.metaKey) return;
		if (document.querySelector(':popover-open')) return;

		if (e.key === 'Escape' && !e.shiftKey) {
			e.preventDefault();
			closeLink?.click();
			return;
		}

		const step = overloadSteps[e.key];
		const link = step && e.shiftKey ? overloadLinks[data.overloadIndex + step] : undefined;

		// Also at the first or last one, so it doesn't select text instead
		if (step && e.shiftKey && functions.length > 1) e.preventDefault();
		link?.click();
	}

	// The card that opened this page is now inert, so move focus into the page
	function takeFocus(dialog: HTMLDialogElement) {
		dialog.focus({ preventScroll: true });
	}
</script>

<svelte:window onkeydowncapture={onWindowKeydown} />

{#snippet call({ name, params }: (typeof functions)[number])}
	<CallSignature {name} params={params.map((param) => param.name)} />
{/snippet}

{#snippet properties(list: PropertyDoc[])}
	{#each list as { name, optional, type, description } (name)}
		<dt>{name}{optional ? '?' : ''}</dt>
		<dd>
			<code>{@html type}</code>
			{description}
		</dd>
	{/each}
{/snippet}

<!--
	A non-modal dialog laid over the module list only (it's anchored to it), so the header
	stays visible and usable (except for the search, as that's for the list). `open` puts it in
	the prerendered HTML for direct visits.
-->
<dialog
	open
	tabindex="-1"
	bind:this={dialog}
	{@attach takeFocus}
	aria-labelledby="module-title"
	data-module-transition
>
	<header>
		<h2 id="module-title">{data.module.name}</h2>

		{#if functions.length > 1}
			<ShortcutHint keys={['⇧ + ↑ / ↓']} />
		{/if}

		<!-- "Closing" is navigating back to the module list -->
		<a
			bind:this={closeLink}
			class="close"
			href={resolve('/[package]/[version]', params)}
			data-sveltekit-reset="false"
			aria-label="Back to all modules"
		>
			<CloseIcon />
		</a>
	</header>

	{#each functions as func, index (index)}
		<h3 class:active={index === data.overloadIndex}>
			{#if functions.length > 1}
				<a
					bind:this={overloadLinks[index]}
					href={resolve('/[package]/[version]/[module]/[[overload]]', {
						...params,
						overload: toOverloadParam(index),
					})}
					aria-current={index === data.overloadIndex ? 'true' : undefined}
					data-sveltekit-replacestate
					data-sveltekit-reset="false"
				>
					{@render call(func)}
				</a>
				<small>→ {@html func.returnType}</small>
			{:else}
				{@render call(func)}
			{/if}

			{@html func.definition}
		</h3>
	{:else}
		<p>There is no signature documentation for this module.</p>
	{/each}

	{#if active}
		<div class="about">
			{@html active.comment}

			{#each active.remarks as remark (remark)}
				<aside>{@html remark}</aside>
			{/each}

			<h3>{active.params.length ? 'Parameters' : 'Returns'}</h3>
			<dl>
				{@render properties(active.params)}

				<dt class="returns">returns</dt>
				<dd><code>{@html active.returnType}</code>{@html active.returns}</dd>
			</dl>

			{#if types.length}
				<h3>Types</h3>
				{#each types as type (type.name)}
					<h4 id="type-{type.name}">{@html type.title}</h4>
					{#if type.code}
						<code class="properties">{@html type.code}</code>
					{:else}
						<dl class="properties">{@render properties(type.properties)}</dl>
					{/if}
				{/each}
			{/if}
		</div>

		{#if active.examples.length}
			<section class="examples">
				<h3>Examples</h3>
				{#each active.examples as example (example)}
					{@html example}
				{/each}
			</section>
		{/if}
	{/if}
</dialog>

<style>
	dialog {
		/* Float over the module list. Its own anchor is for the bar */
		anchor-name: --dialog;
		position: absolute;
		position-anchor: --modules;
		position-area: center;
		z-index: 1;
		--gap: 1rem;
		inset: var(--gap);
		place-self: stretch center;
		width: min(100% - 2 * var(--gap), 100rem);
		height: auto;
		max-width: none;
		max-height: none;
		margin: 0;
		padding: 1.5rem;
		border: 0 solid var(--dark-4);
		/* Reserves the space for the bar, so the content (and scrollbar) starts below it */
		border-block-start-width: 4rem;
		border-radius: 0.5rem;
		box-shadow: var(--card-shadow-float);
		overflow: auto;
		outline: none;
		background-color: var(--card-bg-color);
		color: var(--text-color);

		display: grid;
		grid-template-columns: minmax(0, 1fr);
		/* Or the bands are squeezed when the content is taller than the dialog */
		grid-auto-rows: max-content;
		align-content: start;
		column-gap: 2.5rem;

		> :global(*) {
			grid-column: 1 / -1;
		}
	}

	header {
		/* On top of the dialog's top border */
		position: fixed;
		position-anchor: --dialog;
		position-area: center;
		place-self: start stretch;
		z-index: 1;
		display: flex;
		align-items: center;
		gap: 1rem;
		height: 4rem;
		padding-inline: 2rem 1rem;
		border-radius: 0.5rem 0.5rem 0 0;
		/* A bit lighter than the content */
		background-color: var(--dark-4);
		box-shadow: var(--card-shadow);
	}

	/* Like on the cards of the list, only on keyboard focus. Opening the page focuses the dialog */
	dialog:is(:focus-visible, :has(:focus-visible)) {
		--shortcut-hint-shown: 1;
	}

	h2 {
		flex: 1 1 auto;
		min-width: 0;
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
		font-size: 1.7rem;
		font-family: var(--font-mono);
		font-weight: normal;
	}

	dialog > h3 {
		--duration: 250ms;
		position: relative;
		padding: 0.8rem 1.6rem;
		border: 1px solid transparent;
		border-radius: 0.5rem;
		background: var(--dark-1);
		font-family: var(--font-mono);
		font-size: 1.2rem;
		font-weight: 400;
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
		/* Not `normal`, as that's rounded to whole pixels */
		line-height: 1.15;
		/* Makes the height of the signature animate to `auto` */
		interpolate-size: allow-keywords;
		/*
		 * The closing band has to shrink exactly as much as the opening one grows, or the content
		 * below moves. So everything that affects the height changes evenly and at the same time
		 * (`allow-discrete` makes both switch between wrapping or not halfway).
		 */
		transition: var(--duration) var(--ease-out) allow-discrete;
		transition-property: font-size, padding, border-color, text-wrap-mode;
		/* The band itself shows that it's tapped */
		-webkit-tap-highlight-color: transparent;

		+ h3 {
			margin-block-start: 0.5rem;
		}

		a {
			color: inherit;
			text-decoration: none;

			/* The whole band is clickable */
			&:not([aria-current])::after {
				content: '';
				position: absolute;
				inset: 0;
			}

			&[aria-current] {
				pointer-events: none;
			}
		}

		small {
			font-size: 0.8em;
			color: var(--light-gray);
			/* Comes back when the band is almost closed, or the still large name would wrap */
			transition: font-size calc(var(--duration) / 2) calc(var(--duration) / 2) ease-out;
		}

		/* The full signature, only shown for the open overload */
		:global(code.hljs) {
			display: block;
			height: 0;
			padding: 0;
			overflow: hidden;
			/* Always, or its height changes right away when closing */
			white-space: pre-wrap;
			overflow-wrap: anywhere;
			line-height: 1.3;
			visibility: hidden;
			opacity: 0;
			background: none;
			font-size: 1rem;
			transition: var(--duration) var(--ease-out);
			transition-property: height, margin, opacity, visibility;
		}

		/* A hint of the border it gets when it's open */
		&:not(.active):hover {
			border-color: var(--border-color);
			--param-color: var(--highlight-contrast);
		}

		&:has(a:focus-visible) {
			outline: 2px solid var(--highlight-contrast);
			outline-offset: 2px;
		}

		&.active {
			padding-block: 1.4rem;
			font-size: clamp(1.6rem, 1rem + 2vw, 3rem);
			white-space: normal;
			overflow-wrap: anywhere;

			/* Marks the open one, so only when there are more */
			&:has(a) {
				border-color: var(--highlight);
			}

			/* Takes up no space, but unlike with `display` the size can be animated */
			small {
				font-size: 0;
				visibility: hidden;
				transition: none;
			}

			:global(code.hljs) {
				height: auto;
				margin-block-start: 0.8rem;
				visibility: visible;
				opacity: 1;
			}
		}

		@media (prefers-reduced-motion: reduce) {
			--duration: 0s;
		}
	}

	.close {
		flex: 0 0 auto;
		display: grid;
		place-items: center;
		width: 2.5rem;
		aspect-ratio: 1;
		border-radius: 0.4rem;
		color: var(--white);
		transition: background-color 150ms ease-out;

		:global(svg) {
			width: 1.7rem;
			transition: rotate 0.2s;
		}

		&:hover,
		&:focus-visible {
			outline: none;
			color: var(--highlight-contrast);
			background-color: oklch(from var(--highlight-dark) l c h / 50%);

			:global(svg) {
				rotate: 90deg;
			}
		}
	}

	.about,
	.examples {
		display: grid;
		/* Long code lines scroll inside their own block */
		grid-template-columns: minmax(0, 1fr);
		align-content: start;
		gap: 1rem;
		margin-block-start: 1.5rem;

		h3 {
			font-size: 1.3rem;
			font-weight: 400;
		}

		:global(code.hljs) {
			border-radius: 0.5rem;
			background: var(--dark-1);
			font-size: 0.9rem;
			line-height: 1.5;
		}
	}

	.about {
		max-width: 75ch;
		color: var(--light-gray);
		font-size: 1.1rem;
		line-height: 1.5;
		text-wrap: pretty;

		h3,
		dt {
			color: var(--text-color);
		}

		h3 {
			margin-block-start: 1.5rem;
			padding-block-end: 0.5rem;
			border-block-end: 1px solid var(--border-color);
		}
	}

	aside {
		padding-inline-start: 1rem;
		border-inline-start: 3px solid var(--highlight);

		&::before {
			content: 'Note';
			font-size: 0.8em;
			text-transform: uppercase;
			color: var(--highlight-contrast);
		}
	}

	dl {
		display: grid;
		grid-template-columns: fit-content(40%) minmax(0, 1fr);
		gap: 1rem 1.5rem;
		margin: 0;
	}

	dt,
	h4 {
		font-family: var(--font-mono);
		overflow-wrap: anywhere;
	}

	dt.returns {
		color: var(--highlight-contrast);
	}

	dd {
		margin: 0;

		> code {
			display: block;
		}
	}

	dd > code,
	code.properties {
		/* Object types have a property or comment per line */
		white-space: pre-wrap;
		overflow-wrap: anywhere;
	}

	h4 {
		margin: 0.5rem 0 0;
		font-size: 1.1rem;
		font-weight: 400;
	}

	/* Indented below the name of their type */
	.properties {
		margin-block-start: -0.6rem;
		padding-inline-start: 1.5rem;

		dd {
			/* Keep the line breaks of the original comment */
			white-space: pre-line;
		}
	}

	@media (width >= 70rem) {
		dialog:has(.examples) {
			grid-template-columns: repeat(2, minmax(0, 1fr));

			.about {
				grid-column: 1;
			}

			.examples {
				grid-column: 2;
			}
		}
	}
</style>
