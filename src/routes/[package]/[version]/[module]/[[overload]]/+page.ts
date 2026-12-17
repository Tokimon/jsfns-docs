import { redirect } from '@sveltejs/kit';
import { resolve } from '$app/paths';
import type { PageLoadEvent } from './$types';

export async function load({ params, parent }: PageLoadEvent) {
	const { modules } = await parent();
	const module = modules.find((m) => m.name === params.module);

	if (!module) redirect(307, resolve('/[package]/[version]', params));

	// The first overload has no number in the URL, so every overload has only one URL
	const overloadIndex = params.overload === undefined ? 0 : Number(params.overload) - 1;

	if (params.overload !== undefined && !(overloadIndex > 0 && module.functions[overloadIndex])) {
		redirect(
			307,
			resolve('/[package]/[version]/[module]/[[overload]]', { ...params, overload: undefined }),
		);
	}

	return { module, overloadIndex };
}
