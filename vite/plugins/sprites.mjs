/**
 * SVG-спрайты (mono / multi) — аналог gulp-svg-symbol-view.
 */

import fs from 'node:fs'
import path from 'node:path'
import { optimize } from 'svgo'
import { paths } from '../paths.mjs'

const ensureDir = dir => fs.mkdirSync(dir, { recursive: true })

const listIcons = dir => {
	if (!fs.existsSync(dir)) return []
	return fs
		.readdirSync(dir)
		.filter(name => name.startsWith('icon-') && name.endsWith('.svg'))
		.sort()
}

const extractSvgParts = svg => {
	const viewBoxMatch = svg.match(/viewBox=["']([^"']+)["']/i)
	const widthMatch = svg.match(/\bwidth=["']([^"']+)["']/i)
	const heightMatch = svg.match(/\bheight=["']([^"']+)["']/i)
	const inner = svg
		.replace(/<\?xml[^>]*>/gi, '')
		.replace(/<!DOCTYPE[^>]*>/gi, '')
		.replace(/<svg[^>]*>/i, '')
		.replace(/<\/svg>/i, '')
		.trim()

	let viewBox = viewBoxMatch?.[1]
	if (!viewBox && widthMatch && heightMatch) {
		viewBox = `0 0 ${widthMatch[1]} ${heightMatch[1]}`
	}

	return { viewBox: viewBox || '0 0 24 24', inner }
}

const buildSprite = (iconsDir, outName, mono) => {
	const files = listIcons(iconsDir)
	const outPath = path.join(paths.icons, `${outName}.svg`)
	const publicPath = path.join(paths.publicImg, `${outName}.svg`)

	if (files.length === 0) {
		ensureDir(paths.icons)
		ensureDir(paths.publicImg)
		fs.writeFileSync(outPath, '')
		fs.writeFileSync(publicPath, '')
		return outPath
	}

	const plugins = mono
		? [
				'cleanupIds',
				'removeRasterImages',
				'removeStyleElement',
				'removeUselessDefs',
				{ name: 'removeViewBox', active: false },
				'removeComments',
				{
					name: 'removeAttrs',
					params: { attrs: ['class', 'data-name'] },
				},
			]
		: [
				'cleanupIds',
				'removeUselessDefs',
				{ name: 'removeViewBox', active: false },
				'removeComments',
				{ name: 'removeUselessStrokeAndFill', active: false },
				'inlineStyles',
				{
					name: 'removeAttrs',
					params: { attrs: ['class', 'data-name'] },
				},
			]

	const symbols = []
	const views = []
	const uses = []
	let offsetY = 0

	for (const file of files) {
		const id = path.basename(file, '.svg')
		const raw = fs.readFileSync(path.join(iconsDir, file), 'utf8')
		const { data } = optimize(raw, { multipass: true, plugins })
		const { viewBox, inner } = extractSvgParts(data)
		const [, , width = '24', height = '24'] = viewBox.split(/\s+/).map(Number)

		symbols.push(`<symbol id="${id}" viewBox="${viewBox}">${inner}</symbol>`)
		views.push(`<view id="${id}-view" viewBox="0 ${offsetY} ${width} ${height}"/>`)
		uses.push(`<use href="#${id}" x="0" y="${offsetY}" width="${width}" height="${height}"/>`)
		offsetY += height + 10
	}

	const sprite = `<svg xmlns="http://www.w3.org/2000/svg">${symbols.join('')}${views.join('')}${uses.join('')}</svg>`

	ensureDir(paths.icons)
	ensureDir(paths.publicImg)
	fs.writeFileSync(outPath, sprite)
	fs.writeFileSync(publicPath, sprite)

	return outPath
}

export const generateSprites = () => {
	buildSprite(paths.iconsMono, 'sprite-mono', true)
	buildSprite(paths.iconsMulti, 'sprite-multi', false)
}

export function spritesPlugin() {
	return {
		name: 'sprites',
		buildStart() {
			generateSprites()
		},
		configureServer(server) {
			const watchDirs = [paths.iconsMono, paths.iconsMulti]
			for (const dir of watchDirs) {
				if (fs.existsSync(dir)) server.watcher.add(dir)
			}

			server.watcher.on('all', (event, file) => {
				if (!/\.svg$/i.test(file)) return
				if (!file.includes(`${path.sep}icons${path.sep}`)) return
				if (path.basename(file).startsWith('sprite-')) return

				generateSprites()
				server.ws.send({ type: 'full-reload' })
			})
		},
	}
}
