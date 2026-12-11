const content = document.querySelector<HTMLElement>('.js-policy-content')
const toc = document.querySelector<HTMLElement>('.js-policy-toc')
const menu = toc?.querySelector<HTMLElement>('.js-policy-toc-menu')
const toggle = toc?.querySelector<HTMLButtonElement>('.js-policy-toc-button')

const slug = (value: string, index: number) => {
	const text = value
		.trim()
		.toLowerCase()
		.replace(/[^\p{L}\p{N}]+/gu, '-')
		.replace(/^-|-$/g, '')

	return text || `section-${index + 1}`
}

if (content && toc && menu) {
	const headings = [...content.querySelectorAll<HTMLHeadingElement>('h2')]
	const links: HTMLAnchorElement[] = []

	headings.forEach((heading, index) => {
		if (!heading.id) heading.id = slug(heading.textContent || '', index)

		const link = document.createElement('a')
		link.className = 'policy-toc__link'
		link.setAttribute('href', `${location.pathname}#${heading.id}`)
		link.textContent = heading.textContent
		menu.append(link)
		links.push(link)
	})

	const setCurrent = (id: string) => {
		for (const link of links) {
			const active = link.getAttribute('href')?.endsWith(`#${id}`)
			link.classList.toggle('is-current', active)
			if (active) link.setAttribute('aria-current', 'location')
			else link.removeAttribute('aria-current')
		}
	}

	const setOpen = (open: boolean) => {
		toc.classList.toggle('is-open', open)
		toggle?.setAttribute('aria-expanded', String(open))
	}

	toggle?.addEventListener('click', () => {
		setOpen(toggle.getAttribute('aria-expanded') !== 'true')
	})

	menu.addEventListener('click', event => {
		const target = event.target
		if (!(target instanceof HTMLAnchorElement)) return

		setCurrent(target.getAttribute('href')?.split('#').pop() || '')
		setOpen(false)
	})

	document.addEventListener('click', event => {
		if (!(event.target instanceof Node) || toc.contains(event.target)) return

		setOpen(false)
	})

	if (headings[0]) setCurrent(headings[0].id)

	if (headings.length && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
		const visible = new Set<string>()
		const observer = new IntersectionObserver(entries => {
			for (const entry of entries) {
				if (entry.isIntersecting) visible.add(entry.target.id)
				else visible.delete(entry.target.id)
			}

			const current = headings.find(heading => visible.has(heading.id))
			if (current) setCurrent(current.id)
		}, { rootMargin: '-20% 0px -55% 0px', threshold: 0 })

		for (const heading of headings) observer.observe(heading)
	}
}

export {}
