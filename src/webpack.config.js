/**
 * wp-scripts build of the admin app (admin/src) into kairopop/build.
 *
 * `@core` resolves to admin/src/platform/core first, then to the copy of the
 * Shopify app's core in admin/src/shared/core (bin/sync-admin-core), so the
 * three platform files the plugin owns replace their Shopify versions.
 */
const path = require( 'path' );
const webpack = require( 'webpack' );
const defaultConfig = require( '@wordpress/scripts/config/webpack.config' );

const src = ( ...parts ) => path.resolve( __dirname, 'admin/src', ...parts );

module.exports = {
	...defaultConfig,
	entry: { index: src( 'index.tsx' ) },
	output: { ...defaultConfig.output, path: path.resolve( __dirname, 'kairopop/build' ) },
	resolve: {
		...defaultConfig.resolve,
		alias: {
			...defaultConfig.resolve.alias,
			'@core': [ src( 'platform/core' ), src( 'shared/core' ) ],
			'@popup-embed': src( 'shared/popup-embed' ),
			'@ui': src( 'ui' ),
		},
	},
	// The main bundle; each language's strings load as their own chunk.
	performance: {
		...defaultConfig.performance,
		maxAssetSize: 400 * 1024,
		maxEntrypointSize: 400 * 1024,
	},
	plugins: [
		...defaultConfig.plugins,
		// Shopify's Vite env; the MCP address is the Kairopop API, not this site.
		new webpack.DefinePlugin( {
			'import.meta.env.VITE_API_BASE_URL': 'window.kairopopAdmin.apiUrl',
			'import.meta.env.VITE_I18N_PSEUDO': 'undefined',
		} ),
	],
};
