const root = document.querySelector<HTMLElement>('.js-admit-docs')

if (root) {
	const key = 'uiti-admit-docs'
	const inputs = [...root.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')]
	const count = document.querySelector<HTMLElement>('.js-admit-count')
	const fill = document.querySelector<HTMLElement>('.js-admit-fill')
	const bar = fill?.parentElement

	const read = () => {
		try {
			const saved = JSON.parse(localStorage.getItem(key) || '[]')
			return new Set(Array.isArray(saved) ? saved.filter(item => typeof item === 'string') : [])
		} catch {
			return new Set<string>()
		}
	}

	const saved = read()

	inputs.forEach(input => {
		input.checked = saved.has(input.value)
	})

	const paint = () => {
		const chosen = inputs.filter(input => input.checked).map(input => input.value)

		try {
			localStorage.setItem(key, JSON.stringify(chosen))
		} catch {
			// Хранилище может быть недоступно. Список всё равно отмечает текущий визит.
		}

		if (count) count.textContent = `${chosen.length} из ${inputs.length}`
		if (fill) fill.style.width = `${(chosen.length / inputs.length) * 100}%`
		bar?.setAttribute('aria-valuenow', String(chosen.length))
	}

	inputs.forEach(input => input.addEventListener('change', paint))
	paint()
}
