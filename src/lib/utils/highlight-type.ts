const escapes: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };

const escapeHtml = (text: string) => text.replaceAll(/[&<>"]/g, (char) => escapes[char] ?? char);

/** highlight.js classes for what can occur in a type, so it gets the colors of the code blocks */
const tokens = {
	// Template strings in parts, so the types inside their `${}` get their own color
	'hljs-string': /'[^']*'|"[^"]*"|`[^`$]*`?|\}[^`{}]*`/,
	'hljs-attr': /\b\w+(?=\??: )/,
	'hljs-built_in': /\b(?:any|bigint|boolean|never|number|object|string|symbol|unknown|void)\b/,
	'hljs-literal': /\b(?:true|false|null|undefined)\b/,
	'hljs-keyword': /\b(?:extends|infer|in|typeof)\b/,
	'hljs-title class_': /\b[A-Z]\w+/,
	// Type parameters (generics) are always a single letter
	'hljs-variable': /\b[A-Z]\b/,
	'hljs-number': /\b\d+\b/,
};

const classNames = Object.keys(tokens);
const pattern = new RegExp(
	Object.values(tokens)
		.map(({ source }) => `(${source})`)
		.join('|'),
	'g',
);

/**
 * Highlight a type that is only available as plain text. It's a small stand-in for highlight.js,
 * which is only used when building the data, so it isn't shipped to the browser.
 */
export function highlightType(type: string) {
	let html = '';
	let end = 0;

	for (const match of type.matchAll(pattern)) {
		const className = classNames[match.slice(1).findIndex((group) => group !== undefined)];
		html += escapeHtml(type.slice(end, match.index));
		html += `<span class="${className}">${escapeHtml(match[0])}</span>`;
		end = match.index + match[0].length;
	}

	return html + escapeHtml(type.slice(end));
}

/** highlight.js leaves type parameters uncolored, so add them to its HTML (but not inside tags) */
export const highlightGenerics = (html: string) =>
	html.replaceAll(/<(?:"[^"]*"|[^">])*>|\b[A-Z]\b/g, (match) =>
		match.startsWith('<') ? match : `<span class="hljs-variable">${match}</span>`,
	);
