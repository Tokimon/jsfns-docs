import type { JSONOutput } from 'typedoc';
import { buildParamData, formatParam, type PropertyDoc, toPropertyDoc } from './buildProperty.js';
import { highlightType } from './markdown.js';
import { type TypeStringOptions, typeString } from './typeString.js';

const escapeAttribute = (text: string) =>
	text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');

export type SignatureData = {
	definition: string; // highlighted html
	params: PropertyDoc[];
	returnType: string; // highlighted html
};

export function buildSignature(
	name: string,
	signature: JSONOutput.SignatureReflection,
	options: TypeStringOptions,
): SignatureData {
	const { type, parameters, typeParameters } = signature;
	const generics = typeParameters
		?.map((t) => (t.type ? `${t.name} extends ${typeString(t.type, options)}` : t.name))
		.join(', ');

	const params = parameters?.map((param) => buildParamData(param, options)) ?? [];
	const returnType = type ? typeString(type, options) : 'void';

	const definition = highlightType(
		`${name}${generics ? `<${generics}>` : ''}(${params.map(formatParam).join(', ')}): ${returnType}`,
	).replaceAll(
		/(class="hljs-attr")([^>]*>)([^<]*)(<)/g,
		(_, _class, restOfTag, paramName, endTag) => {
			const desc = params.find((p) => p.name === paramName)?.description ?? '';
			const title = desc ? ` title="${escapeAttribute(desc)}"` : '';

			return _class + title + restOfTag + paramName + endTag;
		},
	);

	return {
		definition: `<code class="hljs">${definition}</code>`,
		params: params.map(toPropertyDoc),
		returnType: highlightType(returnType),
	};
}
