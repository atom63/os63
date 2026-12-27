import { react } from '@atom63/eslint-config/react'

/*
 * @atom63/icons — iconography library.
 *
 * React components rendering SVG, so the react preset (type-aware + React Compiler +
 * jsx-a11y) applies via the shared config.
 */
export default react({ tsconfigRootDir: import.meta.dirname })
