import type { JSONOutput } from 'typedoc';

/** Where an `{@link name}` goes: by default the page of the module of that name */
export type LinkTarget = (name: string) => string | undefined;

const toModule: LinkTarget = (name) => `./${name}`;

function buildLink(text: string, tag: string, linkTo: LinkTarget) {
	const label = tag === '@linkcode' ? `\`${text}\`` : text;

	// `{@link https://…}` is a link already
	if (/^[a-z][\w+.-]*:/i.test(text)) return `[${label}](${text})`;

	const target = linkTo(text);
	return target ? `[${label}](${target})` : label;
}

export const buildSummary = (
	summary: JSONOutput.CommentDisplayPart[] = [],
	linkTo: LinkTarget = toModule,
) =>
	summary
		.map(({ text, ...sum }) => {
			if (sum.kind !== 'inline-tag') return text;
			// Also `@linkcode` and `@linkplain`
			if (!sum.tag.startsWith('@link')) return text;

			return buildLink(text, sum.tag, linkTo);
		})
		.join('')
		.trim();
