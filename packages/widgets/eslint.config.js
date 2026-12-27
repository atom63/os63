import { react } from '@atom63/eslint-config/react'

/*
 * @os63/widgets — the widget views and the OS63 host chrome.
 *
 * React package with a tsconfig, so the shared preset runs type-aware.
 */
export default react({ tsconfigRootDir: import.meta.dirname })
