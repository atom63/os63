# Agent guide: OS63

OS63 is a web desktop and the flagship of the Atom63 design system. Read [docs/INTENT.md](docs/INTENT.md) before any
product or visual work: it says what is decided and what is not. Read [README.md](README.md) for the layout, and
[docs/architecture](docs/architecture) for the shell, the app registry and the themes.

merge-deploys: yes. Vercel deploys `apps/web` to os.atom63.io on merge to `main`.

## Rules

- **No portfolio content.** Resume, timeline, projects, social and collection widgets belong to atom63.io.
  `pnpm check:regressions` fails when they come back.
- **The shell knows no app.** `packages/os63` owns windows, the desktop and the widget host; `apps/web` owns the app
  catalog, content and product decisions. Packages never import from `@os63/app`.
- **An app** has metadata in `apps/web/src/config/apps.metadata.ts`, a lazy component in `config/app-components.tsx` and its
  code in `src/os/apps/<name>`. It takes keys through `useWindowKeydown`, never a page-wide listener.
- **A widget** has a headless view in `packages/widgets/src/<name>` (no fetching, no window chrome; it answers all three
  sizes), an entry in `widgetCatalog`, a wrapper in `apps/web/src/os/widgets` and a story.
- **Ask the design system before writing UI:** `pnpm exec atom63 build <idea>`, `component <slug>`, `token <name>`. Compose its components
  and public `--a63-*` tokens; never declare its tokens here. A missing token or a broken component is fixed in
  atom63-design-system, released, then bumped here.
- **Z-index** uses the `--z-layer-*` tokens, **radii** the radius scale, **focus rings** `:focus-visible` outlines. Motion honours
  `prefers-reduced-motion`, and what leaves and what arrives both animate.
- **Saved data survives an update.** People keep their desktop in localStorage: a changed key or shape needs a migration and a
  test.

## Code

- Strict TypeScript: no `any`, non-null assertions, enums or namespaces; `import type` for types. Buttons need `type`.
- ESLint lints, Prettier formats (root config; Markdown and MDX are not formatted). `--max-warnings` in each `lint` script,
  `atom63-baseline.json` and the large-files baseline only go down (`pnpm check:ratchets`).
- Every library a package imports at runtime is in its own `package.json` (`autoInstallPeers` is off).
- Install with `--frozen-lockfile` behind a registry mirror; `pnpm check:lockfile-registry` fails on a lockfile written there.
- A bug fix ships with the test, or the `check:regressions` entry, that would have caught it.
- No new file over 1 MB in Git.

## Checks and deploys

- `pnpm check` runs what CI runs, except for the checks that open the built app: `pnpm test:window-perf`,
  `pnpm test:window-perf:mobile` and `pnpm test:corners`.
- `pnpm test:corners` measures the corners the built shell draws, in every theme (`OS63_URL`, default port 6300), and runs
  the design system's optical pass (`atom63 optical`) on each surface it opens. Fix what it lists; `WAITING` is for the design system's own. A pill
  that must turn square with the theme takes `ROUND` from `packages/os63/src/core/round.ts`, not `rounded-full`.
- A pull request from a branch of this repository gets Storybook screenshots. Vercel builds production only.
- Look at a visible change before showing it, on a phone width too.
- English for code, docs, commits and pull requests. Conventional Commit titles.
