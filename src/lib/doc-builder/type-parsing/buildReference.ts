import type { JSONOutput } from 'typedoc';
import { type TypeStringOptions, typeString, withOptions } from './typeString.js';

export function buildReference(type: JSONOutput.ReferenceType, options: TypeStringOptions) {
	let { name, typeArguments } = type;
	options.references?.add(name);

	typeArguments = typeArguments?.filter(
		(t) => (t.type === 'reference' && t.target !== -1) || t.type !== 'reference',
	);

	if (!typeArguments?.length) return name;

	if (name === 'NonNullable') {
		const [arg] = typeArguments;
		return withOptions(options, { nonNull: true }, (opts) => typeString(arg, opts));
	}

	const args = typeArguments.map((type) => typeString(type, options));

	return `${name}<${args.join(', ')}>`;
}
