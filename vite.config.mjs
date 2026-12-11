import fs from 'node:fs'
import path from 'node:path'
import { defineConfig } from 'vite'
import { paths } from './vite/paths.mjs'
import { pugPagesPlugin, getHtmlInputs, compilePugPages } from './vite/plugins/pug-pages.mjs'
import { spritesPlugin } from './vite/plugins/sprites.mjs'
import { faviconsPlugin } from './vite/plugins/favicons.mjs'
import { imagesPlugin } from './vite/plugins/images.mjs'
import { copyAssetsPlugin } from './vite/plugins/copy-assets.mjs'

export default defineConfig(({ command }) => {
	const isProd = command === 'build'

	if (isProd) fs.writeFileSync('/tmp/uiti-education-building', '')

	// './' — относительные пути к js/css (js/main.js), чтобы работало с /build/index.html
	const base = isProd ? './' : '/'

	compilePugPages({ isProd })

	return {
		base,
		publicDir: 'public',
		clearScreen: false,

		resolve: {
			alias: {
				'@': paths.scripts,
			},
		},

		css: {
			devSourcemap: true,
			preprocessorOptions: {
				scss: {
					loadPaths: [paths.styles, path.join(paths.root, 'node_modules')],
				},
			},
		},

		server: {
			port: 3000,
			open: true,
			cors: true,
			fs: {
				allow: [paths.root],
			},
		},

		preview: {
			port: 3000,
			open: '/build/',
		},

		build: {
			outDir: 'build',
			emptyOutDir: true,
			sourcemap: false,
			cssCodeSplit: true,
			rollupOptions: {
				input: getHtmlInputs(),
				output: {
					entryFileNames: 'js/[name]-[hash].js',
					chunkFileNames: 'js/[name]-[hash].js',
					assetFileNames: assetInfo => {
						const name = assetInfo.name || ''
						if (name.endsWith('.css')) return 'css/[name]-[hash][extname]'
						if (/\.(woff2?|ttf|otf|eot)$/i.test(name)) return 'fonts/[name][extname]'
						return 'assets/[name]-[hash][extname]'
					},
					manualChunks(id) {
						if (id.includes('node_modules/swiper')) return 'vendor-swiper'
						//if (id.includes('node_modules/@fancyapps/ui')) return 'vendor-fancybox'
					},
				},
			},
		},

		plugins: [spritesPlugin(), faviconsPlugin(), imagesPlugin(), copyAssetsPlugin(), pugPagesPlugin({ isProd })],
	}
})
