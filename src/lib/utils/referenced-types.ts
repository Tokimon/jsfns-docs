import type { CustomTypeEntry } from '#lib/doc-builder/type-parsing/findCustomTypes.js';

const typeNames = (html = '') =>
	Array.from(html.matchAll(/data-custom-type="(\w+)"/g), ([, name]) => name);

const entities: Record<string, string> = {
	'&lt;': '<',
	'&gt;': '>',
	'&quot;': '"',
	'&#x27;': "'",
	'&amp;': '&',
};

/** Back to the plain code from the highlighted HTML */
const toCode = (html: string) =>
	html
		.replaceAll(/<[^>]+>/g, '')
		.replaceAll(/&(?:lt|gt|quot|amp|#x27);/g, (entity) => entities[entity] ?? entity)
		.trim();

/**
 * The types are only stored as code, in the format written by `buildTypeAlias`: either a one-liner
 * or an object with a property or a comment (belonging to the next property) per line.
 */
function parseType({ name, markdown }: CustomTypeEntry) {
	const code = toCode(markdown)
		.replace(/^type \w+ = /, '')
		.replace(/;$/, '');
	const [, base, body] = /^(?:(.+) & )?\{\n([^]+)\n\}$/.exec(code) ?? [];
	const properties: { name: string; type: string; description: string }[] = [];
	let comment: string[] = [];

	for (const line of body?.split('\n') ?? []) {
		const [, text] = /^\s*\/\/ ?(.*)$/.exec(line) ?? [];
		if (text !== undefined) {
			comment.push(text);
			continue;
		}

		const [, property = line.trim(), type = ''] = /^\s*(\[.+?\]\??|[^:]+): (.*)$/.exec(line) ?? [];
		properties.push({ name: property, type, description: comment.join('\n') });
		comment = [];
	}

	return { name, code, base, properties };
}

/** The custom types used in `html`, followed by the types those refer to in turn */
export function getReferencedTypes(html: string, customTypes: CustomTypeEntry[]) {
	const types = new Map(customTypes.map((type) => [type.name, type]));
	const names = new Set(typeNames(html));

	// Names added along the way are visited too
	for (const name of names) {
		for (const nested of typeNames(types.get(name)?.markdown)) names.add(nested);
	}

	return Array.from(names, (name) => types.get(name))
		.filter((type) => type !== undefined)
		.map(parseType);
}
