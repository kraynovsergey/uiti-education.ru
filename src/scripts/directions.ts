const dialog = document.getElementById('apply-request')

if (dialog instanceof HTMLDialogElement) {
	const form = dialog.querySelector<HTMLFormElement>('#apply-request-form')
	const program = dialog.querySelector<HTMLElement>('.js-apply-program')
	const select = program?.querySelector<HTMLSelectElement>('select[name="program"]')
	const toggle = program?.querySelector<HTMLButtonElement>('.apply-dialog__toggle')
	const value = program?.querySelector<HTMLElement>('.js-apply-program-value')
	const options = [...(program?.querySelectorAll<HTMLButtonElement>('.apply-dialog__option') || [])]
	const email = dialog.querySelector<HTMLInputElement>('input[name="email"]')
	const emailQuery = window.matchMedia('(max-width: 820.98px)')

	const paintEmail = () => {
		if (!email) return
		email.placeholder = emailQuery.matches ? 'Необязательно' : 'Необязательно — пришлём подборку программ'
	}

	const setOpen = (open: boolean) => {
		program?.classList.toggle('is-open', open)
		toggle?.setAttribute('aria-expanded', String(open))
	}

	const syncProgram = () => {
		const current = select?.value || ''
		const option = options.find(item => item.dataset.value === current)
		const label = option?.querySelector('.apply-dialog__option-label')?.textContent?.trim()

		if (value) value.textContent = label || 'Выберите направление'
		toggle?.classList.toggle('is-chosen', Boolean(current))
		if (current) toggle?.classList.remove('is-invalid')

		for (const item of options) {
			const selected = item.dataset.value === current
			item.classList.toggle('is-current', selected)
			item.setAttribute('aria-selected', String(selected))
		}
	}

	paintEmail()
	emailQuery.addEventListener('change', paintEmail)
	syncProgram()

	toggle?.addEventListener('click', () => {
		setOpen(toggle.getAttribute('aria-expanded') !== 'true')
	})

	for (const option of options) {
		option.addEventListener('click', () => {
			if (select) select.value = option.dataset.value || ''
			syncProgram()
			setOpen(false)
		})
	}

	document.addEventListener('click', event => {
		if (!(event.target instanceof Node) || program?.contains(event.target)) return
		setOpen(false)
	})

	dialog.addEventListener('cancel', event => {
		if (!program?.classList.contains('is-open')) return
		event.preventDefault()
		setOpen(false)
	})

	form?.addEventListener('invalid', event => {
		if (event.target === select) toggle?.classList.add('is-invalid')
	}, true)

	form?.addEventListener('reset', () => {
		window.requestAnimationFrame(syncProgram)
	})

	document.querySelectorAll<HTMLButtonElement>('.js-apply-open').forEach(button => {
		button.addEventListener('click', () => {
			const chosen = button.dataset.program

			if (select && chosen && [...select.options].some(option => option.value === chosen)) {
				select.value = chosen
			}

			syncProgram()
			setOpen(false)
			dialog.showModal()
		})
	})
}
