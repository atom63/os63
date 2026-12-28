import { createContext, type ReactNode, useContext, useMemo } from 'react'
import type { DesktopFilesConfig } from './core/desktop-files'
import type { DesktopItem } from './core/desktop-item-types'
import type { SearchItem } from './core/search-items'
import type { StripTone } from './core/image-tone'
import { configureOs63Storage } from './core/storage'
import type { AppDefinition } from './core/types'
import { useDesktopItemsStore } from './stores/desktop-items-store'
import type { IconStyle } from './theme-assets/icons/types'
import { registerWidgets } from './widgets/registry'
import type { WidgetDefinition } from './widgets/types'
import {
  getOsSystemBehavior,
  type OsSystemBehavior,
  type OsSystemId,
} from './windowing/core/theme-behavior'

interface Os63Theme {
  theme: 'light' | 'dark'
  setTheme: (theme: 'light' | 'dark') => void
}

interface WallpaperOption {
  id: string
  name: string
}

interface Os63WallpaperConfig {
  options: WallpaperOption[]
  current: string
  set: (id: string) => void
}

export type IconTheme = 'color' | 'neutral' | 'primary' | 'realistic'

export interface Os63Config {
  apps: AppDefinition[]
  defaultDesktopItems?: DesktopItem[]
  defaultWidgetCatalogOrder?: string[]
  /** The app whose name and menus the menu bar shows while no window is in front. */
  desktopAppId?: string
  /** The files on the desktop, and what can be done with them. */
  desktopFiles?: DesktopFilesConfig
  /** What Spotlight can find besides the apps and their commands. Asked while it is open. */
  getSearchItems?: () => SearchItem[]
  /** Which set of drawings the `realistic` icon theme shows. */
  iconStyle?: IconStyle
  iconTheme?: IconTheme
  setSystem?: (system: OsSystemId) => void
  storageKeyPrefix?: string
  system?: OsSystemId | string
  theme?: Os63Theme
  uiTheme?: string
  wallpaper?: ReactNode
  wallpaperConfig?: Os63WallpaperConfig
  /** How bright the wallpaper is behind the menu bar, which picks dark or light text by it. */
  wallpaperTone?: StripTone | null
  widgets?: WidgetDefinition[]
}

interface Os63ContextValue extends Os63Config {
  themeBehavior: OsSystemBehavior
}

const Os63Context = createContext<Os63ContextValue | null>(null)

export function Os63Provider({ children, ...config }: Os63Config & { children: ReactNode }) {
  configureOs63Storage(config.storageKeyPrefix)

  // Register widgets in global singleton synchronously so internal components
  // (context menu, desktop-items-store) can access them on first render
  if (config.widgets) {
    registerWidgets(config.widgets)
  }

  if (config.defaultWidgetCatalogOrder?.length) {
    const { reorderCatalog, widgetCatalogOrder } = useDesktopItemsStore.getState()
    if (widgetCatalogOrder.length === 0) {
      reorderCatalog(config.defaultWidgetCatalogOrder)
    }
  }

  // intentionally listing individual fields to avoid new-object-per-render deps
  const value = useMemo(
    () => ({
      ...config,
      themeBehavior: getOsSystemBehavior(config.system, config.uiTheme),
    }),
    [
      config.apps,
      config.widgets,
      config.defaultDesktopItems,
      config.defaultWidgetCatalogOrder,
      config.desktopAppId,
      config.desktopFiles,
      config.getSearchItems,
      config.iconStyle,
      config.iconTheme,
      config.system,
      config.theme,
      config.uiTheme,
      config.wallpaper,
      config.wallpaperConfig,
      config.wallpaperTone,
      config.storageKeyPrefix,
    ]
  )

  return <Os63Context.Provider value={value}>{children}</Os63Context.Provider>
}

export function useOs63(): Os63ContextValue {
  const ctx = useContext(Os63Context)
  if (!ctx) {
    throw new Error('useOs63 must be used within an Os63Provider')
  }
  return ctx
}
