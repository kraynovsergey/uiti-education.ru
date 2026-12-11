/**
 * Фавиконки из SVG через sharp (без ImageMagick).
 */

import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import toIco from 'to-ico'
import { paths } from '../paths.mjs'

const SOURCE = path.join(paths.favicons, 'favicon.svg')

const ensureDir = dir => fs.mkdirSync(dir, { recursive: true })

const resizePng = async (input, size) =>
	sharp(input).resize(size, size, { fit: 'cover', withoutEnlargement: false }).png({ quality: 100 }).toBuffer()

export const generateFavicons = async () => {
	if (!fs.existsSync(SOURCE)) {
		console.warn('[favicons] Не найден src/assets/favicons/favicon.svg')
		return
	}

	process.env.OPENSSL_CONF ??= '/dev/null'

	ensureDir(paths.favicons)
	ensureDir(paths.publicImg)

	const pngBase = await sharp(SOURCE).png({ quality: 100 }).toBuffer()

	const sizes = [
		{ name: 'favicon-512.png', size: 512 },
		{ name: 'favicon-192.png', size: 192 },
		{ name: 'apple-touch-icon.png', size: 180 },
	]

	for (const { name, size } of sizes) {
		const buffer = await resizePng(pngBase, size)
		fs.writeFileSync(path.join(paths.favicons, name), buffer)
		fs.writeFileSync(path.join(paths.publicImg, name), buffer)
	}

	const icoPng = await resizePng(pngBase, 32)
	const ico = await toIco([icoPng])
	fs.writeFileSync(path.join(paths.favicons, 'favicon.ico'), ico)
	fs.writeFileSync(path.join(paths.publicImg, 'favicon.ico'), ico)

	const svg = fs.readFileSync(SOURCE)
	fs.writeFileSync(path.join(paths.publicImg, 'favicon.svg'), svg)
}

export function faviconsPlugin() {
	let running = false

	const run = async () => {
		if (running) return
		running = true
		try {
			await generateFavicons()
		} finally {
			running = false
		}
	}

	return {
		name: 'favicons',
		async buildStart() {
			await run()
		},
		configureServer(server) {
			server.watcher.add(SOURCE)
			server.watcher.on('change', async file => {
				if (path.resolve(file) !== path.resolve(SOURCE)) return
				await run()
				server.ws.send({ type: 'full-reload' })
			})
		},
	}
}
