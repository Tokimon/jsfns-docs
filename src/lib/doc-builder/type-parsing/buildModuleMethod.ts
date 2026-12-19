import type { JSONOutput } from 'typedoc';
import { buildSignature, type SignatureData } from './buildSignature.js';
import { buildSummary, type LinkTarget } from './buildSummary.js';
import { isCustomType, resolveCustomTypes } from './findCustomTypes.js';
import { firstBlock, markdown } from './markdown.js';
import { type TypeStringOptions, withOptions } from './typeString.js';

export type ModuleMethodSignature = SignatureData & {
	name: string;
	summary: string; // markdown html
	comment: string; // markdown html
	examples: string[]; // markdown html
	remarks: string[]; // markdown html
	returns: string; // markdown html: what is returned, and any tags without a place of their own
	types: string[]; // names of the custom types it uses
};

export async function buildModuleMethod(
	method: JSONOutput.SignatureReflection,
	options: TypeStringOptions,
): Promise<ModuleMethodSignature> {
	const { name, comment } = method;

	const references = new Set<string>();
	const signature = withOptions(options, { references }, (opts) =>
		buildSignature(name, method, opts),
	);
	const types = resolveCustomTypes(references);

	// A type isn't a module: link to where the page shows it, or not at all if it isn't shown
	const linkTo: LinkTarget = (target) =>
		isCustomType(target) ? (types.includes(target) ? `#type-${target}` : undefined) : `./${target}`;

	const commentText = buildSummary(comment?.summary, linkTo);

	const examples: Promise<string>[] = [];
	const remarks: Promise<string>[] = [];
	const returns: Promise<string>[] = [];
	let summaryText = commentText;

	for (const { tag, content } of comment?.blockTags || []) {
		const tagText = buildSummary(content, linkTo);

		if (tag.startsWith('@example')) {
			examples.push(markdown(tagText));
		} else if (tag.startsWith('@remark')) {
			remarks.push(markdown(tagText));
		} else if (tag.startsWith('@summary')) {
			summaryText = tagText || commentText;
		} else if (tag.startsWith('@return')) {
			returns.push(markdown(tagText));
		} else {
			returns.push(markdown(`<span class="hljs-doctag">${tag}</span> : ${tagText}`));
		}
	}

	return {
		name,
		...signature,
		summary: await markdown(firstBlock(summaryText)),
		comment: await markdown(commentText),
		examples: await Promise.all(examples),
		remarks: await Promise.all(remarks),
		returns: (await Promise.all(returns)).join('\n'),
		types,
	};
}
