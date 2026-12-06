import js from '@eslint/js'
import globals from 'globals'
import tseslint from 'typescript-eslint'
import { defineConfig } from 'eslint/config'

export default defineConfig([
  { ignores: ['.agents/skills/hallmark/**', 'dist/**', 'node_modules/**', 'runtime/**', 'playwright-report/**', 'test-results/**'] },
  { files: ['**/*.{js,mjs}'], extends: [js.configs.recommended], languageOptions: { globals: globals.node }, rules: {
    'no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }]
  }},
  { files: ['**/*.{ts,tsx}'], extends: [...tseslint.configs.recommended], languageOptions: { globals: { ...globals.browser, ...globals.node } } }
])
