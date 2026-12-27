/**
 * Prettier, the single formatter for this workspace. Lint lives in `config/eslint-config` and does
 * not overlap: its presets end with `eslint-config-prettier`, which turns off every layout rule.
 */

/** @type {import("prettier").Config} */
export default {
  singleQuote: true,
  semi: false,
  trailingComma: 'es5',
  printWidth: 100,
  tabWidth: 2,
  useTabs: false,
  arrowParens: 'avoid',
  bracketSpacing: true,

  // NO prettier-plugin-organize-imports. It alphabetizes SIDE-EFFECT imports,
  // which in a CSS-heavy design system silently changes the cascade: it inverted
  // `@atom63/ui-react/styles.css` and `@atom63/mdx/styles/consumer.css` in 41
  // story files, and mdx-blocks.css declares `@layer` — layer position is fixed
  // by whichever stylesheet declares it FIRST. Nothing in the build, typecheck
  // or test gate can catch that. The previous toolchain left these imports in
  // authored order, which is why the regression was introduced here and not
  // before. Import sorting is cosmetic; a wrong cascade is not.
  plugins: ['prettier-plugin-tailwindcss'],
}
