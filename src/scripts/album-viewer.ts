import Swiper from 'swiper'
import { Navigation, Thumbs } from 'swiper/modules'
import 'swiper/css'

const dialog = document.querySelector<HTMLDialogElement>('.js-album-viewer')
const photosEl = dialog?.querySelector<HTMLElement>('.js-album-swiper')
const thumbsEl = dialog?.querySelector<HTMLElement>('.js-album-thumbs')

if (dialog && photosEl && thumbsEl) {
	const shots = [...document.querySelectorAll<HTMLButtonElement>('.js-album-shot')]
	const count = dialog.querySelector<HTMLElement>('.js-album-viewer-count')
	const download = dialog.querySelector<HTMLAnchorElement>('.js-album-viewer-download')
	const expand = dialog.querySelector<HTMLButtonElement>('.js-album-expand')
	const total = dialog.dataset.total || String(shots.length)
	const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

	const thumbs = new Swiper(thumbsEl, {
		modules: [Thumbs],
		slidesPerView: 'auto',
		spaceBetween: 12,
		watchSlidesProgress: true,
		centerInsufficientSlides: true,
		slideToClickedSlide: true,
		speed: reduced ? 0 : 300,
	})

	const photos = new Swiper(photosEl, {
		modules: [Navigation, Thumbs],
		loop: true,
		speed: reduced ? 0 : 300,
		navigation: {
			prevEl: dialog.querySelector<HTMLElement>('.js-album-prev'),
			nextEl: dialog.querySelector<HTMLElement>('.js-album-next'),
		},
		thumbs: {
			swiper: thumbs,
			multipleActiveThumbs: false,
		},
		on: {
			slideChange(swiper) {
				const index = swiper.realIndex
				if (count) count.textContent = ` · ${index + 1} / ${total}`

				const image = swiper.slides[swiper.activeIndex]?.querySelector('img')
				if (download && image) {
					const srcset = image.getAttribute('srcset') || ''
					const retina = srcset.trim().split(/\s+/)[0]
					download.href = retina || image.currentSrc || image.src
				}

				thumbs.slides.forEach((slide, slideIndex) => {
					slide.querySelector('button')?.setAttribute('aria-pressed', slideIndex === index ? 'true' : 'false')
				})
			},
		},
	})

	const reveal = (index: number) => {
		photos.update()
		thumbs.update()

		if (photos.realIndex === index) {
			photos.emit('slideChange')
			return
		}

		photos.slideToLoop(index)
	}

	shots.forEach(shot => {
		shot.addEventListener('click', () => {
			const index = Number(shot.dataset.index || 0)

			if (!dialog.open) {
				dialog.showModal()
				requestAnimationFrame(() => reveal(index))
				return
			}

			reveal(index)
		})
	})

	const fullscreenTarget = () =>
		document.fullscreenElement
		?? (document as Document & { webkitFullscreenElement?: Element | null }).webkitFullscreenElement

	const enterFullscreen = () => {
		const root = document.documentElement as HTMLElement & { webkitRequestFullscreen?: () => void }
		const request = root.requestFullscreen?.bind(root) ?? root.webkitRequestFullscreen?.bind(root)

		return Promise.resolve(request?.()).catch(() => undefined)
	}

	const leaveFullscreen = () => {
		const doc = document as Document & { webkitExitFullscreen?: () => void }
		const exit = document.exitFullscreen?.bind(document) ?? doc.webkitExitFullscreen?.bind(document)

		return Promise.resolve(exit?.()).catch(() => undefined)
	}

	const syncFullscreen = () => {
		const active = Boolean(fullscreenTarget())
		expand?.setAttribute('aria-pressed', active ? 'true' : 'false')
		expand?.setAttribute('aria-label', active ? 'Свернуть' : 'На весь экран')
		photos.update()
		thumbs.update()
	}

	dialog.querySelector('.js-album-close')?.addEventListener('click', () => {
		if (fullscreenTarget()) leaveFullscreen()
		dialog.close()
	})

	expand?.addEventListener('click', () => {
		if (fullscreenTarget()) {
			leaveFullscreen()
			return
		}

		enterFullscreen()
	})

	dialog.addEventListener('cancel', event => {
		if (!fullscreenTarget()) return

		event.preventDefault()
		leaveFullscreen()
	})

	dialog.addEventListener('close', () => {
		if (fullscreenTarget()) leaveFullscreen()
	})

	document.addEventListener('fullscreenchange', syncFullscreen)
	document.addEventListener('webkitfullscreenchange', syncFullscreen)

	dialog.addEventListener('keydown', event => {
		if (event.key === 'ArrowLeft') {
			event.preventDefault()
			photos.slidePrev()
		}

		if (event.key === 'ArrowRight') {
			event.preventDefault()
			photos.slideNext()
		}
	})
}

export {}
