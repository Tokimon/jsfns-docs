import type { ModuleMethodSignature } from '../type-parsing/buildModuleMethod.js';
import type { CustomTypeEntry } from '../type-parsing/buildTypeAlias.js';
import type { ModuleEntry } from '../type-parsing/prepareModules.js';

/** What a card in the module list shows */
export type ModuleListEntry = {
	name: string;
	functions: { name: string; params: string[]; summary: string }[];
};

/** What a module page shows */
export type ModuleDetails = {
	name: string;
	functions: Omit<ModuleMethodSignature, 'summary'>[];
};

export type ListData = { modules: ModuleListEntry[] };
export type DetailsData = { modules: ModuleDetails[]; customTypes: CustomTypeEntry[] };

/** In two files, so the module list doesn't have to load all the details */
export function splitData(
	modules: ModuleEntry[],
	customTypes: CustomTypeEntry[],
): { list: ListData; details: DetailsData } {
	return {
		list: {
			modules: modules.map(({ name, functions }) => ({
				name,
				functions: functions.map(({ name, params, summary }) => ({
					name,
					params: params.map((param) => param.name),
					summary,
				})),
			})),
		},
		details: {
			modules: modules.map(({ name, functions }) => ({
				name,
				functions: functions.map(({ summary, ...details }) => details),
			})),
			customTypes,
		},
	};
}
