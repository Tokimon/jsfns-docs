<script lang="ts">
	import type { ResolvedPathname } from "$app/types";
	import type { ModuleEntry } from "#lib/doc-builder/type-parsing/prepareModules.js";
	import ArrowLeft from "./icons/arrow-left.svelte";

	const { module, href }: { module: ModuleEntry; href: ResolvedPathname } =
		$props();

	let funcIndex = $state(0);
	const func = $derived(module.functions[funcIndex]);
	const maxIndex = module.functions.length - 1;

	function goPrev() {
		funcIndex = Math.max(funcIndex - 1, 0);
	}

	function goNext() {
		funcIndex = Math.min(funcIndex + 1, maxIndex);
	}

	// Shift+Left/Right switches overloads while the card has focus.
	// Plain arrows are left to bubble up to the grid navigation.
	function onLinkKeydown(e: KeyboardEvent) {
		if (!e.shiftKey || e.altKey || e.ctrlKey || e.metaKey || maxIndex < 1)
			return;

		if (e.key === "ArrowLeft") {
			e.preventDefault();
			goPrev();
		} else if (e.key === "ArrowRight") {
			e.preventDefault();
			goNext();
		}
	}
</script>

<div class="module" data-module={module.name}>
	<a
		class="module-link"
		//  eslint-disable-next-line svelte/no-navigation-without-resolve
		href={funcIndex > 0 ? `${href}/${funcIndex + 1}` : href}
		id={module.name}
		data-sveltekit-reset="false"
		aria-label={module.name}
		onkeydown={onLinkKeydown}
	>
	</a>

	{#if func}
		<div class="signature">
			<h3 class="definition">
				{func.name}({#each func.params as param, index (index)}
					{index > 0 ? ", " : ""}<b>{param.name}</b>
				{/each})
			</h3>

			{#if maxIndex > 0}
				<div class="overloads">
					<button
						type="button"
						disabled={funcIndex <= 0}
						class="prev-item-button"
						aria-label="Previous overload"
						onclick={goPrev}
					>
						<ArrowLeft />
					</button>

					<span class="count" aria-live="polite">
						{funcIndex + 1}/{maxIndex + 1}
					</span>

					<button
						type="button"
						disabled={funcIndex >= maxIndex}
						class="next-item-button"
						aria-label="Next overload"
						onclick={goNext}
					>
						<ArrowLeft />
					</button>

					<span class="shortcut-hint" aria-hidden="true">
						<kbd>⇧</kbd><kbd>←</kbd><kbd>→</kbd>
					</span>
				</div>
			{/if}
		</div>

		<div class="summary">
			{@html func.summary}
		</div>
	{/if}
</div>

<style>
	.module {
		position: relative;
		background-color: var(--card-bg-color);
		border: 1px solid var(--border-color);
		border-radius: 0.5rem;
		box-shadow: var(--card-shadow);
		color: var(--text-color);
		outline: none;
		padding-block-end: 1rem;
		flex: 1;
		min-width: 0;
		transition: var(--card-transition);

		:global(p) {
			font-size: 1rem;
			color: var(--light-gray);
		}

		&:hover,
		&:has(.module-link:focus-visible) {
			z-index: 2;
			scale: var(--card-float-scale);
			background-color: var(--card-hover-bg-color);
			border-color: var(--highlight);
			box-shadow: var(--card-shadow-float);

			.definition b {
				color: var(--highlight-contrast);
			}
		}

		/* Only for keyboard focus: that's when the shortcut is usable */
		&:has(.module-link:focus-visible) .shortcut-hint {
			opacity: 1;
			translate: 0 0;
		}

		.module-link {
			display: block;

			&::after {
				content: "";
				position: absolute;
				inset: 0;
			}

			&:focus {
				outline: none;
			}

			&:hover,
			&:focus-visible {
				text-decoration-line: none;
			}
		}

		.signature {
			display: flex;
			align-items: center;
			gap: 0.5rem;
			border-radius: 0.3rem 0.3rem 0 0;
			margin: 1px;
			margin-block-end: 1rem;
			padding-inline-end: 0.6rem;
			background: var(--dark-1);
		}

		.definition {
			flex: 1 1 auto;
			min-width: 0;
			overflow: hidden;
			white-space: nowrap;
			text-overflow: ellipsis;
			padding: 1rem 0 1rem 1.6rem;
			font-family: "Courier New", Courier, monospace;
			font-size: 1.6rem;
			font-weight: 400;

			b {
				font-size: 1.3rem;
				color: var(--light-gray);
				font-weight: normal;
			}
		}

		.summary {
			padding-inline: 1.8rem;

			:global(a) {
				position: relative;
				z-index: 1;
			}
		}

		.overloads {
			position: relative;
			flex: 0 0 auto;
			display: flex;
			align-items: center;
			gap: 0.2rem;
			color: var(--light-gray);
			font-variant-numeric: tabular-nums;
		}

		.count {
			min-width: 2.2em;
			text-align: center;
		}

		.shortcut-hint {
			position: absolute;
			inset: calc(100% + 0.4rem) 0 auto auto;
			z-index: 1;
			display: flex;
			gap: 0.2rem;
			padding: 0.2rem 0.3rem;
			border-radius: 0.3rem;
			background: var(--dark-1);
			box-shadow: var(--card-shadow);
			opacity: 0;
			translate: 0 -0.2rem;
			pointer-events: none;
			transition:
				opacity 150ms ease-out,
				translate 150ms ease-out;

			kbd {
				font: inherit;
				font-size: 0.75rem;
				line-height: 1;
				padding: 0.15rem 0.3rem;
				border: 1px solid var(--border-color);
				border-radius: 0.2rem;
				color: var(--light-gray);
			}
		}

		.prev-item-button,
		.next-item-button {
			position: relative;
			z-index: 1;
			color: var(--highlight);
			transition: 0.2s linear;
			transition-property: background-color, opacity;
			height: 1.5rem;
			width: 1.5rem;
			border-radius: 3px;

			/* Dimmed, not hidden, so the switcher keeps its size and position */
			&:disabled {
				opacity: 0.25;
			}

			&:not(:disabled) {
				&:hover,
				&:focus-visible {
					background: oklch(from var(--highlight-dark) l c h / 50%);
					color: var(--white);
				}
			}

			:global(svg) {
				width: 1rem;
				height: 1rem;
			}
		}

		.next-item-button {
			:global(svg) {
				rotate: 180deg;
			}
		}
	}
</style>
