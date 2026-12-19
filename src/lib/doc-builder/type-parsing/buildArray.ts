import type { JSONOutput } from 'typedoc';
import { type TypeStringOptions, typeString } from './typeString.js';

/** Types that would take the `[]` as their own: `() => T[]`, `keyof T[]`, `A extends B ? C : D[]` */
const needsParentheses = (type: JSONOutput.SomeType) =>
	type.type === 'conditional' ||
	type.type === 'typeOperator' ||
	(type.type === 'reflection' && !type.declaration.children && !!type.declaration.signatures);

export const buildArray = (type: JSONOutput.ArrayType, options: TypeStringOptions) => {
	let str = typeString(type.elementType, options);
	if (str.includes('|') || str.includes('&') || needsParentheses(type.elementType))
		str = `(${str})`;
	return str + '[]';
};
