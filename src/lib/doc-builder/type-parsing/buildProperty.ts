import type { JSONOutput } from 'typedoc';
import { buildComment } from './buildComment.js';
import { buildSummary } from './buildSummary.js';
import { highlightType } from './markdown.js';
import { type TypeStringOptions, typeString, withOptions } from './typeString.js';

export type ParamData = {
	name: string;
	type: string;
	optional: boolean;
	rest?: boolean;
	defaultValue?: string;
	description?: string;
};

/** A parameter or property, ready to be shown */
export type PropertyDoc = {
	name: string;
	type: string; // highlighted html, including the default value
	optional: boolean;
	description?: string;
};

type PropertyLikeProp = {
	name: string;
	flags: JSONOutput.ReflectionFlags;
	type?: JSONOutput.SomeType;
	defaultValue?: string;
	comment?: JSONOutput.Comment;
};

const withDefault = ({ type, defaultValue }: ParamData) =>
	defaultValue ? `${type} = ${defaultValue}` : type;

export function buildParamData(prop: PropertyLikeProp, options: TypeStringOptions): ParamData {
	const { name, flags, type, defaultValue, comment } = prop;
	const description = comment ? buildSummary(comment.summary) : '';

	return {
		name,
		type: type ? typeString(type, options) : 'unknown',
		optional: !!flags.isOptional,
		...(flags.isRest ? { rest: true } : {}),
		...(defaultValue ? { defaultValue } : {}),
		...(description ? { description } : {}),
	};
}

/** Like `buildParamData`, but the description includes the comments from inside the type */
export function buildPropertyData(
	prop: JSONOutput.DeclarationReflection,
	options: TypeStringOptions,
): ParamData {
	const comments = buildComment(prop.comment);
	const data = withOptions(options, { commentExtractor: comments }, (opts) =>
		buildParamData(prop, opts),
	);

	return { ...data, description: comments.join('\n') };
}

export const toPropertyDoc = (data: ParamData): PropertyDoc => ({
	name: data.name,
	type: highlightType(withDefault(data)),
	optional: data.optional,
	...(data.description ? { description: data.description } : {}),
});

export function formatParam(data: ParamData) {
	const { name, optional, rest } = data;
	const type = withDefault(data);

	if (name === '__namedParameters') return type;
	return `${rest ? '...' : ''}${name}${optional ? '?' : ''}: ${type}`;
}

export const buildPropertyLike = (prop: PropertyLikeProp, options: TypeStringOptions) =>
	formatParam(buildParamData(prop, options));

export function buildProperty(prop: JSONOutput.DeclarationReflection, options: TypeStringOptions) {
	const data = buildPropertyData(prop, options);
	const comment = data.description ? `// ${data.description.replaceAll('\n', '\n// ')}\n` : '';

	return comment + formatParam(data);
}

export function buildParam(prop: JSONOutput.ParameterReflection, options: TypeStringOptions) {
	if (options?.commentExtractor && prop.comment)
		options.commentExtractor.push(...buildComment(prop.comment));

	return buildPropertyLike(prop, options);
}
