import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'

export default tseslint.config(
  { ignores: ['dist'] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': [
        'warn',
        { allowConstantExport: true },
      ],
      // Visual-refresh RFC §5: no inline Tailwind classes in source.
      // Layout comes from colocated *.module.scss files; only app-defined
      // utility classes (sr-only, no-scrollbar, custom-scrollbar, fill-current,
      // w-full, dropdown-toggle) are allowed as literal strings.
      'no-restricted-syntax': [
        'error',
        {
          selector:
            'JSXAttribute[name.name="className"] > Literal[value=/[^a-zA-Z0-9-]/]',
          message:
            'Inline Tailwind classes are banned (visual-refresh RFC §5): move styles to the component *.module.scss file.',
        },
      ],
    },
  },
)
