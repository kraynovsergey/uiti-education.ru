const dialog = document.getElementById('question-request')

if (dialog instanceof HTMLDialogElement) {
	const form = dialog.querySelector<HTMLFormElement>('#question-request-form')
	const topic = dialog.querySelector<HTMLElement>('.js-question-topic')
	const select = topic?.querySelector<HTMLSelectElement>('select[name="topic"]')
	const toggle = topic?.querySelector<HTMLButtonElement>('.apply-dialog__toggle')
	const value = topic?.querySelector<HTMLElement>('.js-question-topic-value')
	const options = [...(topic?.querySelectorAll<HTMLButtonElement>('.apply-dialog__option') || [])]
	const question = dialog.querySelector<HTMLTextAreaElement>('textarea[name="question"]')
	const counter = dialog.querySelector<HTMLElement>('.js-question-count')

	const setOpen = (open: boolean) => {
		topic?.classList.toggle('is-open', open)
		toggle?.setAttribute('aria-expanded', String(open))
	}

	const syncTopic = () => {
		const current = select?.value || ''
		const option = options.find(item => item.dataset.value === current)
		const label = option?.querySelector('.apply-dialog__option-label')?.textContent?.trim()

		if (value) value.textContent = label || 'Выберите тему'
		toggle?.classList.toggle('is-chosen', Boolean(current))
		if (current) toggle?.classList.remove('is-invalid')

		for (const item of options) {
			const selected = item.dataset.value === current
			item.classList.toggle('is-current', selected)
			item.setAttribute('aria-selected', String(selected))
		}
	}

	const syncCount = () => {
		if (counter) counter.textContent = String(question?.value.length ?? 0)
	}

	syncTopic()
	syncCount()

	toggle?.addEventListener('click', () => {
		setOpen(toggle.getAttribute('aria-expanded') !== 'true')
	})

	for (const option of options) {
		option.addEventListener('click', () => {
			if (select) select.value = option.dataset.value || ''
			syncTopic()
			setOpen(false)
		})
	}

	question?.addEventListener('input', syncCount)

	document.addEventListener('click', event => {
		if (!(event.target instanceof Node) || topic?.contains(event.target)) return
		setOpen(false)
	})

	dialog.addEventListener('cancel', event => {
		if (!topic?.classList.contains('is-open')) return
		event.preventDefault()
		setOpen(false)
	})

	form?.addEventListener('invalid', event => {
		if (event.target === select) toggle?.classList.add('is-invalid')
	}, true)

	form?.addEventListener('reset', () => {
		window.requestAnimationFrame(() => {
			syncTopic()
			syncCount()
		})
	})

	document.querySelectorAll<HTMLButtonElement>('.js-question-open').forEach(button => {
		button.addEventListener('click', () => {
			setOpen(false)
			dialog.showModal()
		})
	})
}
