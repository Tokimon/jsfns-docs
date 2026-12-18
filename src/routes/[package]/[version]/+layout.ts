import type { ListData } from '#lib/doc-builder/building/splitData.js';
import { resolveLinks } from '#lib/utils/resolve-links.js';
import type { LayoutLoadEvent } from './$types.js';

export async function load(event: LayoutLoadEvent) {
	const { params } = event;
	const { default: data } = (await import(
		`../../../lib/data/${params.package}/${params.version}/list.json`
	)) as { default: ListData };

	return {
		packageName: params.package,
		version: params.version,
		modules: data.modules.map((module) => ({
			...module,
			functions: module.functions.map((func) => ({
				...func,
				summary: resolveLinks(func.summary, event),
			})),
		})),
		allVersions: __VERSIONS__[params.package] ?? [],
	};
}
