const STORAGE_KEY = 'uiti-cookies'

type CookieChoice = {
	necessary: true
	analytics: boolean
	marketing: boolean
}

const banner = document.querySelector<HTMLElement>('.js-cookies')
const dialog = document.querySelector<HTMLDialogElement>('.js-cookies-dialog')
const analytics = dialog?.querySelector<HTMLInputElement>('.js-cookies-analytics')
const marketing = dialog?.querySelector<HTMLInputElement>('.js-cookies-marketing')

const readChoice = (): CookieChoice | null => {
	try {
		const raw = localStorage.getItem(STORAGE_KEY)
		if (!raw) return null

		const parsed = JSON.parse(raw) as Partial<CookieChoice>
		if (typeof parsed.analytics !== 'boolean' || typeof parsed.marketing !== 'boolean') return null

		return { necessary: true, analytics: parsed.analytics, marketing: parsed.marketing }
	} catch {
		return null
	}
}

const writeChoice = (choice: CookieChoice) => {
	try {
		localStorage.setItem(STORAGE_KEY, JSON.stringify(choice))
	} catch {
		// Хранилище может быть недоступно — плашка просто закроется до перезагрузки.
	}
}

const applyChoice = (choice: CookieChoice) => {
	if (analytics) analytics.checked = choice.analytics
	if (marketing) marketing.checked = choice.marketing
}

const hideBanner = () => {
	banner?.setAttribute('hidden', '')
}

const showBanner = () => {
	banner?.removeAttribute('hidden')
}

const acceptAll = () => {
	const choice: CookieChoice = { necessary: true, analytics: true, marketing: true }
	writeChoice(choice)
	applyChoice(choice)
	hideBanner()
	dialog?.close()
}

const saveChoice = () => {
	const choice: CookieChoice = {
		necessary: true,
		analytics: Boolean(analytics?.checked),
		marketing: Boolean(marketing?.checked),
	}
	writeChoice(choice)
	hideBanner()
	dialog?.close()
}

const openSettings = () => {
	const saved = readChoice()
	if (saved) applyChoice(saved)
	dialog?.showModal()
}

if (banner && dialog) {
	const saved = readChoice()
	if (saved) {
		applyChoice(saved)
		hideBanner()
	} else showBanner()

	for (const button of document.querySelectorAll<HTMLButtonElement>('.js-cookies-accept')) {
		button.addEventListener('click', acceptAll)
	}

	for (const button of document.querySelectorAll<HTMLElement>('.js-cookies-open')) {
		button.addEventListener('click', event => {
			event.preventDefault()
			openSettings()
		})
	}

	dialog.querySelector('.js-cookies-close')?.addEventListener('click', () => dialog.close())
	dialog.querySelector('.js-cookies-save')?.addEventListener('click', saveChoice)

	dialog.addEventListener('click', event => {
		if (event.target === dialog) dialog.close()
	})
}

export {}
