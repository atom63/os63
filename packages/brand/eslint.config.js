import { react } from '@atom63/eslint-config/react'

/*
 * @atom63/brand — shared ATOM63 brand components (logos, marks). Ships React components, so it uses the React preset with type-aware
 * linting (the package has its own tsconfig.json).
 */
export default react({ tsconfigRootDir: import.meta.dirname })
