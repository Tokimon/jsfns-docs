import { redirect } from '@sveltejs/kit';
import { resolve } from '$app/paths';
import type { DetailsData } from '#lib/doc-builder/building/splitData.js';
import { toOverloadIndex } from '#lib/utils/overload.js';
import { resolveLinks } from '#lib/utils/resolve-links.js';
import type { PageLoadEvent } from './$types';

export async function load(event: PageLoadEvent) {
	const { params } = event;
	const { default: data } = (await import(
		`../../../../../lib/data/${params.package}/${params.version}/details.json`
	)) as { default: DetailsData };

	const module = data.modules.find((m) => m.name === params.module);

	if (!module) redirect(307, resolve('/[package]/[version]', params));

	const overloadIndex = toOverloadIndex(params.overload);

	if (params.overload !== undefined && !(overloadIndex > 0 && module.functions[overloadIndex])) {
		redirect(
			307,
			resolve('/[package]/[version]/[module]/[[overload]]', { ...params, overload: undefined }),
		);
	}

	return {
		module: {
			...module,
			functions: module.functions.map((func) => ({
				...func,
				comment: resolveLinks(func.comment, event),
				returns: resolveLinks(func.returns, event),
				remarks: func.remarks.map((remark) => resolveLinks(remark, event)),
			})),
		},
		customTypes: data.customTypes,
		overloadIndex,
	};
}
