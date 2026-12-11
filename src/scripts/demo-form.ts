const phoneTemplate = '+7 (___) ___-__-__'
const phoneSlots = [...phoneTemplate].flatMap((char, index) => (char === '_' ? [index] : []))

const phoneDigits = (value: string) => {
	let digits = value.replace(/\D/g, '')

	if (digits.startsWith('7') || digits.startsWith('8')) digits = digits.slice(1)

	return digits.slice(0, phoneSlots.length)
}

const phoneMask = (digits: string) => {
	let index = 0

	return phoneTemplate.replaceAll('_', () => digits[index++] ?? '_')
}

const placePhoneCaret = (input: HTMLInputElement, count: number) => {
	const caret = count === 0 ? phoneSlots[0] : phoneSlots[count - 1] + 1

	input.setSelectionRange(caret, caret)
}

document.querySelectorAll<HTMLInputElement>('input[name="phone"]').forEach(input => {
	const paint = () => {
		const digits = phoneDigits(input.value)

		input.value = phoneMask(digits)
		placePhoneCaret(input, digits.length)
	}

	input.addEventListener('focus', () => {
		const digits = phoneDigits(input.value)

		input.value = phoneMask(digits)
		// Браузер после Tab выделяет всё значение. Каретку ставим следом, уже в первую цифру.
		const place = () => placePhoneCaret(input, digits.length)
		requestAnimationFrame(place)
		setTimeout(place, 0)
	})

	input.addEventListener('blur', () => {
		if (!phoneDigits(input.value)) input.value = ''
	})

	input.addEventListener('input', paint)

	input.addEventListener('keydown', event => {
		if (event.key !== 'Backspace') return

		const start = input.selectionStart ?? 0
		const end = input.selectionEnd ?? start

		if (start !== end || start > phoneSlots[0]) return

		event.preventDefault()
	})
})

document.querySelectorAll<HTMLDialogElement>('dialog.dialog').forEach(dialog => {
	dialog.addEventListener('click', event => {
		if (event.target === dialog) dialog.close()
	})
})

const forms = document.querySelectorAll<HTMLFormElement>('form[data-demo]')

forms.forEach(form => {
	form.addEventListener('submit', event => {
		if (!form.checkValidity()) return

		event.preventDefault()

		const dialogId = form.dataset.demoDialog
		const dialog = dialogId ? document.getElementById(dialogId) : null
		if (!(dialog instanceof HTMLDialogElement)) return

		const nameSlot = dialog.querySelector<HTMLElement>('[data-demo-name]')
		const nameInput = form.querySelector<HTMLInputElement>('[name="name"]')
		if (nameSlot) {
			const name = nameInput?.value.trim()
			nameSlot.textContent = name ? `, ${name}` : ''
		}

		form.reset()

		const parentDialog = form.closest('dialog')
		if (parentDialog instanceof HTMLDialogElement && parentDialog.open) parentDialog.close()

		dialog.showModal()
	})
})
