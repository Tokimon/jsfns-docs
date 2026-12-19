import type { JSONOutput } from 'typedoc';
import type { TypeStringOptions } from './typeString.js';

export function buildLiteral({ value }: JSONOutput.LiteralType, options: TypeStringOptions) {
	if (value === null) return options?.nonNull ? '' : 'null';

	if (typeof value === 'string') return `'${value.replaceAll(/['\\]/g, '\\$&')}'`;
	if (typeof value === 'object') return `${value.negative ? '-' : ''}${value.value}n`;

	return String(value);
}
