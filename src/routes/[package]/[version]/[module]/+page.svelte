<script lang="ts">
	import CloseIcon from '#lib/components/icons/close-icon.svelte';
	import { resolve } from '$app/paths';
	import type { PageProps } from './$types.js';

	const { data, params }: PageProps = $props();

	// "Closing" is navigating back to the module list
	const listParams = $derived({ package: params.package, version: params.version });

	let closeLink: HTMLAnchorElement | undefined = $state();

	const isEditable = (elm: EventTarget | null) =>
		elm instanceof HTMLElement && (elm.isContentEditable || elm.matches('input, textarea, select'));

	/**
	 * Escape does exactly what clicking the × does. Listened for in the capture phase, so it
	 * runs before other handlers can swallow the key. It leaves Escape alone in text fields (the
	 * search clears itself) and while a popover is open (version list, type tooltip), so Escape
	 * closes those first.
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

<!--
	A non-modal dialog laid over the module list only (see the layout's .content), so the
	header stays visible and usable. `open` puts it in the prerendered HTML for direct visits.
-->
<dialog open tabindex="-1" {@attach takeFocus} aria-labelledby="module-title">
	<header class="bar">
		<h2 class="title" id="module-title">{data.module.name}</h2>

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
</dialog>

<style>
	dialog {
		position: relative;
		z-index: 1;
		inset: auto;
		width: 100%;
		height: 100%;
		max-width: none;
		max-height: none;
		margin: 0;
		padding: 0;
		border: 0;
		overflow: auto;
		outline: none;
		background-color: var(--body-bg-color);
		color: var(--text-color);
		/* Same name as the clicked card while navigating; see module-transition.ts */
		view-transition-name: module-detail;
	}

	.bar {
		position: sticky;
		top: 0;
		display: flex;
		align-items: center;
		gap: 1rem;
		height: 4rem;
		padding-inline: 2rem 1rem;
		background-color: var(--header-bg-color);
		box-shadow: var(--card-shadow);
	}

	.title {
		flex: 1 1 auto;
		min-width: 0;
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
		font-size: 1.7rem;
		font-family: 'Courier New', Courier, monospace;
		font-weight: normal;
	}

	.close {
		flex: 0 0 auto;
		display: flex;
		align-items: center;
		justify-content: center;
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
</style>
