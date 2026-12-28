import { useTheme } from '@/contexts/theme-context'
import { WallpaperSelector } from '@/os/apps/settings/appearance/wallpaper'
import { usePersonalizationStore } from '@/stores/personalization-store'
import { AppearancePanel, type AppearanceSectionId } from '@atom63/ui-react/theme'
import { useMemo } from 'react'
import { IconStyleSelector } from './icon-style-selector'
import { createOs63PersonalizationController } from './appearance-adapter'

/*
 * os63's personalization axes. The DS panel renders in its own canonical order
 * (via `has()`), so this is an allow-list, not an order. `font` is included —
 * the store drives the body font class + `[data-a63-font]`, so os63 gets the
 * control for free.
 */
const OS63_SECTIONS: readonly AppearanceSectionId[] = [
  'mode',
  'os',
  'theme',
  'brand',
  'surface',
  'surfaceTint',
  'typeScale',
  'radius',
  'font',
  'iconTheme',
]

export function AppearanceSection() {
  const { theme, setTheme } = useTheme()
  const personalization = usePersonalizationStore()
  const controller = useMemo(
    () =>
      createOs63PersonalizationController({
        store: personalization,
        mode: theme,
        setMode: setTheme,
      }),
    [personalization, setTheme, theme]
  )

  return (
    <div className="os63-settings-personalization min-w-0 space-y-4">
      <AppearancePanel controller={controller} sections={OS63_SECTIONS} />
      <IconStyleSelector />
      <hr className="border-border/50" />
      <WallpaperSelector />
    </div>
  )
}
