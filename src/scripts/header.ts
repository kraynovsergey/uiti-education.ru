const header = document.querySelector<HTMLElement>('.js-header')
const menu = document.querySelector<HTMLElement>('.js-mobile-nav')

if (header && menu) {
	const burger = header.querySelector<HTMLButtonElement>('.js-header-burger')
	const dropItems = [...header.querySelectorAll<HTMLElement>('.js-header-drop')]
	const toggles = [...menu.querySelectorAll<HTMLButtonElement>('.js-mobile-nav-toggle')]
	const main = document.querySelector('main')
	const footer = document.querySelector('footer')
	const desktopQuery = window.matchMedia('(width <= 73.81125rem)')

	const setDrop = (item: HTMLElement, open: boolean) => {
		item.classList.toggle('is-open', open)
		item.querySelector('.js-header-drop-button')?.setAttribute('aria-expanded', String(open))
	}

	const closeDrops = (except?: HTMLElement) => {
		for (const item of dropItems) {
			if (item !== except) setDrop(item, false)
		}
	}

	const setSubmenu = (toggle: HTMLButtonElement, open: boolean) => {
		const submenu = document.getElementById(toggle.getAttribute('aria-controls') || '')
		toggle.setAttribute('aria-expanded', String(open))
		if (submenu) submenu.hidden = !open
	}

	const setInert = (locked: boolean) => {
		for (const node of [main, footer]) {
			if (!node) continue
			if (locked) node.setAttribute('inert', '')
			else node.removeAttribute('inert')
		}
	}

	const closeMenu = (focusBurger = false) => {
		if (menu.hidden) return

		menu.hidden = true
		burger?.setAttribute('aria-expanded', 'false')
		burger?.setAttribute('aria-label', 'Открыть меню')
		document.body.classList.remove('is-lock')
		setInert(false)
		if (focusBurger) burger?.focus()
	}

	const openMenu = () => {
		menu.hidden = false
		burger?.setAttribute('aria-expanded', 'true')
		burger?.setAttribute('aria-label', 'Закрыть меню')
		document.body.classList.add('is-lock')
		setInert(true)
		menu.querySelector<HTMLElement>('a, button')?.focus()
	}

	burger?.addEventListener('click', () => {
		if (menu.hidden) openMenu()
		else closeMenu()
	})

	menu.addEventListener('click', event => {
		const target = event.target
		if (!(target instanceof Element)) return
		if (target.closest('a')) closeMenu()
	})

	for (const item of dropItems) {
		const button = item.querySelector<HTMLButtonElement>('.js-header-drop-button')

		button?.addEventListener('click', () => {
			const open = button.getAttribute('aria-expanded') !== 'true'
			closeDrops(item)
			setDrop(item, open)
		})

		item.addEventListener('mouseenter', () => {
			closeDrops(item)
			setDrop(item, true)
		})
		item.addEventListener('mouseleave', () => setDrop(item, false))
		item.addEventListener('focusout', event => {
			const next = event.relatedTarget
			if (!(next instanceof Node) || !item.contains(next)) setDrop(item, false)
		})
	}

	for (const toggle of toggles) {
		toggle.addEventListener('click', () => {
			setSubmenu(toggle, toggle.getAttribute('aria-expanded') !== 'true')
		})
	}

	document.addEventListener('keydown', event => {
		if (event.key !== 'Escape') return

		if (!menu.hidden) {
			closeMenu(true)
			return
		}

		const openDrop = dropItems.find(item => item.classList.contains('is-open'))
		if (openDrop) {
			setDrop(openDrop, false)
			openDrop.querySelector<HTMLButtonElement>('.js-header-drop-button')?.focus()
		}
	})

	document.addEventListener('click', event => {
		const target = event.target
		if (!(target instanceof Node)) return
		if (!dropItems.some(item => item.contains(target))) closeDrops()
	})

	const slot = header.parentElement
	const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
	let lastY = window.scrollY
	let fixed = false
	let hideTimer = 0
	let holdUntil = 0

	const clearHide = () => window.clearTimeout(hideTimer)

	const finishHide = () => {
		if (!header.classList.contains('is-header-off')) return
		header.classList.remove('is-fixed', 'is-header-off', 'is-header-animate')
		if (slot) slot.style.height = ''
		fixed = false
	}

	const showFixed = () => {
		if (!slot || (fixed && !header.classList.contains('is-header-off'))) return
		clearHide()
		holdUntil = performance.now() + 450

		slot.style.height = `${header.offsetHeight}px`
		header.classList.remove('is-header-animate')
		header.classList.add('is-fixed', 'is-header-off')
		fixed = true

		if (motionQuery.matches) {
			header.classList.remove('is-header-off')
			return
		}

		// Кадр за экраном должен отрисоваться до старта перехода.
		header.getBoundingClientRect()
		requestAnimationFrame(() => {
			header.classList.add('is-header-animate')
			requestAnimationFrame(() => {
				if (!fixed) return
				header.classList.remove('is-header-off')
			})
		})
	}

	const hideFixed = (animate: boolean) => {
		if (!header.classList.contains('is-fixed')) return
		closeDrops()

		if (!animate || motionQuery.matches) {
			clearHide()
			header.classList.remove('is-fixed', 'is-header-off', 'is-header-animate')
			if (slot) slot.style.height = ''
			fixed = false
			holdUntil = 0
			return
		}

		if (header.classList.contains('is-header-off')) return
		holdUntil = performance.now() + 450
		if (!header.classList.contains('is-header-animate')) {
			header.classList.add('is-header-animate')
			header.getBoundingClientRect()
		}
		header.classList.add('is-header-off')
		fixed = false
		clearHide()
		hideTimer = window.setTimeout(finishHide, 400)
		header.addEventListener(
			'transitionend',
			event => {
				if (event.propertyName !== 'transform') return
				finishHide()
			},
			{ once: true },
		)
	}

	const onScroll = () => {
		const y = window.scrollY
		const delta = y - lastY
		lastY = y

		if (!menu.hidden) {
			showFixed()
			return
		}

		if (y <= 0) {
			hideFixed(false)
			return
		}

		if (performance.now() < holdUntil || Math.abs(delta) < 8) return

		if (delta < 0) showFixed()
		else hideFixed(true)
	}

	onScroll()
	document.addEventListener('scroll', onScroll, { passive: true })
	window.addEventListener('resize', () => {
		if (fixed && slot) slot.style.height = `${header.offsetHeight}px`
	})

	const onDesktopChange = () => {
		if (!desktopQuery.matches) closeMenu()
	}

	desktopQuery.addEventListener('change', onDesktopChange)
}
