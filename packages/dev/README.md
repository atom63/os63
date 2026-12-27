# @atom63/dev

Developer utilities shared across atom63 products.

## Debug outlines

Import the debug utility in your app entry:

```css
@import "@atom63/styles/utils/debug";
```

Sync the body class when debug mode is on:

```tsx
import { useDebugBodyClass, useDevShortcuts } from '@atom63/dev'

useDebugBodyClass(debugEnabled)
useDevShortcuts({
  onToggleDebug: () => setDebugEnabled(v => !v),
  onToggleTheme: () => setTheme(isDark ? 'light' : 'dark'),
})
```

- **Ctrl/Cmd + Shift + D** — toggle debug (when `onToggleDebug` is set)
- **Ctrl/Cmd + Shift + X** — toggle Spacing (`onToggleSpacing`; `DevTools` wires it itself)
- **Ctrl/Cmd + Shift + L** — toggle theme (when `onToggleTheme` is set)

## Debug settings and tools

`DebugSettings` is a page for an app's settings panel, and `useDebugReset` turns every tool off from
the panel's own reset button. `DevTools` draws the tools. `useDevToolsOn` says whether any of them is
on and owns the Spacing shortcut; call it at the app root, so they work while the settings are closed.

| Switch | Shows |
| --- | --- |
| Debug outlines | The outlines above, in the colours of its legend: actions, text, media, every other box, and an image or field without a label |
| Page structure | Page regions (`header`, `main`, `nav`, `aside`, `footer`), centred containers with a maximum width, and `section` / `article`, each with its name |
| Layout grid | Every grid with its columns, and every flex container with more than one child |
| Element info | On hover: a card with the element's name, size, layout, type and radius |
| Spacing | On hover: margin, border, padding, content and flex or grid gaps, each side with its px value |

Below the switches, Viewport shows the window's width and the Tailwind breakpoint it falls in.

Page structure and Layout grid read the computed style, never class names. They leave out what a window on top
hides, and the dialog or window that holds the settings. Every tool is off by default, is remembered
for the browser tab (the app keeps Debug outlines), and attaches no page listeners while off.

atom63.io and OS63 have the page in production too. Load both parts on demand, so a visitor who never
opens the page downloads none of it:

```tsx
// components/dev/dev-tools.tsx
export { DevTools as default } from '@atom63/dev'
import '@atom63/dev/styles.css'

// components/dev/debug-page.tsx
import { DebugSettings } from '@atom63/dev'
import '@atom63/dev/styles.css'

export default function DebugPage() {
  return <DebugSettings outlines={debugEnabled} onOutlinesChange={setDebugEnabled} />
}

// app root
const DevTools = lazy(() => import('./components/dev/dev-tools'))

function DebugTools() {
  return useDevToolsOn() ? (
    <Suspense fallback={null}>
      <DevTools />
    </Suspense>
  ) : null
}

// the settings panel
const DebugPage = lazy(() => import('./components/dev/debug-page'))
```

The app's Tailwind entry must scan the package: `@source ".../packages/dev/src/**/*.{ts,tsx}"`.
The tools cover popovers, so the surface that holds `DebugSettings` needs `--a63-layer-max` to sit
above it.

App-specific overlays (desktop grid, slide safe-area, etc.) stay in each product.
