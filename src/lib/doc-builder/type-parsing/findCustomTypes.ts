import type { JSONOutput } from 'typedoc';
import { ReflectionKind } from 'typedoc/models';
import { buildTypeAlias, type CustomTypeEntry } from './buildTypeAlias.js';
import { type TypeStringOptions, withOptions } from './typeString.js';

const store = new Map<string, { entry: CustomTypeEntry; references: Set<string> }>();

/** The custom types among `references`, followed by the types those refer to in turn */
export function resolveCustomTypes(references: Iterable<string>) {
	const names = new Set(references);

	// Names added along the way are visited too
	for (const name of names) {
		for (const nested of store.get(name)?.references ?? []) names.add(nested);
	}

	return Array.from(names).filter((name) => store.has(name));
}

export const getCustomTypes = () => Array.from(store.values(), ({ entry }) => entry);

export function findCustomTypes(
	module: JSONOutput.DeclarationReflection,
	options: TypeStringOptions,
) {
	for (const child of module.children ?? []) {
		if (child.kind !== ReflectionKind.TypeAlias || store.has(child.name)) continue;

		const references = new Set<string>();
		const entry = withOptions(options, { references }, (opts) => buildTypeAlias(child, opts));
		store.set(child.name, { entry, references });
	}
}
