/**
 * Multi-page Pug → HTML для Vite.
 *
 * HTML-entry пишутся в корень проекта (index.html, pages.html),
 * чтобы при base: './' пути к js/css были относительными: js/…, css/…
 * В dev HTML отдаётся через transformIndexHtml.
 */

import fs from 'node:fs'
import path from 'node:path'
import pug from 'pug'
import pugIncludeGlob from 'pug-include-glob'
import * as sass from 'sass'
import jstransformer from 'jstransformer'
import markdownIt from 'jstransformer-markdown-it'
import kbd from 'markdown-it-kbd'
import markdownItAttrs from 'markdown-it-attrs'
import { paths } from '../paths.mjs'

const md = jstransformer(markdownIt)

const ensureDir = dir => fs.mkdirSync(dir, { recursive: true })

const walkPugPages = () => {
	if (!fs.existsSync(paths.pages)) return []
	const result = []

	const walk = dir => {
		for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
			const full = path.join(dir, entry.name)
			if (entry.isDirectory()) walk(full)
			else if (entry.name.endsWith('.pug') && !entry.name.startsWith('_')) {
				result.push(full)
			}
		}
	}

	walk(paths.pages)
	return result
}

let criticalCssCache = ''

const compileCriticalCss = () => {
	if (criticalCssCache) return criticalCssCache

	const result = sass.compile(path.join(paths.styles, '_critical.scss'), {
		loadPaths: [paths.styles, path.join(paths.root, 'node_modules'), paths.root],
		style: 'compressed',
		sourceMap: false,
	})

	criticalCssCache = result.css.replace(/\/\*# sourceMappingURL=[\s\S]*?\*\//g, '').replaceAll('&quot;', '"')
	return criticalCssCache
}

const createFilters = () => ({
	'markdown-it': (text, options = {}) => {
		const inline = options.inline || false
		return md.render(text, {
			plugins: [kbd, markdownItAttrs],
			inline,
		}).body
	},

	'critical-css': () => compileCriticalCss(),

	'special-chars': text => text.replaceAll('<', '&lt;').replaceAll('>', '&gt;'),
})

/** Путь HTML-entry в корне проекта (нужен для base: './') */
const pageToHtmlPath = pageFile => {
	const rel = path.relative(paths.pages, pageFile).replace(/\.pug$/, '.html')
	return path.join(paths.root, rel)
}

export const getHtmlInputs = () => {
	const inputs = {}
	for (const page of walkPugPages()) {
		const rel = path.relative(paths.pages, page).replace(/\.pug$/, '')
		const name = rel.split(path.sep).join('/') || 'index'
		inputs[name] = pageToHtmlPath(page)
	}
	return inputs
}

const buildLock = path.join('/tmp', 'uiti-education-building')

export const compilePugPages = ({ isProd = false } = {}) => {
	criticalCssCache = ''
	const filters = createFilters()
	const pages = walkPugPages()

	for (const page of pages) {
		const html = pug.renderFile(page, {
			doctype: 'html',
			pretty: true,
			basedir: paths.markup,
			plugins: [pugIncludeGlob()],
			filters,
			// Важно: локали на верхнем уровне опций (не в locals: {})
			buildEnv: isProd ? 'prod' : 'dev',
			version: Date.now(),
		})

		const outFile = pageToHtmlPath(page)
		ensureDir(path.dirname(outFile))
		fs.writeFileSync(outFile, html)
	}

	return pages
}

const resolvePageFile = urlPath => {
	let page = urlPath.split('?')[0] || '/'
	if (page === '/') page = '/index.html'
	if (!page.endsWith('.html')) {
		if (page.includes('.')) return null
		page = `${page.replace(/\/$/, '')}.html`
	}
	const file = path.join(paths.root, page.replace(/^\//, ''))
	return fs.existsSync(file) ? file : null
}

/** Удаляет сгенерированные HTML-entry из корня (после build) */
const cleanupRootHtmlEntries = () => {
	for (const page of walkPugPages()) {
		const file = pageToHtmlPath(page)
		if (fs.existsSync(file)) fs.unlinkSync(file)
	}
}

/** Дубликаты HTML entry, которые Vite кладёт в build/assets/ — на выкладку не нужны */
const cleanupBuildAssetsDir = () => {
	const dir = path.join(paths.build, 'assets')
	if (!fs.existsSync(dir)) return
	fs.rmSync(dir, { recursive: true, force: true })
}

export function pugPagesPlugin({ isProd = false } = {}) {
	const compile = () => compilePugPages({ isProd })

	return {
		name: 'pug-pages',
		config() {
			compile()

			return {
				build: {
					rollupOptions: {
						input: getHtmlInputs(),
					},
				},
				server: {
					fs: {
						allow: [paths.root],
					},
				},
			}
		},
		buildStart() {
			fs.writeFileSync(buildLock, '')
			compile()
		},
		transformIndexHtml: {
			order: 'post',
			handler(html) {
				if (!isProd) return html

				let result = html
					// Сайт открывается из корня домена
					.replace(/<base\s+href=["'][^"']*["']\s*\/?>/i, '<base href="/">')
					// Как у картинок: js/… и css/… без префикса ./
					.replace(/\b(href|src)=["']\.\/([^"']+)["']/g, '$1="$2"')

				const entryScripts = []
				const chunkPreloads = []

				result = result.replace(
					/<script type="module" crossorigin src="(js\/[^"]+)"><\/script>\s*/g,
					(_match, src) => {
						if (/(^|\/)main-/.test(src)) entryScripts.push(src)
						else chunkPreloads.push(src)
						return ''
					},
				)

				const injected = [
					...chunkPreloads.map(src => `<link rel="modulepreload" crossorigin href="${src}">`),
					...entryScripts.map(src => `<script type="module" crossorigin src="${src}"></script>`),
				].join('\n    ')

				if (injected) {
					result = result.replace(/<\/head>/i, `    ${injected}\n  </head>`)
				}

				return result
			},
		},
		closeBundle() {
			if (fs.existsSync(buildLock)) fs.unlinkSync(buildLock)
			if (isProd) {
				cleanupBuildAssetsDir()
				cleanupRootHtmlEntries()
			}
		},
		configurePreviewServer(server) {
			// HTML с <base href="/build/">: preview отдаёт outDir как /,
			// поэтому /build/* проксируем в корень preview.
			server.middlewares.use((req, _res, next) => {
				const url = req.url || '/'
				if (url === '/build' || url.startsWith('/build/')) {
					req.url = url.slice('/build'.length) || '/'
				}
				next()
			})
		},
		configureServer(server) {
			if (fs.existsSync(buildLock)) fs.unlinkSync(buildLock)
			compile()

			const watchRoots = [paths.markup, paths.styles, paths.icons]
			for (const root of watchRoots) {
				if (fs.existsSync(root)) server.watcher.add(root)
			}

			server.watcher.on('all', (_event, file) => {
				if (fs.existsSync(buildLock)) return

				const isMarkup = file.startsWith(paths.markup) && file.endsWith('.pug')
				const isStyle = file.startsWith(paths.styles) && /\.s[ac]ss$/i.test(file)
				const isSprite = file.startsWith(paths.icons) && path.basename(file).startsWith('sprite-')

				if (!isMarkup && !isStyle && !isSprite) return

				compile()
				server.ws.send({ type: 'full-reload' })
			})

			server.middlewares.use(async (req, res, next) => {
				if (req.method !== 'GET' && req.method !== 'HEAD') return next()

				const url = req.url || '/'
				// Не перехватываем исходники и служебные URL Vite
				if (url.startsWith('/src/') || url.startsWith('/@') || url.startsWith('/node_modules/')) {
					return next()
				}

				const file = resolvePageFile(url)
				if (!file) return next()

				try {
					const html = fs.readFileSync(file, 'utf8')
					const transformed = await server.transformIndexHtml(url, html)
					res.statusCode = 200
					res.setHeader('Content-Type', 'text/html; charset=utf-8')
					res.end(transformed)
				} catch (error) {
					next(error)
				}
			})
		},
	}
}
