import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
export const root = path.resolve(__dirname, '..')

export const paths = {
	root,
	src: path.join(root, 'src'),
	markup: path.join(root, 'src/markup'),
	pages: path.join(root, 'src/markup/pages'),
	styles: path.join(root, 'src/styles'),
	scripts: path.join(root, 'src/scripts'),
	assets: path.join(root, 'src/assets'),
	images: path.join(root, 'src/assets/images'),
	favicons: path.join(root, 'src/assets/favicons'),
	icons: path.join(root, 'src/assets/icons'),
	iconsMono: path.join(root, 'src/assets/icons/mono'),
	iconsMulti: path.join(root, 'src/assets/icons/multi'),
	fonts: path.join(root, 'src/assets/fonts'),
	public: path.join(root, 'public'),
	publicImg: path.join(root, 'public/img'),
	publicFonts: path.join(root, 'public/fonts'),
	build: path.join(root, 'build'),
	tempHtml: path.join(root, '.vite-temp'),
	/** HTML-entry на корне проекта — нужно для корректных относительных путей (base: './') */
	htmlEntries: root,
}
