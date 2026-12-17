import { onNavigate } from '$app/navigation';

type OnNavigate = Parameters<Parameters<typeof onNavigate>[0]>[0];

const LIST_ROUTE = '/[package]/[version]';
const MODULE_ROUTE = '/[package]/[version]/[module]/[[overload]]';

/** Shared by the clicked card and the module page, so the browser morphs one into the other */
export const MODULE_TRANSITION_NAME = 'module-detail';

const prefersReducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function setTransitionName(elm: HTMLElement | null, name: string | null) {
	if (elm) elm.style.viewTransitionName = name ?? '';
}

/** Is this navigation opening or closing a module page within the same package version? */
function getDirection({ from, to }: OnNavigate) {
	if (!from || !to) return;
	if (from.params?.package !== to.params?.package) return;
	if (from.params?.version !== to.params?.version) return;

	if (from.route.id === LIST_ROUTE && to.route.id === MODULE_ROUTE) {
		return { opening: true, module: to.params?.module };
	}

	if (from.route.id === MODULE_ROUTE && to.route.id === LIST_ROUTE) {
		return { opening: false, module: from.params?.module };
	}
}

/**
 * Animates opening a module page as its card growing into the full-page view,
 * and closing it as the page shrinking back into the card, with a view transition.
 *
 * Must be called during component initialisation (it uses `onNavigate`).
 * `findCard` returns the card element for a module name, if it is currently rendered.
 */
export function setupModuleTransition(findCard: (module: string) => HTMLElement | null) {
	onNavigate((navigation) => {
		const direction = getDirection(navigation);
		if (!direction?.module) return;

		const { opening, module } = direction;
		const card = findCard(module);

		// After closing, put keyboard focus back on the card that was opened
		const afterUpdate = opening
			? undefined
			: () => {
					const link = findCard(module)?.querySelector<HTMLElement>('.module-link');
					link?.focus({ preventScroll: true });
				};

		if (!document.startViewTransition || prefersReducedMotion()) return afterUpdate;

		return new Promise((resolveNavigation) => {
			// Opening: the card is the "before" image. Closing: it's the "after" image.
			if (opening) setTransitionName(card, MODULE_TRANSITION_NAME);

			const transition = document.startViewTransition(async () => {
				resolveNavigation(afterUpdate);
				await navigation.complete;

				// The module page now carries the name, so the card must give it up (or take it back)
				setTransitionName(card, opening ? null : MODULE_TRANSITION_NAME);
			});

			const cleanup = () => setTransitionName(card, null);
			transition.finished.then(cleanup, cleanup);
		});
	});
}
