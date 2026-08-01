type ArrowKey = 'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight';

const arrowKeys = new Set<string>(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);

export const isArrowKey = (key: string): key is ArrowKey => arrowKeys.has(key);

// Layout positions (offsetTop/offsetLeft) are used rather than getBoundingClientRect,
// so the hover/focus `scale` transform on a card doesn't shift what counts as its row.
const centerX = (elm: HTMLElement) => elm.offsetLeft + elm.offsetWidth / 2;

/**
 * Find the grid item to move to from `items[index]` when an arrow key is pressed.
 * Rows are worked out from the items' current positions, so it follows whatever
 * column count the grid has right now. Returns `undefined` at an edge: there is
 * no wrapping, neither between rows nor from last to first.
 */
export function findGridNeighbor(
	items: HTMLElement[],
	index: number,
	key: ArrowKey,
): HTMLElement | undefined {
	const current = items[index];
	if (!current) return;

	const top = current.offsetTop;

	if (key === 'ArrowLeft' || key === 'ArrowRight') {
		const next = items[index + (key === 'ArrowRight' ? 1 : -1)];
		return next?.offsetTop === top ? next : undefined;
	}

	// Rows are contiguous in DOM order: skip past the rest of the current row
	const step = key === 'ArrowDown' ? 1 : -1;
	let i = index + step;
	while (items[i] && items[i].offsetTop === top) i += step;

	const rowTop = items[i]?.offsetTop;
	if (rowTop === undefined) return;

	// Pick the item in that row closest to the current one horizontally.
	// Covers a shorter last row too: you land on its nearest item.
	const x = centerX(current);
	let best: HTMLElement | undefined;
	let bestDistance = Infinity;

	for (; items[i] && items[i].offsetTop === rowTop; i += step) {
		const distance = Math.abs(centerX(items[i]) - x);
		if (distance < bestDistance) {
			best = items[i];
			bestDistance = distance;
		}
	}

	return best;
}
