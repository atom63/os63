import { useTheme } from '@/contexts/theme-context'
import { usePersonalizationStore } from '@/stores/personalization-store'
import { resolveWallpaperSrc, WALLPAPER_CATALOG } from '@atom63/os63/theme-assets'
import { AppearanceSection, VisualChoiceControl } from '@atom63/ui-react/theme'

/** Picks one of the system's wallpapers, or none. Each one follows light and dark mode. */
export function WallpaperSelector() {
  const { isDark } = useTheme()
  const wallpaper = usePersonalizationStore(state => state.wallpaper)
  const setWallpaper = usePersonalizationStore(state => state.setWallpaper)

  return (
    <AppearanceSection title="Wallpaper">
      <VisualChoiceControl
        columns={4}
        label="Wallpaper"
        onChange={setWallpaper}
        options={[
          ...WALLPAPER_CATALOG.map(config => ({
            id: config.id,
            name: config.name,
            renderVisual: () => (
              <img
                alt=""
                className="aspect-[8/5] w-full rounded-sm object-cover"
                data-slot="wallpaper-thumbnail"
                decoding="async"
                draggable={false}
                src={resolveWallpaperSrc(config, isDark ? 'dark' : 'light')}
              />
            ),
          })),
          {
            id: 'none',
            name: 'None',
            renderVisual: () => (
              <span className="border-border block aspect-[8/5] w-full rounded-sm border" />
            ),
          },
        ]}
        value={wallpaper}
      />
    </AppearanceSection>
  )
}
