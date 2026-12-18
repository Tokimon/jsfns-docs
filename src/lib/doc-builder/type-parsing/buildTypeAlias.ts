import type { JSONOutput } from 'typedoc';
import { buildPropertyData, type PropertyDoc, toPropertyDoc } from './buildProperty.js';
import { buildTypeCollection } from './buildTypeCollection.js';
import { highlightType } from './markdown.js';
import { type TypeStringOptions, typeString } from './typeString.js';

export type CustomTypeEntry = {
	name: string;
	title: string; // highlighted html: the name and what it extends
	properties: PropertyDoc[];
	code?: string; // highlighted html, for a type that isn't an object
};

/** An object type can be extended: `Base & { … }` */
function getObjectParts({ type, children }: JSONOutput.DeclarationReflection) {
	const types = type?.type === 'intersection' ? type.types : type ? [type] : [];
	const object = types.at(-1);

	return {
		base: types.slice(0, -1),
		children: object?.type === 'reflection' ? object.declaration.children : children,
	};
}

export function buildTypeAlias(
	alias: JSONOutput.DeclarationReflection,
	options: TypeStringOptions,
): CustomTypeEntry {
	const { name, type } = alias;
	const { base, children } = getObjectParts(alias);

	if (!children?.length) {
		const code = type ? typeString(type, options) : 'TYPE ALIAS MISSING';
		return { name, title: highlightType(name), properties: [], code: highlightType(code) };
	}

	const baseStr = buildTypeCollection(base, options).join(' & ');

	return {
		name,
		title: highlightType(baseStr ? `${name} extends ${baseStr}` : name),
		properties: children.map((prop) => toPropertyDoc(buildPropertyData(prop, options))),
	};
}
