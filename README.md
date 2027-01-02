# OS63

A web operating system: a desktop with windows, apps, widgets and themes, in the manner of macOS or Windows. It runs at
[os.atom63.io](https://os.atom63.io) and as an Electron app.

It is the flagship of the [Atom63 design system](https://system.atom63.io), where one React app can take any look, with Mac or
Windows habits. Its windows, controls and themes are the published `@atom63/ui-react` components: designers come to see how close the web gets to a real desktop, and how
that is built. [docs/INTENT.md](docs/INTENT.md) says what it is for and what comes first. Personal content (a portfolio, a timeline, a resume) belongs to
[atom63.io](https://www.atom63.io), not here.

## Start

```bash
pnpm install
pnpm dev          # the desktop, http://localhost:6300
pnpm storybook    # widgets, windows and icons, http://localhost:7006
pnpm check        # everything CI runs
```

Agent Chat needs `OPENAI_API_KEY` in `apps/web/.env.local`; see `apps/web/.env.example`.

## Layout

| Path | Contents |
| --- | --- |
| `apps/web` | The desktop as shipped: the app catalog, the apps, their stores, routes and the API functions |
| `apps/storybook` | Stories for widgets, window chrome and icons |
| `packages/os63` | The shell: windowing, desktop, dock and taskbar, widget host, themes |
| `packages/widgets` | Widget views (weather, local time, sticky note) and the widget catalog |
| `packages/agent` | The chat surface over the published `@atom63/agent` runtime |
| `packages/icons`, `packages/brand`, `packages/dev` | Icons, the logo, developer tools |
| `config` | ESLint, TypeScript, Vite and Vitest presets |

The components, tokens and themes come from the
[Atom63 design system](https://github.com/atom63/atom63-design-system) on npm. A version of OS63 on another stack would sit
beside `apps/web`, for example in `apps/native` with its crates in `crates/`.

## License

The code is under the [MIT license](LICENSE). The ATOM63 and OS63 names and logos, and the third-party files listed in
[THIRD_PARTY.md](THIRD_PARTY.md), are not.
