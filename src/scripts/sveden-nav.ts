const root = document.querySelector<HTMLElement>('.js-sveden-nav')

if (root) {
	const button = root.querySelector<HTMLButtonElement>('.js-sveden-nav-button')

	const setOpen = (open: boolean) => {
		root.classList.toggle('is-open', open)
		button?.setAttribute('aria-expanded', String(open))
	}

	button?.addEventListener('click', () => {
		setOpen(button.getAttribute('aria-expanded') !== 'true')
	})

	document.addEventListener('click', event => {
		if (!(event.target instanceof Node) || root.contains(event.target)) return

		setOpen(false)
	})

	document.addEventListener('keydown', event => {
		if (event.key === 'Escape') setOpen(false)
	})
}
