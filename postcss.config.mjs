import autoprefixer from 'autoprefixer'
import cssnano from 'cssnano'
import postcssCustomMedia from 'postcss-custom-media'
import postcssMediaMinMax from '@csstools/postcss-media-minmax'
import sortMediaQueries from 'postcss-sort-media-queries'
import comments from 'postcss-discard-comments'
import cssImport from 'postcss-import'

const isProd = process.env.NODE_ENV === 'production'

/** @type {import('postcss-load-config').Config} */
export default {
	plugins: [
		cssImport(),
		postcssCustomMedia(),
		postcssMediaMinMax(),
		sortMediaQueries({ sort: 'desktop-first' }),
		autoprefixer(),
		...(isProd ? [cssnano(), comments({ removeAll: true })] : []),
	],
}
