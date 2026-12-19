<script lang="ts">
	import { resolve } from '$app/paths';

	const { allVersions, version, packageName } = $props();
</script>

{#if allVersions.length > 1}
	<button class="current-version" popovertarget="version-list">v. {version}</button>
	<ul class="version-list" id="version-list" popover>
		{#each allVersions as v (v)}
			<li>
				{#if v === version}
					<div class="version selected">v. {v}</div>
				{:else}
					<!-- The layout stays on navigating to another version, so close the list explicitly -->
					<a
						href={resolve('/[package]/[version]', { package: packageName, version: v })}
						onclick={(e) => e.currentTarget.closest<HTMLElement>('[popover]')?.hidePopover()}
						class="version">v. {v}</a
					>
				{/if}
			</li>
		{/each}
	</ul>
{:else}
	<div class="current-version">v. {version}</div>
{/if}

<style>
	.current-version,
	.version {
		cursor: pointer;
		white-space: nowrap;
		line-height: 2;
		padding: 0 15px;
		color: white;
	}

	.version {
		display: block;

		&:hover {
			background: var(--gray);
		}

		&.selected {
			background: var(--highlight-contrast);
			color: var(--highlight-dark);
			cursor: default;
		}
	}

	.current-version {
		background: none;
		color: inherit;
		font: inherit;
		padding: 5px 15px;
		border-radius: 5px;
		cursor: pointer;
		anchor-name: --version-trigger;
		border: 1px solid transparent;
		transition: border-color 0.2s ease;

		&:hover,
		&:focus-visible {
			border-color: var(--highlight-contrast);
		}

		@media (width < 480px) {
			padding-inline: 0.2rem;
		}
	}

	.version-list {
		list-style: none;
		margin: 5px 0 0 0;
		padding: 0;
		background: var(--dark-1);
		border: 0;
		border-radius: 4px;
		overflow: hidden;
		position-anchor: --version-trigger;
		position-area: bottom span-left;
	}
</style>
