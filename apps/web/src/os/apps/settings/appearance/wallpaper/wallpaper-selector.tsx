import { useTheme } from '@/contexts/theme-context'
import { usePersonalizationStore } from '@/stores/personalization-store'
import { resolveWallpaperSrc, WALLPAPER_CATALOG } from '@atom63/os63/theme-assets'
import { VisualChoiceControl } from '@atom63/ui-react/theme'
import { SettingsGroup } from '../../settings-group'

/** Picks one of the system's wallpapers, or none. Each one follows light and dark mode. */
export function WallpaperSelector() {
  const { isDark } = useTheme()
  const wallpaper = usePersonalizationStore(state => state.wallpaper)
  const setWallpaper = usePersonalizationStore(state => state.setWallpaper)
  const current = WALLPAPER_CATALOG.find(({ id }) => id === wallpaper)

  const renderPicture = (id: string) => {
    const config = WALLPAPER_CATALOG.find(entry => entry.id === id)
    return config ? (
      <img
        alt=""
        className="aspect-[8/5] w-full rounded-sm object-cover"
        data-slot="wallpaper-thumbnail"
        decoding="async"
        draggable={false}
        src={resolveWallpaperSrc(config, isDark ? 'dark' : 'light')}
      />
    ) : (
      <span className="border-border block aspect-[8/5] w-full rounded-sm border" />
    )
  }

  return (
    <>
      <SettingsGroup>
        <div className="gap-group p-group flex items-center">
          <div className="w-44 shrink-0">{renderPicture(wallpaper)}</div>
          <div className="gap-tight flex min-w-0 flex-col">
            <p className="text-foreground text-sm font-semibold">{current?.name ?? 'None'}</p>
            <p className="text-muted-foreground text-xs">
              {current ? 'Changes with light and dark mode' : 'A plain background'}
            </p>
          </div>
        </div>
      </SettingsGroup>
      <VisualChoiceControl
        columns={4}
        label="Wallpaper"
        onChange={setWallpaper}
        options={[...WALLPAPER_CATALOG, { id: 'none' as const, name: 'None' }].map(
          ({ id, name }) => ({ id, name, renderVisual: () => renderPicture(id) })
        )}
        value={wallpaper}
      />
    </>
  )
}
