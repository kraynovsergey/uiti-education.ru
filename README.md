# УИТИ — статическая вёрстка сайта

Фронтенд-сборка сайта [Университета информационных технологий и инноваций](https://uiti-education.ru): HTML из Pug, стили SCSS, интерактив на TypeScript. Репозиторий для передачи вёрстки бэкенду/CMS (натяжка на WordPress или другой движок).

**Демо собранной вёрстки:** [https://uiti-education.yar.krayser.ru](https://uiti-education.yar.krayser.ru)

## Быстрый старт без сборки

В репозитории уже лежит готовая папка **`build/`** — можно сразу открыть `build/index.html` через любой статический хостинг или `npx serve build` / `npm run preview`.

Карта страниц: `build/pages.html`.

## Стек

- **Vite 6** — сборка и dev-сервер
- **Pug** — шаблоны страниц и блоков
- **SCSS** — стили (BEM)
- **TypeScript** — поведение (без React/Vue)
- **Swiper** — галерея в альбоме

## Требования (если нужны исходники)

- **Node.js 20+**
- npm

## Команды

| Команда | Назначение |
| --- | --- |
| `npm install` | Установка зависимостей |
| `npm run dev` | Dev-сервер [http://localhost:3000](http://localhost:3000) |
| `npm run build` | Пересобрать `build/` из `src/` |
| `npm run preview` | Просмотр `build/` |
| `npm run lint:style` | Stylelint для SCSS |
| `npm run lint:pug` | pug-lint |
| `npm run type-check` | `tsc --noEmit` |

При `npm run dev` в **корне** проекта появляются служебные `*.html` (в git не коммитятся). Для просмотра без Node используйте файлы в **`build/`**.

## Структура репозитория

| Путь | Содержимое |
| --- | --- |
| **`build/`** | **Готовая production-сборка** (HTML, CSS, JS, шрифты, картинки) |
| `src/markup/pages/` | Точки входа страниц (`*.pug`) |
| `src/markup/parts/blocks/` | Секции страниц |
| `src/markup/parts/layout/` | Шапка, подвал, `<head>` |
| `src/markup/mixins/` | Миксины (кнопки, поля, картинки) |
| `src/markup/_config.pug` | `siteUrl`, OG, окружение `dev` / `prod` |
| `src/styles/` | SCSS; `_critical.scss` — инлайн в `<head>` |
| `src/scripts/` | TypeScript, вход `main.ts` |
| `src/assets/` | Исходники шрифтов, иконок, картинок |
| `public/` | Статика; часть генерируется при сборке (см. `.gitignore`) |
| `vite/` | Плагины Vite |

## Сборка из исходников

1. `npm run build`
2. Результат снова в `build/`: `index.html`, `css/`, `js/`, `img/`, `fonts/` и остальные страницы `build/*.html`.
3. В production у ассетов `base: './'`, в HTML — `<base href="/">` (см. `vite/plugins/pug-pages.mjs`).
4. **Canonical и Open Graph:** в `src/markup/_config.pug` для prod задан `siteUrl`. На боевом домене замените `https://uiti-education.yar.krayser.ru` на продакшен-URL.

## Карта страниц (кратко)

Полный список — `build/pages.html` или `src/markup/pages/pages.pug`.

- Главная, UI Kit (`build/ui-kit.html`)
- Об университете, Родителям, Студенту, Контакты
- Направления: `napravleniya.html`, программы `27-03-03.html`, `43-03-02.html`
- Абитуриенту: `abiturientu.html`, `priem.html`, `kak-podat-dokumenty.html`, `obrazovatelnyj-kredit.html`
- Новости: `novosti.html`, `novost.html`
- Галерея: `galereya.html`, `albom.html`
- Сведения об организации: 19 страниц (`src/markup/mixins/_sveden.pug`)
- Сервис: `politika.html`, `poisk.html`, `poisk-rezultaty.html`, `404.html`

Контент новостей, галереи, поиска и части списков — **статический демо**; на CMS заменить динамикой, сохранив классы и DOM.

## Интеграция с бэкендом / WordPress

### Разметка и стили

- Ориентир — HTML из `build/` или Pug в `src/markup/`.
- Стили: `build/css/main-*.css`, скрипт `build/js/main-*.js` (хеш в имени может меняться после пересборки).
- **Critical CSS** — одинаковый инлайн в `<head>` на всех страницах (из `src/styles/_critical.scss`). Удобно вынести в общий `header.php`.

### Формы

- Формы с **`data-demo`**: демо-отправка в `src/scripts/demo-form.ts` → открывается `<dialog id="…">` из **`data-demo-dialog`**.
- Имя в успехе: **`[data-demo-name]`**.
- **На бою снимите `data-demo`** — форма пойдёт на ваш `action`. Подсказки: `_apply-request.pug`, `_question.pug`, `_apply-card.pug`.

### JavaScript

Подключается из `build/js/main-*.js` (см. `src/scripts/main.ts`): шапка, меню, FAQ, сведения, карта, альбом (Swiper), cookies, демо-формы и т.д.

Хуки: **`js-*`**, состояния: **`is-*`**.

### Cookies

`src/markup/parts/layout/_cookies.pug` — на CMS заменить `localStorage` на свою логику, **разметку не ломать**.

### SEO

В `_head.pug`: canonical, Open Graph, favicon. OG-картинка: `build/img/og.png`.

## Соглашения вёрстки

- **BEM**, цвета: `rgb(var(--color-*))` / `rgba(var(--color-*), alpha)`
- Шрифты: **Exo 2**, **Nunito**
- Контейнер: **1100px** (`--container-width`)
- Брейкпоинты и `fluid()` — `src/styles/base/helpers/_variables.scss`

## Лицензия

MIT (см. `package.json`).