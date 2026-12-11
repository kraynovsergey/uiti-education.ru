/**
 * Оптимизация изображений + WebP/AVIF.
 */

import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import { paths } from '../paths.mjs'

const RASTER_EXT = new Set(['.jpg', '.jpeg', '.png', '.gif', '.webp', '.avif'])
const CONVERT_EXT = new Set(['.jpg', '.jpeg', '.png'])

const ensureDir = dir => fs.mkdirSync(dir, { recursive: true })

const walkFiles = dir => {
	if (!fs.existsSync(dir)) return []
	const result = []

	for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
		const full = path.join(dir, entry.name)
		if (entry.name.startsWith('.')) continue
		if (entry.isDirectory()) result.push(...walkFiles(full))
		else result.push(full)
	}

	return result
}

const relativeOut = (file, fromDir) => path.join(paths.publicImg, path.relative(fromDir, file))

const isNewer = (src, dest) => {
	if (!fs.existsSync(dest)) return true
	return fs.statSync(src).mtimeMs > fs.statSync(dest).mtimeMs
}

const optimizeRaster = async (src, dest, isProd) => {
	ensureDir(path.dirname(dest))
	const ext = path.extname(src).toLowerCase()

	if (!isProd || !RASTER_EXT.has(ext)) {
		fs.copyFileSync(src, dest)
		return
	}

	const image = sharp(src)

	if (ext === '.jpg' || ext === '.jpeg') {
		await image.jpeg({ quality: 75, progressive: true, mozjpeg: true }).toFile(dest)
	} else if (ext === '.png') {
		await image.png({ quality: 85, compressionLevel: 8 }).toFile(dest)
	} else if (ext === '.gif') {
		await image.gif().toFile(dest)
	} else {
		fs.copyFileSync(src, dest)
	}
}

const convertFormat = async (src, dest, format) => {
	ensureDir(path.dirname(dest))
	const image = sharp(src)

	if (format === 'webp') {
		await image.webp({ quality: 80 }).toFile(dest)
	} else {
		await image.avif({ quality: 80, effort: 2 }).toFile(dest)
	}
}

const processSvg = async (src, dest, isProd) => {
	ensureDir(path.dirname(dest))
	if (!isProd) {
		fs.copyFileSync(src, dest)
		return
	}

	const { optimize } = await import('svgo')
	const raw = fs.readFileSync(src, 'utf8')
	const { data } = optimize(raw, {
		multipass: true,
		plugins: [
			'cleanupIds',
			'removeUselessDefs',
			{ name: 'removeViewBox', active: false },
			'removeComments',
			'mergePaths',
			{ name: 'minifyStyles', active: false },
		],
	})
	fs.writeFileSync(dest, data)
}

export const processImages = async ({ isProd = false, force = false } = {}) => {
	ensureDir(paths.publicImg)

	const files = walkFiles(paths.images)

	await Promise.all(
		files.map(async src => {
			const ext = path.extname(src).toLowerCase()
			const dest = relativeOut(src, paths.images)

			if (ext === '.svg') {
				if (force || isNewer(src, dest)) await processSvg(src, dest, isProd)
				return
			}

			if (RASTER_EXT.has(ext)) {
				if (force || isNewer(src, dest)) await optimizeRaster(src, dest, isProd)
			} else {
				if (force || isNewer(src, dest)) {
					ensureDir(path.dirname(dest))
					fs.copyFileSync(src, dest)
				}
			}

			if (CONVERT_EXT.has(ext)) {
				const base = dest.slice(0, -ext.length)
				const webp = `${base}.webp`
				const avif = `${base}.avif`
				if (force || isNewer(src, webp)) await convertFormat(src, webp, 'webp')
				if (force || isNewer(src, avif)) await convertFormat(src, avif, 'avif')
			}
		}),
	)
}

export function imagesPlugin() {
	let isProd = false
	let running = false

	const run = async (force = false) => {
		if (running) return
		running = true
		try {
			await processImages({ isProd, force })
		} finally {
			running = false
		}
	}

	return {
		name: 'images',
		configResolved(config) {
			isProd = config.command === 'build'
		},
		async buildStart() {
			await run(true)
		},
		configureServer(server) {
			if (fs.existsSync(paths.images)) server.watcher.add(paths.images)

			server.watcher.on('all', async (event, file) => {
				if (!file.startsWith(paths.images)) return
				await run(false)
				server.ws.send({ type: 'full-reload' })
			})
		},
	}
}
