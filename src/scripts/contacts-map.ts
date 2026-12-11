const contactsMapRoot = document.querySelector<HTMLElement>('.js-contacts-map')

interface ContactsMap {
	behaviors: { disable(name: string): void }
	geoObjects: { add(object: unknown): void }
	getZoom(): number
	setCenter(center: number[], zoom?: number, options?: { duration?: number; useMapMargin?: boolean }): void
	margin: { setDefaultMargin(margin: number | number[]): void }
}

interface YMapsApi {
	ready(callback: () => void): void
	Map: new (
		element: HTMLElement,
		state: { center: number[]; zoom: number; controls: string[] },
		options: { suppressMapOpenBlock: boolean }
	) => ContactsMap
	Placemark: new (
		geometry: number[],
		properties: Record<string, never>,
		options: { iconLayout: unknown; hasBalloon: boolean; cursor: string }
	) => unknown
	templateLayoutFactory: {
		createClass(template: string): unknown
	}
}

const pageWindow = window as Window & { ymaps?: YMapsApi }

const escapeHtml = (value: string) =>
	value.replace(/[&<>"']/g, (char) => {
		const map: Record<string, string> = {
			'&': '&amp;',
			'<': '&lt;',
			'>': '&gt;',
			'"': '&quot;',
			"'": '&#39;'
		}

		return map[char] ?? char
	})

const loadYmaps = () =>
	new Promise<YMapsApi>((resolve, reject) => {
		if (pageWindow.ymaps) {
			resolve(pageWindow.ymaps)
			return
		}

		const script = document.createElement('script')
		script.src = 'https://api-maps.yandex.ru/2.1/?lang=ru_RU'
		script.async = true
		script.onload = () => {
			if (pageWindow.ymaps) resolve(pageWindow.ymaps)
			else reject(new Error('Yandex Maps API недоступен'))
		}
		script.onerror = () => reject(new Error('Не удалось загрузить Яндекс.Карты'))
		document.head.append(script)
	})

const initContactsMap = async (mapRoot: HTMLElement) => {
	const canvas = mapRoot.querySelector<HTMLElement>('.js-contacts-map-canvas')
	const zoomIn = mapRoot.querySelector<HTMLButtonElement>('.js-contacts-zoom-in')
	const zoomOut = mapRoot.querySelector<HTMLButtonElement>('.js-contacts-zoom-out')
	const latitude = Number(mapRoot.dataset.lat)
	const longitude = Number(mapRoot.dataset.lon)
	const zoom = Number(mapRoot.dataset.zoom)
	const label = mapRoot.querySelector('.js-contacts-map-label')?.textContent?.trim() ?? ''

	if (!canvas || Number.isNaN(latitude) || Number.isNaN(longitude) || Number.isNaN(zoom)) return

	const showFallback = () => {
		mapRoot.classList.add('is-fallback')
		zoomIn?.setAttribute('hidden', '')
		zoomOut?.setAttribute('hidden', '')
	}

	try {
		const ymaps = await loadYmaps()

		ymaps.ready(() => {
			try {
				const map = new ymaps.Map(
					canvas,
					{
						center: [latitude, longitude],
						zoom,
						controls: []
					},
					{ suppressMapOpenBlock: true }
				)

				map.behaviors.disable('scrollZoom')

				const pin = ymaps.templateLayoutFactory.createClass(`
					<div class="contacts-map__anchor">
						<div class="contacts-map__mark">
							<span class="contacts-map__label">${escapeHtml(label)}</span>
							<span class="contacts-map__spot">
								<span class="contacts-map__halo"></span>
								<span class="contacts-map__dot">
									<svg class="icon" aria-hidden="true" focusable="false"><use href="#icon-map-pin"></use></svg>
								</span>
							</span>
						</div>
					</div>
				`)

				map.geoObjects.add(
					new ymaps.Placemark(
						[latitude, longitude],
						{},
						{
							iconLayout: pin,
							hasBalloon: false,
							cursor: 'pointer'
						}
					)
				)

				const alignPoint = () => {
					const card = mapRoot.parentElement?.querySelector<HTMLElement>('.contacts-card')
					let inset = 0

					if (card && getComputedStyle(card).position === 'absolute') {
						const mapBox = mapRoot.getBoundingClientRect()
						const cardBox = card.getBoundingClientRect()
						inset = Math.min(Math.max(0, cardBox.right - mapBox.left), mapBox.width)
					}

					map.margin.setDefaultMargin([0, 0, 0, inset])
					map.setCenter([latitude, longitude], map.getZoom(), { useMapMargin: true })
				}

				alignPoint()
				window.addEventListener('resize', alignPoint)

				const changeZoom = (delta: number) => {
					map.setCenter([latitude, longitude], map.getZoom() + delta, {
						duration: 200,
						useMapMargin: true
					})
				}

				zoomIn?.addEventListener('click', () => changeZoom(1))
				zoomOut?.addEventListener('click', () => changeZoom(-1))
			} catch {
				showFallback()
			}
		})
	} catch {
		showFallback()
	}
}

if (contactsMapRoot) initContactsMap(contactsMapRoot)

export {}
