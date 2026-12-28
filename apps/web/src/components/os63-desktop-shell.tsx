import { ShellOrchestrator } from '@/components/shell-orchestrator'
import type { AppRouteLaunchRequest } from '@/config/app-route-launch'
import { apps } from '@/config/apps'
import { defaultDesktopItems } from '@/config/desktop-defaults'
import { defaultWidgetCatalogOrder, widgets } from '@/config/widgets'
import { useTheme } from '@/contexts/theme-context'
import { Wallpaper, WallpaperTintOverlay } from '@/os/apps/settings/appearance/wallpaper'
import { FileDialogs } from '@/os/files/file-dialogs'
import { useDesktopFiles } from '@/os/files/use-desktop-files'
import useOs63RootAttributes from '@/os/root-attributes'
import '@/stores/location-store'
import { usePersonalizationStore } from '@/stores/personalization-store'
import { AssetPreloader, DesktopWallpaperFallback, useImageTopTone } from '@atom63/os63'
import { Os63Provider } from '@atom63/os63/provider'
import { useWindowManager } from '@atom63/os63/windowing/components'
import {
  APP_ICON_ASSETS,
  type IconStyle,
  resolveIconSrc,
  WALLPAPER_CATALOG,
} from '@atom63/os63/theme-assets'
import { useEffect } from 'react'

interface Os63DesktopShellProps {
  routeLaunch?: AppRouteLaunchRequest | null
}

// One set of HD app icons, at both sizes AppIconRealistic requests (128 + 256 for its 2x srcSet).
const hdIconSrcs = (style: IconStyle): string[] =>
  Object.values(APP_ICON_ASSETS).flatMap(asset =>
    asset
      ? [resolveIconSrc(asset, { size: 128, style }), resolveIconSrc(asset, { size: 256, style })]
      : []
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
    if (!hasRegisteredApp) {
      return
    }

    const windowManager = useWindowManager.getState()
    const existingWindow = Array.from(windowManager.windows.values()).find(
      window => window.appId === request.appId
    )

    if (existingWindow) {
      windowManager.focusWindow(existingWindow.id)
      return
    }

    windowManager.launchApp(request.appId, request.props)
  }, [hasRegisteredApp, request])

  return null
}

export function Os63DesktopShell({ routeLaunch }: Os63DesktopShellProps) {
  const { isDark, setTheme } = useTheme()
  const wallpaperId = usePersonalizationStore(state => state.wallpaper)
  const setWallpaper = usePersonalizationStore(state => state.setWallpaper)
  const shuffleEnabled = usePersonalizationStore(state => state.wallpaperShuffle.enabled)
  const setWallpaperShuffle = usePersonalizationStore(state => state.setWallpaperShuffle)
  const shuffleNow = usePersonalizationStore(state => state.shuffleWallpaperNow)
  const getCurrentWallpaperSrc = usePersonalizationStore(state => state.getCurrentWallpaperSrc)
  const iconStyle = usePersonalizationStore(state => state.iconStyle)
  const iconTheme = usePersonalizationStore(state => state.iconTheme)
  const osSystem = usePersonalizationStore(state => state.osSystem)
  const setOSSystem = usePersonalizationStore(state => state.setOSSystem)
  const uiTheme = usePersonalizationStore(state => state.uiTheme)
  const colorScheme = isDark ? 'dark' : 'light'
  const wallpaperSrc = getCurrentWallpaperSrc(colorScheme)
  const wallpaperTone = useImageTopTone(wallpaperSrc)
  const desktopFiles = useDesktopFiles()

  useOs63RootAttributes({
    colorScheme,
    iconTheme,
    osSystem,
    uiTheme,
    wallpaper: wallpaperId,
  })

  return (
    <Os63Provider
      apps={apps}
      defaultDesktopItems={defaultDesktopItems}
      desktopAppId="finder"
      desktopFiles={desktopFiles}
      defaultWidgetCatalogOrder={[...defaultWidgetCatalogOrder]}
      iconStyle={iconStyle}
      iconTheme={iconTheme}
      setSystem={setOSSystem}
      system={osSystem}
      theme={{ theme: colorScheme, setTheme }}
      uiTheme={uiTheme}
      wallpaper={<WallpaperLayer />}
      wallpaperTone={wallpaperTone}
      wallpaperConfig={{
        options: WALLPAPER_CATALOG.map(wp => ({ id: wp.id, name: wp.name })),
        current: wallpaperId,
        set: id => {
          setWallpaper(id)
          if (shuffleEnabled) setWallpaperShuffle({ enabled: false })
        },
        shuffle: {
          enabled: shuffleEnabled,
          enable: () => {
            setWallpaperShuffle({ enabled: true })
            shuffleNow()
          },
        },
      }}
      widgets={widgets}
    >
      <AssetPreloader
        srcs={[
          ...(wallpaperSrc ? [wallpaperSrc] : []),
          // HD icons only render in the realistic theme — don't fetch them
          // when they won't be shown. Realistic users have it set at boot, so
          // their icons still warm up front.
          ...(iconTheme === 'realistic' ? hdIconSrcs(iconStyle) : []),
        ]}
      />
      <ShellOrchestrator />
      <FileDialogs />
      {routeLaunch ? <RouteLaunchEffect request={routeLaunch} /> : null}
    </Os63Provider>
  )
}
