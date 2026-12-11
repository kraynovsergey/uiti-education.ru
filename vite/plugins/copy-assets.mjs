/**
 * Копирование шрифтов, robots.txt, manifest.json в public/.
 */

import fs from 'node:fs'
import path from 'node:path'
import { paths } from '../paths.mjs'

const ensureDir = dir => fs.mkdirSync(dir, { recursive: true })

const copyFile = (src, dest) => {
	ensureDir(path.dirname(dest))
	fs.copyFileSync(src, dest)
}

const copyDir = (srcDir, destDir) => {
	if (!fs.existsSync(srcDir)) return
	ensureDir(destDir)

	for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
		if (entry.name.startsWith('.')) continue
		const from = path.join(srcDir, entry.name)
		const to = path.join(destDir, entry.name)
		if (entry.isDirectory()) copyDir(from, to)
		else copyFile(from, to)
	}
}

export const copyStaticAssets = () => {
	copyDir(paths.fonts, paths.publicFonts)

	const rootFiles = ['robots.txt', 'manifest.json']
	for (const name of rootFiles) {
		const src = path.join(paths.assets, name)
		if (fs.existsSync(src)) copyFile(src, path.join(paths.public, name))
	}
}

export function copyAssetsPlugin() {
	return {
		name: 'copy-assets',
		buildStart() {
			copyStaticAssets()
		},
		configureServer(server) {
			const watchTargets = [paths.fonts, paths.assets]
			for (const target of watchTargets) {
				if (fs.existsSync(target)) server.watcher.add(target)
			}

			server.watcher.on('all', (event, file) => {
				const isFont = file.startsWith(paths.fonts)
				const isRootAsset =
					path.dirname(file) === paths.assets && ['robots.txt', 'manifest.json'].includes(path.basename(file))

				if (!isFont && !isRootAsset) return
				copyStaticAssets()
				server.ws.send({ type: 'full-reload' })
			})
		},
	}
}