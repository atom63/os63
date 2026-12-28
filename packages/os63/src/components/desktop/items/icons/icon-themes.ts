export type AppIconThemeMode = 'color' | 'neutral' | 'primary' | 'realistic'

export interface AppIconTheme {
  gradient: [string, string]
  iconColor: string
}

/**
 * The glyph on a colored plate is the design system's white
 * `--a63-on-category-foreground`. The system promises it 3:1 (WCAG 1.4.11) on any
 * `--a63-category-*` hue mixed 80% with `--a63-media-stage`, in every theme and mode,
 * so a plate's lightest stop is that mix and its deeper stop goes further toward the
 * stage. A plate never mixes toward white, which would take the glyph under 3:1.
 */
type CategoryHue =
  | 'amber'
  | 'blue'
  | 'emerald'
  | 'fuchsia'
  | 'indigo'
  | 'orange'
  | 'pink'
  | 'purple'
  | 'red'
  | 'sky'
  | 'slate'
  | 'violet'
  | 'yellow'

const PLATE_LIGHT = 80
const PLATE_DEEP = 65

function plateStop(hue: CategoryHue, amount: number): string {
  return `color-mix(in oklch, var(--a63-category-${hue}) ${amount}%, var(--a63-media-stage))`
}

/** A plate from one category hue, or from `from` at the top to `to` at the bottom. */
function categoryPlate(from: CategoryHue, to: CategoryHue = from): AppIconTheme {
  return {
    gradient: [plateStop(from, PLATE_LIGHT), plateStop(to, PLATE_DEEP)],
    iconColor: 'var(--a63-on-category-foreground)',
  }
}

/** Per-app icon plates, each from the `--a63-category-*` palette. */
export const APP_ICON_THEMES: Record<string, AppIconTheme> = {
  'about-system': categoryPlate('slate'),
  'agent-chat': categoryPlate('emerald'),
  apps: categoryPlate('blue'),
  blog: categoryPlate('fuchsia'),
  calculator: categoryPlate('slate'),
  dashboard: categoryPlate('blue'),
  widgets: categoryPlate('sky', 'indigo'),
  finder: categoryPlate('amber'),
  halftone: categoryPlate('pink', 'purple'),
  settings: categoryPlate('slate'),
  'start-menu': categoryPlate('blue'),
  library: categoryPlate('orange'),
  notes: categoryPlate('yellow', 'amber'),
  slides: categoryPlate('red'),
  'mdx-viewer': categoryPlate('indigo'),
  document: categoryPlate('sky'),
  gallery: categoryPlate('purple'),
  preview: categoryPlate('purple'),
  'task-view': categoryPlate('blue'),
  trash: categoryPlate('slate'),
  'trash-full': categoryPlate('slate'),
}

export const PRIMARY_APP_ICON_THEME = {
  gradient: [
    'color-mix(in oklab, var(--a63-action-primary) 70%, var(--a63-surface-page))',
    'var(--a63-action-primary)',
  ],
  iconColor: 'var(--a63-action-primary-foreground)',
} as const satisfies AppIconTheme

export function getAppIconTheme(
  appId: string | undefined,
  iconTheme: AppIconThemeMode = 'color'
): AppIconTheme | undefined {
  if (iconTheme === 'primary') {
    return PRIMARY_APP_ICON_THEME
  }

  if (iconTheme === 'color' && appId) {
    return APP_ICON_THEMES[appId]
  }

  return undefined
}
