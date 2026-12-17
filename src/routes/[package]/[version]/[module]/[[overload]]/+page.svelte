<script lang="ts">
	import CloseIcon from '#lib/components/icons/close-icon.svelte';
	import { afterNavigate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { highlightGenerics, highlightType } from '#lib/utils/highlight-type.js';
	import { getReferencedTypes } from '#lib/utils/referenced-types.js';
	import type { PageProps } from './$types.js';

	const { data, params }: PageProps = $props();

	const functions = $derived(data.module.functions);

	const active = $derived(functions[data.overloadIndex]);
	const types = $derived(active ? getReferencedTypes(active.definition, data.customTypes) : []);

	// The label is redundant here: the return type is listed as "returns"
	const returns = $derived(
		active?.descriptions.replace('<span class="hljs-doctag">@returns</span> : ', ''),
	);

	// "Closing" is navigating back to the module list
	const listParams = $derived({ package: params.package, version: params.version });

	let dialog: HTMLDialogElement | undefined = $state();
	let closeLink: HTMLAnchorElement | undefined = $state();

	afterNavigate(({ from, to }) => {
		// Another module, not just another overload
		if (from?.url.pathname !== to?.url.pathname) {
			dialog?.scrollTo({ top: 0, behavior: 'instant' });
		}
	});

	const isEditable = (elm: EventTarget | null) =>
		elm instanceof HTMLElement && (elm.isContentEditable || elm.matches('input, textarea, select'));

	/**
	 * Escape does exactly what clicking the × does. Listened for in the capture phase, so it
	 * runs before other handlers can swallow the key. It leaves Escape alone in text fields (the
	 * search clears itself) and while a popover is open (version list), so Escape closes that first.
	 */
	function onWindowKeydown(e: KeyboardEvent) {
		if (e.key !== 'Escape' || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
		if (isEditable(e.target) || document.querySelector(':popover-open')) return;

		e.preventDefault();
		closeLink?.click();
	}

	// The card that opened this page is now inert, so move focus into the page
	function takeFocus(dialog: HTMLDialogElement) {
		dialog.focus({ preventScroll: true });
	}
</script>

<svelte:window onkeydowncapture={onWindowKeydown} />

{#snippet call({ name, params }: (typeof functions)[number])}
	{name}({#each params as param, index (index)}
		{index > 0 ? ', ' : ''}<b>{param.name}</b>
	{/each})
{/snippet}

<!--
	A non-modal dialog laid over the module list only (it's anchored to it), so the header
	stays visible and usable. `open` puts it in the prerendered HTML for direct visits.
-->
<dialog open tabindex="-1" bind:this={dialog} {@attach takeFocus} aria-labelledby="module-title">
	<header>
		<h2 id="module-title">{data.module.name}</h2>

		<a
			bind:this={closeLink}
			class="close"
			href={resolve('/[package]/[version]', listParams)}
			data-sveltekit-reset="false"
			aria-label="Back to all modules"
		>
			<CloseIcon class="icon" />
		</a>
	</header>

	{#each functions as func, index (index)}
		<h3 class:active={index === data.overloadIndex}>
			{#if functions.length > 1}
				<a
					href={resolve('/[package]/[version]/[module]/[[overload]]', {
						...params,
						overload: index > 0 ? `${index + 1}` : undefined,
					})}
					aria-current={index === data.overloadIndex ? 'true' : undefined}
					data-sveltekit-replacestate
					data-sveltekit-reset="false"
				>
					{@render call(func)}
				</a>
				<small>→ {@html highlightType(func.returnType)}</small>
			{:else}
				{@render call(func)}
			{/if}

			<!-- Without its <pre>, which isn't allowed in a heading -->
			{@html highlightGenerics(func.definition.replaceAll(/<\/?pre>/g, ''))}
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
				{#each active.params as param (param.name)}
					<dt>{param.name}{param.optional ? '?' : ''}</dt>
					<dd>
						<code
							>{@html highlightType(
								param.type + (param.defaultValue ? ` = ${param.defaultValue}` : ''),
							)}</code
						>
						{param.description}
					</dd>
				{/each}

				<dt class="returns">returns</dt>
				<dd><code>{@html highlightType(active.returnType)}</code>{@html returns}</dd>
			</dl>

			{#if types.length}
				<h3>Types</h3>
				{#each types as { name, code, base, properties } (name)}
					<h4>{@html highlightType(base ? `${name} extends ${base}` : name)}</h4>
					{#if properties.length}
						<dl class="properties">
							{#each properties as { name, type, description } (name)}
								<dt>{name}</dt>
								<dd>
									<code>{@html highlightType(type)}</code>
									{description}
								</dd>
							{/each}
						</dl>
					{:else}
						<code class="properties">{@html highlightType(code)}</code>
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
		/* Same name as the clicked card while navigating; see module-transition.ts */
		view-transition-name: module-detail;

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

	h2 {
		flex: 1 1 auto;
		min-width: 0;
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
		font-size: 1.7rem;
		font-family: 'Courier New', Courier, monospace;
		font-weight: normal;
	}

	dialog > h3 {
		--duration: 250ms;
		position: relative;
		padding: 0.8rem 1.6rem;
		border: 1px solid transparent;
		border-radius: 0.5rem;
		background: var(--dark-1);
		font-family: 'Courier New', Courier, monospace;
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
		transition: var(--duration) cubic-bezier(0.2, 0.8, 0.2, 1) allow-discrete;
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

		b {
			font-size: 0.8em;
			font-weight: normal;
			color: var(--light-gray);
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
			transition: var(--duration) cubic-bezier(0.2, 0.8, 0.2, 1);
			transition-property: height, margin, opacity, visibility;
		}

		/* A hint of the border it gets when it's open */
		&:not(.active):hover {
			border-color: var(--border-color);

			b {
				color: var(--highlight-contrast);
			}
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

		:global(.icon) {
			width: 1.7rem;
			fill: currentColor;
			transition: rotate 0.2s;
		}

		&:hover,
		&:focus-visible {
			outline: none;
			color: var(--highlight-contrast);
			background-color: oklch(from var(--highlight-dark) l c h / 50%);

			:global(.icon) {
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
		font-family: 'Courier New', Courier, monospace;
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
