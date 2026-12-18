import { resolve } from '$app/paths';

type LoadContext = {
	params: { package: string; version: string };
	url: URL;
	untrack: <T>(fn: () => T) => T;
};

/** `@link` tags are stored as `./name`, which only resolves from the list, not from a module page */
export function resolveLinks(html: string, { params, url, untrack }: LoadContext) {
	return html.replaceAll(/href="\.\/([^"]+)"/g, (_, module) => {
		// Not all of `params`, as that includes the overload of the current page
		const path = resolve('/[package]/[version]/[module]/[[overload]]', {
			package: params.package,
			version: params.version,
			module,
		});

		// `resolve` is relative on the server, so make it absolute to match the client
		const { pathname } = untrack(() => new URL(path, url.href));

		return `href="${pathname}"`;
	});
}
