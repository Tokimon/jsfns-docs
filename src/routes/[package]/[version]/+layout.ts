import { resolve } from '$app/paths';
import type { CustomTypeEntry } from '#lib/doc-builder/type-parsing/findCustomTypes.js';
import type { ModuleEntry } from '#lib/doc-builder/type-parsing/prepareModules.js';
import type { LayoutLoadEvent } from './$types.js';

type DocData = { modules: ModuleEntry[]; customTypes: CustomTypeEntry[] };

/** `@link` tags are stored as `./name`, which only resolves from the list, not from a module page */
function resolveLinks(html: string, { params, url, untrack }: LayoutLoadEvent) {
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

export async function load(event: LayoutLoadEvent) {
	const { params } = event;
	const { default: data } = (await import(
		`../../../lib/data/${params.package}/${params.version}.json`
	)) as { default: DocData };

	return {
		packageName: params.package,
		version: params.version,
		modules: data.modules.map((module) => ({
			...module,
			functions: module.functions.map((func) => ({
				...func,
				summary: resolveLinks(func.summary, event),
				comment: resolveLinks(func.comment, event),
				descriptions: resolveLinks(func.descriptions, event),
				remarks: func.remarks.map((remark) => resolveLinks(remark, event)),
			})),
		})),
		customTypes: data.customTypes,
		allVersions: __VERSIONS__[params.package] ?? [],
	};
}
