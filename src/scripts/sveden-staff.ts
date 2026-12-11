const root = document.querySelector<HTMLElement>('.js-sveden-staff')

if (root) {
	const form = root.querySelector<HTMLFormElement>('.js-sveden-filters')
	const search = root.querySelector<HTMLInputElement>('.js-sveden-search')
	const subject = root.querySelector<HTMLElement>('.js-sveden-subject')
	const subjectButton = subject?.querySelector<HTMLButtonElement>('.sveden-filters__toggle')
	const subjectValue = subject?.querySelector<HTMLElement>('.js-sveden-subject-value')
	const options = [...(subject?.querySelectorAll<HTMLButtonElement>('.sveden-filters__option') || [])]
	const cards = [...root.querySelectorAll<HTMLElement>('.sveden-teacher')]
	const empty = root.querySelector<HTMLElement>('.js-sveden-empty')
	let current = ''

	const apply = () => {
		const query = search?.value.trim().toLocaleLowerCase('ru') || ''
		let visible = 0

		for (const card of cards) {
			const subjects = (card.dataset.subjects || '').split('|')
			const text = (card.textContent || '').toLocaleLowerCase('ru')
			const matchesQuery = !query || text.includes(query)
			const matchesSubject = !current || subjects.includes(current)
			const show = matchesQuery && matchesSubject
			card.hidden = !show
			if (show) visible += 1
		}

		if (empty) empty.hidden = visible > 0
	}

	const setSubjectOpen = (open: boolean) => {
		subject?.classList.toggle('is-open', open)
		subjectButton?.setAttribute('aria-expanded', String(open))
	}

	subjectButton?.addEventListener('click', () => {
		setSubjectOpen(subjectButton.getAttribute('aria-expanded') !== 'true')
	})

	for (const option of options) {
		option.addEventListener('click', () => {
			current = option.dataset.value || ''
			if (subjectValue) subjectValue.textContent = option.querySelector('.sveden-filters__label')?.textContent || ''
			subjectButton?.classList.toggle('is-chosen', current !== '')

			for (const item of options) {
				const selected = item === option
				item.classList.toggle('is-current', selected)
				item.setAttribute('aria-selected', String(selected))
			}

			setSubjectOpen(false)
			apply()
		})
	}

	document.addEventListener('click', event => {
		if (!(event.target instanceof Node) || subject?.contains(event.target)) return
		setSubjectOpen(false)
	})

	document.addEventListener('keydown', event => {
		if (event.key === 'Escape') setSubjectOpen(false)
	})

	search?.addEventListener('input', apply)
	form?.addEventListener('submit', event => {
		event.preventDefault()
		apply()
	})
}
