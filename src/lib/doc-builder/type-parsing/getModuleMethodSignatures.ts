import type { JSONOutput } from 'typedoc';
import { ReflectionKind } from 'typedoc/models';

/**
 * The comment of `const fn = () => {}` is split: `@returns` is on the signature, while the
 * description and the other tags (examples, remarks…) are on the variable.
 */
function mergeComments(
	variable?: JSONOutput.Comment,
	signature?: JSONOutput.Comment,
): JSONOutput.Comment | undefined {
	if (!variable || !signature) return signature ?? variable;

	return {
		...signature,
		summary: signature.summary.length ? signature.summary : variable.summary,
		blockTags: [...(variable.blockTags ?? []), ...(signature.blockTags ?? [])],
	};
}

/** A class is listed as its constructor (which then carries the docs of the class) and its methods */
function getClassSignatures({ name, comment, children = [] }: JSONOutput.DeclarationReflection) {
	const ofKind = (kind: ReflectionKind) =>
		children
			.filter((child) => child.kind === kind)
			.sort((a, b) => a.id - b.id) // As in the source, instead of alphabetically
			.flatMap(({ signatures }) => signatures ?? []);

	return [
		...ofKind(ReflectionKind.Constructor).map((signature) => ({
			...signature,
			name: `new ${name}`,
			comment: signature.comment ?? comment,
		})),
		...ofKind(ReflectionKind.Method),
	];
}

export function getModuleMethodSignatures(module: JSONOutput.DeclarationReflection) {
	let defaultFuncID = -1;
	const moduleMethods: { id: number; signatures: JSONOutput.SignatureReflection[] }[] = [];

	for (const child of module.children ?? []) {
		if (child.kind === ReflectionKind.TypeAlias) continue;

		if (child.kind === ReflectionKind.Reference) {
			if (child.name === 'default')
				defaultFuncID = (child as JSONOutput.ReferenceReflection).target;
		} else if (child.kind === ReflectionKind.Function) {
			const { id, signatures } = child;
			if (signatures) moduleMethods.push({ id, signatures });
		} else if (child.kind === ReflectionKind.Class) {
			moduleMethods.push({ id: child.id, signatures: getClassSignatures(child) });
		} else {
			let { signatures } = child;

			if (!signatures && child.type?.type === 'reflection' && child.type.declaration.signatures) {
				signatures = child.type.declaration.signatures.map((signature) => ({
					...signature,
					comment: mergeComments(child.comment, signature.comment),
				}));
			}

			if (signatures) {
				moduleMethods.push({
					id: child.id,
					signatures: signatures.map((signature) =>
						signature.name === '__type'
							? {
									...signature,
									name: child.name === '__type' ? module.name : child.name,
								}
							: signature,
					),
				});
			}
		}
	}

	moduleMethods.sort((a, b) => {
		if (a.id === defaultFuncID) return -1;
		if (b.id === defaultFuncID) return 1;
		return 0;
	});

	return moduleMethods.flatMap(({ signatures }) => signatures);
}
