const desktop = window.matchMedia('(min-width: 821px)')

document.querySelectorAll<HTMLElement>('.js-accordion').forEach(list => {
	const items = [...list.querySelectorAll<HTMLDetailsElement>(':scope > details')]

	items.forEach(item => {
		item.querySelector('summary')?.addEventListener('click', () => {
			if (item.open) return

			items.forEach(other => {
				if (other !== item) other.open = false
			})
		})
	})

	if (items[0] && desktop.matches) items[0].open = true
})
