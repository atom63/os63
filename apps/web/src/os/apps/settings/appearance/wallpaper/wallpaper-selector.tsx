import { useTheme } from '@/contexts/theme-context'
import { usePersonalizationStore } from '@/stores/personalization-store'
import {
  resolveWallpaperThumbnail,
  WALLPAPER_CATALOG,
  WALLPAPER_CATEGORIES,
  type WallpaperConfig,
} from '@atom63/os63/theme-assets'
import { DestinationLink, Switch } from '@atom63/ui-react'
import {
  AppearanceSection as AppearanceGroup,
  isAutoPrimary,
  VisualChoiceControl,
} from '@atom63/ui-react/theme'
import { SettingsGroup, SettingsRow } from '../../settings-group'

function WallpaperNote({ wallpaper }: { wallpaper?: WallpaperConfig }) {
  if (!wallpaper) return 'A plain background'
  if (!wallpaper.photo) return 'Changes with light and dark mode'
  return (
    <>
      Photo by {wallpaper.photo.by} on{' '}
      <DestinationLink
        href={`https://unsplash.com/photos/${wallpaper.photo.id}`}
        kind="external"
        tone="muted"
        variant="inline"
      >
        Unsplash
      </DestinationLink>
    </>
  )
}

/** Picks a wallpaper, or none, and whether the accent color comes from it. */
export function WallpaperSelector() {
  const { isDark } = useTheme()
  const wallpaper = usePersonalizationStore(state => state.wallpaper)
  const setWallpaper = usePersonalizationStore(state => state.setWallpaper)
  const matchesWallpaper = usePersonalizationStore(state => isAutoPrimary(state.primary))
  const setMatchesWallpaper = usePersonalizationStore(state => state.setMatchesWallpaper)
  const current = WALLPAPER_CATALOG.find(({ id }) => id === wallpaper)

  const renderPicture = (config?: WallpaperConfig) =>
    config ? (
      <img
        alt=""
        className="aspect-[8/5] w-full rounded-sm object-cover"
        data-slot="wallpaper-thumbnail"
        decoding="async"
        draggable={false}
        loading="lazy"
        src={resolveWallpaperThumbnail(config, isDark ? 'dark' : 'light')}
      />
    ) : (
      <span className="border-border block aspect-[8/5] w-full rounded-sm border" />
    )

  return (
    <>
      <SettingsGroup>
        <div className="gap-group flex items-center p-3">
          <div className="w-44 shrink-0">{renderPicture(current)}</div>
          <div className="gap-tight flex min-w-0 flex-col">
            <p className="text-foreground text-sm font-semibold">{current?.name ?? 'None'}</p>
            <p className="text-muted-foreground text-xs">
              <WallpaperNote wallpaper={current} />
            </p>
          </div>
        </div>
        <SettingsRow
          description="Buttons, selections and links take their color from the picture."
          label="Match accent color to wallpaper"
        >
          {({ controlId, descriptionId }) => (
            <Switch
              aria-describedby={descriptionId}
              checked={matchesWallpaper}
              id={controlId}
              onCheckedChange={setMatchesWallpaper}
            />
          )}
        </SettingsRow>
      </SettingsGroup>
      {WALLPAPER_CATEGORIES.map(category => {
        const options = WALLPAPER_CATALOG.filter(config => config.category === category.id).map(
          config => ({
            id: config.id,
            name: config.name,
            renderVisual: () => renderPicture(config),
          })
        )
        if (category.id === 'os63') {
          options.push({ id: 'none', name: 'None', renderVisual: () => renderPicture() })
        }
        return (
          <AppearanceGroup key={category.id} title={category.name}>
            <VisualChoiceControl
              columns={4}
              label={`${category.name} wallpapers`}
              onChange={setWallpaper}
              options={options}
              value={wallpaper}
            />
          </AppearanceGroup>
        )
      })}
    </>
  )
}
