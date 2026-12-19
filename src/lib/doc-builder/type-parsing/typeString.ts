import type { JSONOutput } from 'typedoc';
import { logFullObject } from '#lib/doc-builder/utils/log.js';
import { buildArray } from './buildArray.js';
import { buildConditional } from './buildConditional.js';
import { buildIndexedAccess } from './buildIndexedAccess.js';
import { buildIntersection } from './buildIntersection.js';
import { buildIntrinsic } from './buildIntrinsic.js';
import { buildLiteral } from './buildLiteral.js';
import { buildMapped } from './buildMapped.js';
import { buildNamedTupleMember } from './buildNamedTupleMember.js';
import { buildPredicate } from './buildPredicate.js';
import { buildReference } from './buildReference.js';
import { buildReflection } from './buildReflection.js';
import { buildTemplateLiteral } from './buildTemplateLiteral.js';
import { buildTuple } from './buildTuple.js';
import { buildTypeOperator } from './buildTypeOperator.js';
import { buildUnion } from './buildUnion.js';

export type TypeStringOptions = {
	nonNull?: boolean;
	commentExtractor?: string[];
	/** Collects the names of all types that are referred to */
	references?: Set<string>;
	hasFailure: boolean;
};

/** Build a part of a type with other options, but still register references and failures */
export function withOptions<T>(
	parent: TypeStringOptions,
	options: Omit<TypeStringOptions, 'hasFailure'>,
	build: (options: TypeStringOptions) => T,
) {
	const opts = { references: parent.references, ...options, hasFailure: false };
	const result = build(opts);
	if (opts.hasFailure) parent.hasFailure = true;

	return result;
}

export type TypeStringFunction = (
	type: JSONOutput.SomeType,
	options: TypeStringOptions,
) => string | 'FAILURE';

export const typeString: TypeStringFunction = (type, options) => {
	try {
		switch (type.type) {
			case 'array':
				return buildArray(type, options);
			case 'predicate':
				return buildPredicate(type, options);
			case 'intrinsic':
				return buildIntrinsic(type, options);
			case 'literal':
				return buildLiteral(type, options);
			case 'templateLiteral':
				return buildTemplateLiteral(type, options);
			case 'query':
				return `typeof ${typeString(type.queryType, options)}`;
			case 'optional':
				return `${typeString(type.elementType, options)}?`;
			case 'rest':
				return `...${typeString(type.elementType, options)}`;
			case 'unknown':
				return type.name;
			case 'tuple':
				return buildTuple(type, options);
			case 'intersection':
				return buildIntersection(type, options);
			case 'union':
				return buildUnion(type, options);
			case 'namedTupleMember':
				return buildNamedTupleMember(type, options);
			case 'reflection':
				return buildReflection(type, options);
			case 'reference':
				return buildReference(type, options);
			case 'conditional':
				return buildConditional(type, options);
			case 'typeOperator':
				return buildTypeOperator(type, options);
			case 'indexedAccess':
				return buildIndexedAccess(type, options);
			case 'mapped':
				return buildMapped(type, options);
			case 'inferred':
				return `infer ${type.name}`;
			default:
				throw 'Unknown type';
		}
	} catch {
		options.hasFailure = true;
		console.log('UNKNOWN TYPE:', type.type);
		logFullObject(type);
		return 'FAILURE';
	}
};
