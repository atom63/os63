export type OsSystemId = 'macos' | 'windows'
export type OsThemeId = 'macos' | 'modern' | 'aqua' | 'retro' | 'terminal'

export interface OsLauncherBehavior {
  clickRunningApp: 'focus-or-minimize' | 'focus-window'
  iconPresentation: 'plate' | 'glyph'
  itemGrouping: 'app' | 'window'
  minimizedWindowPlacement: 'app-icon' | 'launcher-tail'
  placement: 'bottom' | 'left' | 'right'
  showBadges: boolean
  showLabels: 'always' | 'hover' | 'never'
  showMagnification: boolean
  showSearch: boolean
  showStartButton: boolean
  showSystemTray: boolean
  variant: 'dock' | 'taskbar'
}

export interface OsAppCenterBehavior {
  defaultView: 'category' | 'grid' | 'list'
  showAllApps: boolean
  showPinned: boolean
  showRecommended: boolean
  showSearch: boolean
  triggerPlacement: 'dock' | 'taskbar-start'
  variant: 'apps' | 'start-menu'
  width: 'compact' | 'menu' | 'wide'
}

export interface OsSystemBehavior {
  appCenter: OsAppCenterBehavior
  controlSide: 'left' | 'right'
  dockPresence: 'floating' | 'taskbar' | 'hidden'
  drawerVariant: 'floating' | 'inset'
  launcher: OsLauncherBehavior
  titleBarDensity: 'compact' | 'comfortable'
  windowRadius: 'sm' | 'md' | 'lg'
  windowActionIconVisibility: 'always' | 'hover'
  windowControlStyle: 'caption' | 'traffic'
}

export type OsThemeBehavior = OsSystemBehavior

export interface OsSystemDefinition {
  id: OsSystemId
  name: string
  description: string
  behavior: OsSystemBehavior
}

export interface OsThemeDefinition {
  id: OsThemeId
  name: string
  description: string
  defaults: {
    fontFamily: 'theme' | 'sans' | 'serif' | 'mono' | 'pixel'
    minSurfaceTint: number
    iconTheme: 'color' | 'neutral' | 'primary' | 'realistic'
    radiusScale: 'theme' | 'none' | 'subtle' | 'default' | 'round'
    wallpaper?: string
  }
}

export const OS_SYSTEM_REGISTRY = {
  macos: {
    id: 'macos',
    name: 'macOS',
    description:
      'macOS-style shell architecture with floating Dock, Apps, and traffic-light controls.',
    behavior: {
      appCenter: {
        defaultView: 'category',
        showAllApps: true,
        showPinned: true,
        showRecommended: false,
        showSearch: true,
        triggerPlacement: 'dock',
        variant: 'apps',
        width: 'wide',
      },
      controlSide: 'left',
      dockPresence: 'floating',
      drawerVariant: 'floating',
      launcher: {
        clickRunningApp: 'focus-window',
        iconPresentation: 'plate',
        itemGrouping: 'app',
        minimizedWindowPlacement: 'app-icon',
        placement: 'bottom',
        showBadges: true,
        showLabels: 'hover',
        showMagnification: true,
        showSearch: false,
        showStartButton: false,
        showSystemTray: false,
        variant: 'dock',
      },
      titleBarDensity: 'compact',
      windowRadius: 'lg',
      windowActionIconVisibility: 'hover',
      windowControlStyle: 'traffic',
    },
  },
  windows: {
    id: 'windows',
    name: 'Windows',
    description: 'Windows-style shell architecture with taskbar, Start menu, and caption controls.',
    behavior: {
      appCenter: {
        defaultView: 'grid',
        showAllApps: true,
        showPinned: true,
        showRecommended: true,
        showSearch: true,
        triggerPlacement: 'taskbar-start',
        variant: 'start-menu',
        width: 'menu',
      },
      controlSide: 'right',
      dockPresence: 'taskbar',
      drawerVariant: 'inset',
      launcher: {
        clickRunningApp: 'focus-or-minimize',
        iconPresentation: 'glyph',
        itemGrouping: 'app',
        minimizedWindowPlacement: 'app-icon',
        placement: 'bottom',
        showBadges: true,
        showLabels: 'never',
        showMagnification: false,
        showSearch: true,
        showStartButton: true,
        showSystemTray: true,
        variant: 'taskbar',
      },
      titleBarDensity: 'comfortable',
      windowRadius: 'lg',
      windowActionIconVisibility: 'always',
      windowControlStyle: 'caption',
    },
  },
} as const satisfies Record<OsSystemId, OsSystemDefinition>

export const OS_SYSTEM_IDS = Object.keys(OS_SYSTEM_REGISTRY) as OsSystemId[]
export const OS_SYSTEM_OPTIONS = OS_SYSTEM_IDS.map(id => OS_SYSTEM_REGISTRY[id])

export const OS_THEME_REGISTRY = {
  macos: {
    id: 'macos',
    name: 'macOS',
    description: "Today's macOS: glass menus, soft window shadows and quiet grey controls.",
    defaults: {
      fontFamily: 'theme',
      minSurfaceTint: 0,
      iconTheme: 'realistic',
      radiusScale: 'theme',
    },
  },
  modern: {
    id: 'modern',
    name: 'Modern',
    description: 'Neutral OS63 token skin for everyday system surfaces.',
    defaults: {
      fontFamily: 'theme',
      minSurfaceTint: 0,
      iconTheme: 'realistic',
      radiusScale: 'theme',
      wallpaper: 'ribbon',
    },
  },
  aqua: {
    id: 'aqua',
    name: 'Aqua',
    description: 'Glossy Aqua-inspired token skin for translucent controls and surfaces.',
    defaults: {
      fontFamily: 'theme',
      minSurfaceTint: 12,
      iconTheme: 'color',
      radiusScale: 'theme',
      wallpaper: 'horizon',
    },
  },
  retro: {
    id: 'retro',
    name: 'Retro',
    description: 'Expressive early-web token skin with punchy color, gloss, and pixel texture.',
    defaults: {
      fontFamily: 'pixel',
      minSurfaceTint: 10,
      iconTheme: 'color',
      radiusScale: 'theme',
      wallpaper: 'curvy',
    },
  },
  terminal: {
    id: 'terminal',
    name: 'Terminal',
    description: 'Monospace terminal token skin with stark surfaces and reduced ornament.',
    defaults: {
      fontFamily: 'mono',
      minSurfaceTint: 0,
      iconTheme: 'neutral',
      radiusScale: 'theme',
      wallpaper: 'none',
    },
  },
} as const satisfies Record<OsThemeId, OsThemeDefinition>

export const OS_THEME_IDS = Object.keys(OS_THEME_REGISTRY) as OsThemeId[]

export function isOsSystemId(system: string | undefined): system is OsSystemId {
  return system === 'macos' || system === 'windows'
}

export function isOsThemeId(theme: string | undefined): theme is OsThemeId {
  return theme !== undefined && Object.hasOwn(OS_THEME_REGISTRY, theme)
}

export function inferOsSystemId(
  system: string | undefined,
  theme?: string | undefined
): OsSystemId {
  if (isOsSystemId(system)) {
    return system
  }

  if (theme === 'windows11') {
    return 'windows'
  }

  return 'macos'
}

export function getOsSystem(
  system: string | undefined,
  theme?: string | undefined
): OsSystemDefinition {
  return OS_SYSTEM_REGISTRY[inferOsSystemId(system, theme)]
}

export function getOsSystemBehavior(
  system: string | undefined,
  theme?: string | undefined
): OsSystemBehavior {
  return getOsSystem(system, theme).behavior
}

export function getOsTheme(theme: string | undefined): OsThemeDefinition {
  return isOsThemeId(theme) ? OS_THEME_REGISTRY[theme] : OS_THEME_REGISTRY.macos
}

export function getOsThemeBehavior(theme: string | undefined): OsThemeBehavior {
  return getOsSystemBehavior(undefined, theme)
}
