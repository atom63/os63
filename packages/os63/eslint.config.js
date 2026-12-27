import { react } from '@atom63/eslint-config/react'

/*
 * @atom63/os63 — agentic webOS framework (desktop, windowing, widgets, agent shell).
 * React-heavy runtime library with its own tsconfig, so it uses the type-aware React preset.
 */
export default react({ tsconfigRootDir: import.meta.dirname })
