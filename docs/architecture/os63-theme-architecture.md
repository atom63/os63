# OS63 Theme Architecture

OS63 separates shell behavior from visual skin. The `system` controls operating
behavior such as dock versus taskbar, control side, drawer style, titlebar
density, and launcher behavior. The `uiTheme` controls the token skin and visual
texture. Light/dark mode, icon style, wallpaper, color, type, radius, and surface
tint remain personalization settings owned by the host app.

## Runtime Flow

1. `apps/web/src/stores/personalization-store.ts` persists personalization.
2. `apps/web/src/components/os63-desktop-shell.tsx` passes system and theme
   state into `Os63Provider`.
3. `packages/os63/src/provider.tsx` derives `themeBehavior` from the active
   system and UI theme.
4. `apps/web/src/os/root-attributes.ts` mirrors the effective shell state to
   document attributes.
5. `apps/web/src/styles/index.css` exposes Tailwind v4 variants for small CSS
   differences.

System and theme are two independent axes. The system says how the desktop works (Dock or taskbar, window
buttons, menus, shortcuts); the theme says what it is drawn in, and every theme goes with either system.
`macos` and `windows` are the systems' own looks: Settings offers them as one choice, Match system, and the
store changes the one for the other with the system. Any other theme stays when the system changes.

## Document Attributes

### Design system (canonical)

- `data-a63-theme`: `macos`, `windows`, `modern`, `aqua`, `retro`, or `terminal` — material skin.
- `data-a63-os`: `macos` or `windows` — chrome structure (+ allowed chrome paint).
- Full axis list: the design system's [attribute-runtime.md](https://github.com/atom63/atom63-design-system/blob/main/docs/design-system/attribute-runtime.md).

### OS63 app bridge (still live)

- `data-os63-system`: `macos` or `windows` (parallel to `data-a63-os`).
- `data-os63-ui-theme`: `macos`, `windows`, `modern`, `aqua`, `retro`, or `terminal` (app-local Tailwind variants + toast skins).
- `data-os63-color-scheme`: `light` or `dark`.
- `data-os63-wallpaper`: `image` or `none`.

Do **not** stamp legacy `data-ui-theme` — archived skins only.

## Branching Rules

Use `themeBehavior` in React when layout or interaction differs. Use
`data-os63-*` CSS variants when only styling differs. Do not duplicate app-local
theme checks in package primitives when `themeBehavior` already exposes the
policy.

## Non-Goals

This contract does not import ryOS themes, XP/Win98 CSS, or ryOS app stores.
OS63 keeps Atom63 tokens and the package-first shell architecture.
