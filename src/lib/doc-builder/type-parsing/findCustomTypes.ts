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

export const isCustomType = (name: string) => store.has(name);

/** The custom types used by the functions of `modules` (which include the types those refer to) */
export function getCustomTypes(modules: { functions: { types: string[] }[] }[]) {
	const names = new Set(
		modules.flatMap(({ functions }) => functions.flatMap(({ types }) => types)),
	);
	return Array.from(store.values(), ({ entry }) => entry).filter(({ name }) => names.has(name));
}

/** The names of the types of the package being built, as an earlier package can have the same name */
let packageTypes = new Set<string>();

/** Call before finding the types of another package */
export const startPackage = () => {
	packageTypes = new Set();
};

export function findCustomTypes(
	module: JSONOutput.DeclarationReflection,
	options: TypeStringOptions,
) {
	for (const child of module.children ?? []) {
		if (child.kind !== ReflectionKind.TypeAlias || packageTypes.has(child.name)) continue;
		packageTypes.add(child.name);

		const references = new Set<string>();
		const entry = withOptions(options, { references }, (opts) => buildTypeAlias(child, opts));
		store.set(child.name, { entry, references });
	}
}
