import hljs from 'highlight.js';
import { marked } from 'marked';
import { markedHighlight } from 'marked-highlight';

/** Followed by a parenthesis in a type, these look like a function call to highlight.js */
const notFunctions: Record<string, string> = { boolean: 'hljs-built_in', extends: 'hljs-keyword' };

function highlight(code: string, lang: string) {
	const language = hljs.getLanguage(lang) ? lang : 'plaintext';

	let html = hljs.highlight(code, { language }).value;
	if (html.includes('?:')) {
		html = html.replaceAll(
			/(?<!>)\b(\w+)(?!<\/[^>]+>)\?:/g,
			(_, name) => `<span class="hljs-attr">${name}</span>?:`,
		);
	}

	if (/^\w+&lt;/.test(html)) {
		html = html.replace(
			/^(\w+)&lt;/,
			(_, name) => `<span class="hljs-title function_">${name}</span>&lt;`,
		);
	}

	return html;
}

/** Highlight a type or signature. Unlike in other code, a single capital letter is a generic here */
export const highlightType = (code: string) =>
	highlight(code, 'ts')
		.replaceAll(
			/hljs-title function_(?=">(boolean|extends)<)/g,
			(_, word: string) => notFunctions[word],
		)
		.replaceAll(
			// Comments, strings and tags are matched to leave them as they are
			/<span class="hljs-(?:comment|string)">[^<]*<|<(?:"[^"]*"|[^">])*>|\b[A-Z]\b/g,
			(match) => (match.startsWith('<') ? match : `<span class="hljs-variable">${match}</span>`),
		);

marked.use(markedHighlight({ langPrefix: 'hljs language-', highlight }));

const opts = { mangle: false, headerIds: false, gfm: true, breaks: true };

export const markdown = async (md: string) => md && marked(md, opts);

/** The first paragraph, list, etc. */
export const firstBlock = (md: string) =>
	marked.lexer(md, opts).find(({ type }) => type !== 'space')?.raw ?? '';
