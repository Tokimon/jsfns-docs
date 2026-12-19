import type { JSONOutput } from 'typedoc';
import { type TypeStringOptions, typeString } from './typeString.js';

export const buildPredicate = (type: JSONOutput.PredicateType, options: TypeStringOptions) => {
	const targetStr = type.targetType ? typeString(type.targetType, options) : undefined;

	// `asserts value` and `asserts value is T` return nothing; they throw instead
	if (type.asserts) return `asserts ${type.name}${targetStr ? ` is ${targetStr}` : ''}`;

	return `boolean (${type.name} is ${targetStr ?? 'unknown'})`;
};
