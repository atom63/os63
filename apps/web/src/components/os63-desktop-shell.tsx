import { ShellOrchestrator } from '@/components/shell-orchestrator'
import { type AppRouteLaunchRequest, openRouteLaunch } from '@/config/app-route-launch'
import { preloadApps } from '@/config/app-components'
import { getApps } from '@/config/apps'
import { defaultDesktopItems } from '@/config/desktop-defaults'
import { widgets } from '@/config/widgets'
import { useTheme } from '@/contexts/theme-context'
import { useAgentConfig } from '@/os/agent/use-agent-config'
import { Wallpaper, WallpaperTintOverlay } from '@/os/apps/settings/appearance/wallpaper'
import { FileDialogs } from '@/os/files/file-dialogs'
import { useDesktopFiles } from '@/os/files/use-desktop-files'
import { getSearchItems } from '@/os/search-items'
import useOs63RootAttributes from '@/os/root-attributes'
import '@/stores/location-store'
import { usePersonalizationStore } from '@/stores/personalization-store'
import { AssetPreloader, DesktopWallpaperFallback, useImageTopTone } from '@atom63/os63'
import { Os63Provider } from '@atom63/os63/provider'
import { useWindowManager } from '@atom63/os63/windowing/components'
import {
  APP_ICON_ASSETS,
  type IconStyle,
  type IconSystem,
  resolveIconSrc,
  WALLPAPER_CATALOG,
  WALLPAPER_CATEGORIES,
} from '@atom63/os63/theme-assets'
import { useEffect, useMemo } from 'react'

interface Os63DesktopShellProps {
  routeLaunch?: AppRouteLaunchRequest | null
}

// One set of HD app icons, at both sizes AppIconRealistic requests (128 + 256 for its 2x srcSet).
const hdIconSrcs = (style: IconStyle, system: IconSystem): string[] =>
  Object.values(APP_ICON_ASSETS).flatMap(asset =>
    asset ? [128, 256].map(size => resolveIconSrc(asset, { size, style, system })) : []
  )

function WallpaperLayer() {
  const hasWallpaper = usePersonalizationStore(state => state.getCurrentWallpaperSrc() !== null)
  return (
    <>
      <Wallpaper />
      {!hasWallpaper && (
        <DesktopWallpaperFallback>
          <WallpaperTintOverlay />
        </DesktopWallpaperFallback>
      )}
    </>
  )
}

function RouteLaunchEffect({ request }: { request: AppRouteLaunchRequest }) {
  const hasRegisteredApp = useWindowManager(state => state.apps.has(request.appId))

  useEffect(() => {
    if (hasRegisteredApp) openRouteLaunch(request)
  }, [hasRegisteredApp, request])

  return null
}

/** Our own are in the menu itself, and each kind of photo in a submenu. */
const WALLPAPER_OPTIONS = WALLPAPER_CATEGORIES.flatMap(category =>
  WALLPAPER_CATALOG.filter(wallpaper => wallpaper.category === category.id).map(({ id, name }) => ({
    id,
    name,
    group: category.id === 'os63' ? undefined : category.name,
  }))
)

export function Os63DesktopShell({ routeLaunch }: Os63DesktopShellProps) {
  const { isDark, setTheme } = useTheme()
  const wallpaperId = usePersonalizationStore(state => state.wallpaper)
  const setWallpaper = usePersonalizationStore(state => state.setWallpaper)
  const getCurrentWallpaperSrc = usePersonalizationStore(state => state.getCurrentWallpaperSrc)
  const iconStyle = usePersonalizationStore(state => state.iconStyle)
  const osSystem = usePersonalizationStore(state => state.osSystem)
  const apps = useMemo(() => getApps(osSystem), [osSystem])
  const agent = useAgentConfig(osSystem)
  const setOSSystem = usePersonalizationStore(state => state.setOSSystem)
  const uiTheme = usePersonalizationStore(state => state.uiTheme)
  const colorScheme = isDark ? 'dark' : 'light'
  const wallpaperSrc = getCurrentWallpaperSrc(colorScheme)
  const wallpaperTone = useImageTopTone(wallpaperSrc)
  const desktopFiles = useDesktopFiles()

  useEffect(() => {
    void preloadApps()
  }, [])

  useOs63RootAttributes({
    colorScheme,
    osSystem,
    uiTheme,
    wallpaper: wallpaperId,
  })

  return (
    <Os63Provider
      agent={agent}
      apps={apps}
      defaultDesktopItems={defaultDesktopItems}
      desktopAppId="finder"
      desktopFiles={desktopFiles}
      getSearchItems={getSearchItems}
      iconStyle={iconStyle}
      setSystem={setOSSystem}
      system={osSystem}
      theme={{ theme: colorScheme, setTheme }}
      uiTheme={uiTheme}
      wallpaper={<WallpaperLayer />}
      wallpaperTone={wallpaperTone}
      wallpaperConfig={{
        options: WALLPAPER_OPTIONS,
        current: wallpaperId,
        set: setWallpaper,
      }}
      widgets={widgets}
    >
      <AssetPreloader
        srcs={[...(wallpaperSrc ? [wallpaperSrc] : []), ...hdIconSrcs(iconStyle, osSystem)]}
      />
      <ShellOrchestrator />
      <FileDialogs />
      {routeLaunch ? <RouteLaunchEffect request={routeLaunch} /> : null}
    </Os63Provider>
  )
}
