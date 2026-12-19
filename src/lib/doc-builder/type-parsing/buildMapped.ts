import type { JSONOutput } from 'typedoc';
import { type TypeStringOptions, typeString } from './typeString.js';

/** `+` is the same as no sign */
const modifier = (sign: '+' | '-' | undefined, text: string) =>
	sign === '-' ? `-${text}` : sign ? text : '';

export function buildMapped(type: JSONOutput.MappedType, options: TypeStringOptions) {
	const readonly = modifier(type.readonlyModifier, 'readonly ');
	const nameType = type.nameType ? ` as ${typeString(type.nameType, options)}` : '';
	const param = `[${type.parameter} in ${typeString(type.parameterType, options)}${nameType}]`;
	const optional = modifier(type.optionalModifier, '?');
	const template = typeString(type.templateType, options);

	return `{ ${readonly}${param}${optional}: ${template} }`;
}
