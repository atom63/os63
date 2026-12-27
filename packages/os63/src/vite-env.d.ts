// Ambient typing for Vite's `import.meta.env` in this package, which does not
// pull in `vite/client`. Lets modules read `import.meta.env.DEV` directly —
// required so vitest's `vi.stubEnv` can intercept it in tests (a parenthesised
// cast like `(import.meta as X).env` defeats vitest's transform). See #160.
interface ImportMetaEnv {
  readonly DEV?: boolean
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
