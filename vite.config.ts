import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';
import { getVersions } from './src/lib/data/versions.js';

const versions = getVersions();

const entries: ('*' | `/${string}`)[] = ['*'];
for (const [pkg, vers] of Object.entries(versions)) {
	for (const v of vers) {
		entries.push(`/${pkg}/${v}`);
	}
}

export default defineConfig({
	plugins: [
		sveltekit({
			adapter: adapter({
				pages: 'docs',
				assets: 'docs',
				fallback: undefined,
				precompress: false,
				strict: true,
			}),
			prerender: {
				entries,
			},
			paths: {
				base: (process.env.BASE_PATH || '') as '' | `/${string}`,
			},
			version: {
				name: 'static',
			},
		}),
	],
	define: {
		__VERSIONS__: JSON.stringify(versions),
	},
	ssr: {
		noExternal: ['@jsfns/core', '@jsfns/web'],
	},
});
