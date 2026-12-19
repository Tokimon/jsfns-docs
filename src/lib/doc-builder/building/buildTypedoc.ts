import { randomUUID } from 'node:crypto';
import { realpath, unlink, writeFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { Application, type JSONOutput, type NormalizedPath, TSConfigReader } from 'typedoc';

const cwd = process.cwd();

export async function buildTypedoc(packagePath: string): Promise<JSONOutput.ProjectReflection> {
	const tempTsconfig = join(cwd, `.tsconfig.jsdoc.${randomUUID()}.json`);
	const realPackagePath = await realpath(packagePath);
	const relPath = relative(cwd, realPackagePath);

	await writeFile(
		tempTsconfig,
		JSON.stringify({
			compilerOptions: { skipLibCheck: true },
			include: [relPath + '/**/*.d.ts'],
		}),
	);

	try {
		const app = await Application.bootstrap(
			{
				entryPointStrategy: 'expand',
				readme: 'none',
				tsconfig: tempTsconfig,
				// A nested dependency would also change the path (and with that the name) of the modules
				exclude: ['**/index.d.ts', '**/node_modules/@jsfns/*/node_modules/**'],
				entryPoints: [packagePath],
				treatWarningsAsErrors: true,
			},
			[new TSConfigReader()],
		);

		const project = await app.convert();

		if (!project) {
			throw new Error(
				`TypeDoc failed to convert ${packagePath} (${app.logger.errorCount} errors, ${app.logger.warningCount} warnings)`,
			);
		}

		return app.serializer.projectToObject(project, packagePath as NormalizedPath);
	} finally {
		await unlink(tempTsconfig).catch((err) => {
			console.warn(`Failed to remove temp tsconfig ${tempTsconfig}: ${err.message}`);
		});
	}
}
