import {
  applyPersonalization,
  BRAND_OPTIONS,
  type BrandId,
  type RadiusScale,
  SURFACE_OPTIONS,
  type SurfaceId,
  type ThemeId,
  type TypeScale,
  withColorNames,
} from '@atom63/ui-react/theme'
import type { Density } from '@atom63/ui-react'
import type { Preview } from '@storybook/react-vite'
import { createElement, useEffect } from 'react'

import './storybook.css'
import './theme-previews.css'

type ThemeMode = 'dark' | 'light'
type OsSystem = 'macos' | 'windows'
type ProductTheme = 'aqua' | 'default' | 'macos' | 'terminal' | 'retro'

const primaryPalettes = BRAND_OPTIONS.map(option => option.id)
const surfacePalettes = SURFACE_OPTIONS.map(option => option.id)
const appearanceStyleProperties = [
  '--font-secondary',
  '--font-sans-active',
  '--primary',
  '--primary-foreground',
  '--radius-multiplier',
  '--surface-tint-effective',
  '--typography-scale',
] as const

function isPrimaryPalette(value: unknown): value is BrandId {
  return typeof value === 'string' && primaryPalettes.includes(value as BrandId)
}

function isSurfacePalette(value: unknown): value is SurfaceId {
  return typeof value === 'string' && surfacePalettes.includes(value as SurfaceId)
}

function getSurfaceTint(value: unknown) {
  const parsedValue = typeof value === 'number' ? value : Number(value)

  return Number.isFinite(parsedValue) ? parsedValue : 0
}

function restoreAppearanceStyleProperties(
  target: HTMLElement,
  previousStyleValues: Map<string, string>
) {
  for (const property of appearanceStyleProperties) {
    const previousValue = previousStyleValues.get(property)

    if (previousValue) {
      target.style.setProperty(property, previousValue)
    } else {
      target.style.removeProperty(property)
    }
  }

  for (let i = 1; i <= 12; i++) {
    for (const mode of ['light', 'dark'] as const) {
      const property = `--surface-${mode}-${i}`
      const previousValue = previousStyleValues.get(property)

      if (previousValue) {
        target.style.setProperty(property, previousValue)
      } else {
        target.style.removeProperty(property)
      }
    }
  }
}

function ThemePreviewShell({
  children,
  density,
  mode,
  osSystem,
  primaryPalette,
  productTheme,
  radiusScale,
  surfacePalette,
  surfaceTint,
  typeScale,
}: {
  children: React.ReactNode
  density: Density
  mode: ThemeMode
  osSystem: OsSystem
  primaryPalette: BrandId
  productTheme: ProductTheme
  radiusScale: RadiusScale
  surfacePalette: SurfaceId
  surfaceTint: number
  typeScale: TypeScale
}) {
  const uiTheme = productTheme === 'default' ? 'modern' : productTheme

  useEffect(() => {
    const root = document.documentElement
    const previousOsSystem = root.getAttribute('data-os-system')
    const previousOs63System = root.getAttribute('data-os63-system')
    const previousProductTheme = root.getAttribute('data-product-theme')
    const previousOs63UiTheme = root.getAttribute('data-os63-ui-theme')
    const previousDensity = root.getAttribute('data-a63-density')
    const previousStyleValues = new Map<string, string>()
    const previousFontClasses = ['font-sans', 'font-serif', 'font-mono', 'font-pixel'].filter(
      className => document.body?.classList.contains(className)
    )
    const hadDarkClass = root.classList.contains('dark')
    const hadLightClass = root.classList.contains('light')

    for (const property of appearanceStyleProperties) {
      previousStyleValues.set(property, root.style.getPropertyValue(property))
    }
    for (let i = 1; i <= 12; i++) {
      for (const themeMode of ['light', 'dark'] as const) {
        const property = `--surface-${themeMode}-${i}`
        previousStyleValues.set(property, root.style.getPropertyValue(property))
      }
    }

    root.classList.toggle('dark', mode === 'dark')
    root.classList.toggle('light', mode === 'light')
    root.setAttribute('data-os-system', osSystem)
    root.setAttribute('data-os63-system', osSystem)
    // Storybook-only preview chrome (sidebar tokens in theme-previews.css).
    root.setAttribute('data-product-theme', productTheme)
    // OS63 package stories / Tailwind variants read this bridge attr.
    root.setAttribute('data-os63-ui-theme', uiTheme)
    // DS-native: applyPersonalization sets the data-a63-* attributes + mode
    // classes + --a63-surface-tint on the root; the story shell also mirrors the
    // axes so components personalize live. Do NOT stamp legacy data-ui-theme —
    // material skins are [data-a63-theme] only.
    // Density is not part of `applyPersonalization` (it is a UIProvider prop),
    // but it has to be stamped on the ROOT here, not on a story wrapper:
    // `--a63-control-height-*` is declared at `:root` as
    // `calc(var(--a63-space-unit) * N)`, so it resolves there and inherits as a
    // resolved value. Stamping the axis on a descendant only reaches use-site
    // multipliers like `--a63-density-scale`, which silently renders a
    // half-applied axis. Same reason `typeScale` goes through the root call
    // below rather than a wrapper.
    root.setAttribute('data-a63-density', density)
    applyPersonalization({
      mode,
      theme: uiTheme as ThemeId,
      brand: primaryPalette,
      surface: surfacePalette,
      surfaceTint,
      typeScale,
      radius: radiusScale,
      font: 'theme',
      os: osSystem,
      iconTheme: 'color',
      wallpaper: null,
    })

    return () => {
      root.classList.toggle('dark', hadDarkClass)
      root.classList.toggle('light', hadLightClass)
      document.body?.classList.remove('font-sans', 'font-serif', 'font-mono', 'font-pixel')
      document.body?.classList.add(...previousFontClasses)

      if (previousOsSystem) {
        root.setAttribute('data-os-system', previousOsSystem)
      } else {
        root.removeAttribute('data-os-system')
      }

      if (previousOs63System) {
        root.setAttribute('data-os63-system', previousOs63System)
      } else {
        root.removeAttribute('data-os63-system')
      }

      if (previousProductTheme) {
        root.setAttribute('data-product-theme', previousProductTheme)
      } else {
        root.removeAttribute('data-product-theme')
      }

      if (previousOs63UiTheme) {
        root.setAttribute('data-os63-ui-theme', previousOs63UiTheme)
      } else {
        root.removeAttribute('data-os63-ui-theme')
      }

      if (previousDensity) {
        root.setAttribute('data-a63-density', previousDensity)
      } else {
        root.removeAttribute('data-a63-density')
      }

      restoreAppearanceStyleProperties(root, previousStyleValues)
    }
  }, [
    density,
    mode,
    osSystem,
    primaryPalette,
    productTheme,
    radiusScale,
    surfacePalette,
    surfaceTint,
    typeScale,
    uiTheme,
  ])

  // Paint the whole Storybook canvas (the iframe body, not just the story
  // wrapper) with the active mode's surface, so components are always viewed on
  // the correct background when toggling light/dark. `var(--background)` is a live
  // reference that re-resolves as the main effect toggles the `.dark`/`.light`
  // class on <html>, so this doesn't need to re-run per theme change.
  useEffect(() => {
    const body = document.body
    if (!body) {
      return
    }
    const previousBackground = body.style.background
    const previousColor = body.style.color
    body.style.background = 'var(--background)'
    body.style.color = 'var(--foreground)'
    return () => {
      body.style.background = previousBackground
      body.style.color = previousColor
    }
  }, [])

  const shellStyle = {
    background: 'var(--background)',
    color: 'var(--foreground)',
    // Mirror the surface-tint axis onto the shell so nested surfaces bend too.
    '--a63-surface-tint': `${surfaceTint}%`,
  } as React.CSSProperties

  return createElement(
    'div',
    {
      className: mode,
      // Drive the new @atom63/styles brand axis from the same "Primary" toolbar
      // (blue, orange, …). brand.css maps [data-a63-brand] onto --a63-action-primary, so
      // the ui-react Button personalizes live alongside the production --primary.
      'data-a63-brand': primaryPalette,
      // Likewise drive the surface-tint axis from the "Surface" toolbar (gray, mauve, …).
      'data-a63-surface': surfacePalette,
      // Drive the theme axis from the "Theme" toolbar (shared id: retro).
      'data-a63-theme': uiTheme,
      'data-a63-radius': radiusScale,
      'data-os-system': osSystem,
      'data-os63-system': osSystem,
      'data-product-theme': productTheme,
      'data-os63-ui-theme': uiTheme,
      style: shellStyle,
    },
    children
  )
}

const preview: Preview = {
  globalTypes: {
    mode: {
      toolbar: {
        icon: 'mirror',
        items: ['light', 'dark'],
        title: 'Mode',
      },
    },
    productTheme: {
      toolbar: {
        icon: 'paintbrush',
        items: [
          { title: 'Default', value: 'default' },
          { title: 'macOS', value: 'macos' },
          { title: 'Retro', value: 'retro' },
          { title: 'Aqua', value: 'aqua' },
          { title: 'Terminal', value: 'terminal' },
        ],
        title: 'Theme',
      },
    },
    primaryPalette: {
      toolbar: {
        icon: 'circle',
        items: BRAND_OPTIONS.map(palette => ({
          title: palette.name,
          value: palette.id,
        })),
        title: 'Primary',
      },
    },
    surfacePalette: {
      toolbar: {
        icon: 'contrast',
        items: SURFACE_OPTIONS.map(palette => ({
          title: palette.name,
          value: palette.id,
        })),
        title: 'Surface',
      },
    },
    surfaceTint: {
      toolbar: {
        icon: 'paintbrush',
        items: [
          { title: 'Tint 0', value: '0' },
          { title: 'Tint 12', value: '12' },
          { title: 'Tint 24', value: '24' },
          { title: 'Tint 35', value: '35' },
          { title: 'Tint 100', value: '100' },
        ],
        title: 'Tint',
      },
    },
    osSystem: {
      toolbar: {
        icon: 'browser',
        items: [
          { title: 'macOS', value: 'macos' },
          { title: 'Windows', value: 'windows' },
        ],
        title: 'System',
      },
    },
    radiusScale: {
      toolbar: {
        icon: 'circlehollow',
        items: [
          { title: 'Theme', value: 'theme' },
          { title: 'None', value: 'none' },
          { title: 'Subtle', value: 'subtle' },
          { title: 'Default', value: 'default' },
          { title: 'Round', value: 'round' },
        ],
        title: 'Radius',
      },
    },
    /*
     * Density and Type scale drive the two axes that can pull a control's box
     * and its text in opposite directions — height derives from
     * `--a63-space-unit` (density) while font size derives from
     * `--typography-scale` (type scale). Without toolbar entries there was no
     * way to review any story against them, which is how controls ended up at
     * 0.15px of internal padding on `xl` at `large` x `compact` without anyone
     * noticing. Both are applied on the ROOT by the shell; see the note there.
     */
    density: {
      toolbar: {
        icon: 'component',
        items: [
          { title: 'Comfortable', value: 'comfortable' },
          { title: 'Compact', value: 'compact' },
        ],
        title: 'Density',
      },
    },
    typeScale: {
      toolbar: {
        icon: 'typography',
        items: [
          { title: 'Compact', value: 'compact' },
          { title: 'Normal', value: 'normal' },
          { title: 'Comfortable', value: 'comfortable' },
          { title: 'Large', value: 'large' },
        ],
        title: 'Type scale',
      },
    },
  },
  parameters: {
    layout: 'centered',
    controls: {
      expanded: true,
    },
    backgrounds: {
      disable: true,
    },
  },
  decorators: [
    (Story, context) => {
      const mode = context.globals.mode === 'light' ? 'light' : 'dark'
      const productTheme =
        context.globals.productTheme === 'aqua' ||
        context.globals.productTheme === 'macos' ||
        context.globals.productTheme === 'terminal' ||
        context.globals.productTheme === 'retro'
          ? context.globals.productTheme
          : 'default'
      const radiusScale =
        context.globals.radiusScale === 'none' ||
        context.globals.radiusScale === 'subtle' ||
        context.globals.radiusScale === 'default' ||
        context.globals.radiusScale === 'round'
          ? context.globals.radiusScale
          : 'theme'
      // Old links carry b1–b6 / n1–n6; read them as the color names.
      const palettes = withColorNames({
        brand: context.globals.primaryPalette as BrandId | undefined,
        surface: context.globals.surfacePalette as SurfaceId | undefined,
      })
      const primaryPalette = isPrimaryPalette(palettes.brand) ? palettes.brand : 'blue'
      const surfacePalette = isSurfacePalette(palettes.surface) ? palettes.surface : 'gray'
      const surfaceTint = getSurfaceTint(context.globals.surfaceTint)
      const osSystem = context.globals.osSystem === 'windows' ? 'windows' : 'macos'
      const density: Density = context.globals.density === 'compact' ? 'compact' : 'comfortable'
      const typeScale: TypeScale =
        context.globals.typeScale === 'compact' ||
        context.globals.typeScale === 'comfortable' ||
        context.globals.typeScale === 'large'
          ? context.globals.typeScale
          : 'normal'

      return createElement(
        ThemePreviewShell,
        {
          density,
          mode,
          osSystem,
          primaryPalette,
          productTheme,
          radiusScale,
          surfacePalette,
          surfaceTint,
          typeScale,
        },
        createElement(Story)
      )
    },
  ],
  initialGlobals: {
    mode: 'dark',
    productTheme: 'default',
    primaryPalette: 'blue',
    surfacePalette: 'gray',
    surfaceTint: '0',
    osSystem: 'macos',
    radiusScale: 'theme',
    density: 'comfortable',
    typeScale: 'normal',
  },
}

export default preview
