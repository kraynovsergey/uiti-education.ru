import globals from 'globals'
import jsPlugin from '@eslint/js'
import tsPlugin from 'typescript-eslint'
import eslintConfigPrettier from 'eslint-config-prettier'
import tsParser from '@typescript-eslint/parser'

/** @type {import('eslint').Linter.Config[]} */
export default [
	{
		ignores: ['node_modules', 'build', 'public', '.vite-temp', 'vite'],
	},
	jsPlugin.configs.recommended,
	...tsPlugin.configs.recommended,

	// 🔹 Базовые правила для всех JS/TS файлов (без типизации)
	{
		files: ['**/*.{js,mjs,cjs,ts}'],
		languageOptions: {
			globals: { ...globals.node, ...globals.browser },
		},
		rules: {
			// Здесь можно добавить общие правила, не требующие типов
		},
	},

	// 🔹 Расширенные правила TypeScript ТОЛЬКО для .ts файлов
	{
		files: ['**/*.ts'],
		languageOptions: {
			parser: tsParser,
			parserOptions: {
				ecmaVersion: 'latest',
				sourceType: 'module',
				project: './tsconfig.json', // ← применяется только к .ts
			},
		},
	},

	// 🔹 Исключения для .mjs конфигов (они не в tsconfig)
	{
		files: ['**/*.mjs'],
		languageOptions: {
			parserOptions: {
				project: null, // ← отключаем проверку типов для .mjs
			},
		},
		rules: {
			'@typescript-eslint/no-unused-vars': 'off', // опционально
		},
	},

	eslintConfigPrettier,
]
