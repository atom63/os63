// Side-effect CSS imports (e.g. `import './x.css'`) are valid in the bundler
// build but need an ambient declaration under `noUncheckedSideEffectImports`.
// This package typechecks `@atom63/ui-react` source (which imports component CSS
// file) but has no `vite/client` types, so declare the module here.
declare module '*.css'
