import type { IconName } from '@atom63/icons/icons'
import { isCommandAvailable, listAppCommands } from '@atom63/ui-react/desktop'
import { UIProvider } from '@atom63/ui-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import type { CSSProperties } from 'react'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useOs63 } from '../../provider'
import { useDesktopItemsStore } from '../../stores/desktop-items-store'
import { useQuickSettingsStore } from '../../stores/quick-settings-store'
import { selectIsDesktopReady, useShellSession } from '../../stores/shell-session-store'
import { registerWidgets } from '../../widgets/registry'
import {
  FocusedWindowShortcuts,
  getRecentDocumentIcon,
  getRecentDocumentLaunchProps,
  inferOsSystemId,
  type LaunchOriginRect,
  resolveAppPreview,
  useFocusedWindowId,
  useFocusedWindowMenus,
  useOverviewWindowIds,
  useRecentApps,
  useRecentDocuments,
  useVisibleWindows,
  useWindowConstraintArea,
  useWindowKeyboard,
  useWindowManager,
  useWindowOverviewLayout,
  WindowFrameContainer,
  WindowOverview,
  WindowsContainer,
  WindowSwitcher,
} from '../../windowing'
import { TitleBar } from '../title-bar/index'
import { AppsLauncher } from './apps'
import type { CommandItem } from './command-palette'
import { CommandPalette, useCommandPalette } from './command-palette'
import { DesktopBrightnessOverlay } from './desktop-brightness-overlay'
import { DesktopContextMenu } from './desktop-context-menu'
import { DesktopGridDebug } from './desktop-grid-debug'
import { DesktopWallpaperFallback } from './desktop-wallpaper-fallback'
import { Dock } from './dock'
import { DOCK_CONFIG } from './dock/config'
import { NotificationCenterPanel, QuickSettingsPanel } from './dock/taskbar'
import { QuickSettingsIconPreload } from './dock/taskbar/panels/quick-settings-controls'
import { DesktopItemsLayer } from './items'
import { type LauncherFlyoutId, toggleLauncherFlyout } from './launcher-flyout'
import { useDesktopMenus } from './use-desktop-menus'
import { WidgetDndProvider } from './widgets'

export function Desktop() {
  const { apps, widgets, theme, wallpaper, system, uiTheme, themeBehavior } = useOs63()
  const osSystem = inferOsSystemId(system, uiTheme)
  const registerApp = useWindowManager(state => state.registerApp)
  const restoreWindowSession = useWindowManager(state => state.restoreWindowSession)
  const launchApp = useWindowManager(state => state.launchApp)
  const toggleOverview = useWindowManager(state => state.toggleOverview)
  const adjustWindowsToViewport = useWindowManager(state => state.adjustWindowsToViewport)
  const offsetWindows = useWindowManager(state => state.offsetWindows)
  const getAllApps = useWindowManager(state => state.getAllApps)

  const isMacShell = themeBehavior.launcher.variant === 'dock'
  const isDesktopReady = useShellSession(selectIsDesktopReady)
  const masterVolume = useQuickSettingsStore(state => state.volume)

  useEffect(() => {
    document.documentElement.style.setProperty('--os-master-volume', String(masterVolume / 100))
    return () => {
      document.documentElement.style.removeProperty('--os-master-volume')
    }
  }, [masterVolume])

  useWindowKeyboard()

  // Register apps and widgets from provider
  useEffect(() => {
    for (const app of apps) {
      registerApp(app)
    }
    restoreWindowSession()
  }, [apps, registerApp, restoreWindowSession])

  useEffect(() => {
    if (widgets) {
      registerWidgets(widgets)
    }
  }, [widgets])

  // Command palette
  const {
    isOpen: isCommandPaletteOpen,
    close: closeCommandPalette,
    open: openCommandPalette,
  } = useCommandPalette()
  const registeredApps = getAllApps()
  const listedApps = registeredApps.filter(app => !app.isHelper)
  const recentApps = useRecentApps()
  const recentDocuments = useRecentDocuments()

  useEffect(() => {
    for (const recentApp of recentApps.slice(0, 3)) {
      const registeredApp = apps.find(app => app.id === recentApp.appId)
      registeredApp?.prefetch?.()
    }
  }, [apps, recentApps])

  const [openLauncherFlyout, setOpenLauncherFlyout] = useState<LauncherFlyoutId | null>(null)
  const closeLauncherFlyout = useCallback(() => setOpenLauncherFlyout(null), [])
  const toggleLauncherFlyoutPanel = useCallback((id: LauncherFlyoutId) => {
    setOpenLauncherFlyout(current => toggleLauncherFlyout(current, id))
  }, [])

  const isOverviewOpen = useWindowManager(state => state.isOverviewOpen)

  // Keep the window layer lifted above the overview backdrop until the backdrop
  // finishes fading out. Otherwise closing the overview instantly drops windows
  // to their resting z-index behind the still-visible scrim, causing a flicker.
  const [isOverviewLayerLifted, setIsOverviewLayerLifted] = useState(isOverviewOpen)
  useEffect(() => {
    if (isOverviewOpen) {
      setIsOverviewLayerLifted(true)
      return
    }
    const timer = globalThis.setTimeout(() => setIsOverviewLayerLifted(false), 260)
    return () => globalThis.clearTimeout(timer)
  }, [isOverviewOpen])

  useEffect(() => {
    if (!isOverviewOpen) {
      return
    }
    if (openLauncherFlyout) {
      closeLauncherFlyout()
    }
    if (isCommandPaletteOpen) {
      closeCommandPalette()
    }
  }, [
    closeCommandPalette,
    closeLauncherFlyout,
    isCommandPaletteOpen,
    isOverviewOpen,
    openLauncherFlyout,
  ])
  const launchAppFromCenter = useCallback(
    (appId: string, launchOrigin?: LaunchOriginRect) => {
      launchApp(appId, {}, { launchOrigin })
      setOpenLauncherFlyout(null)
    },
    [launchApp]
  )

  const windowMenus = useFocusedWindowMenus()
  const desktopMenus = useDesktopMenus()
  const isDesktopInFront = useFocusedWindowId() === null
  const appMenus = isDesktopInFront ? desktopMenus : windowMenus
  const isLocked = useShellSession(state => state.phase === 'locked')
  const quickActions: CommandItem[] = useMemo(() => {
    const actions: CommandItem[] = listAppCommands(appMenus)
      .filter(isCommandAvailable)
      .map(({ id, keys, label, path, run }) => ({
        id: `app-command-${[...path, id].join('-')}`,
        type: 'action',
        title: label,
        subtitle: path.join(' › '),
        icon: 'appWindow',
        keys,
        action: () => {
          closeCommandPalette()
          run?.()
        },
      }))
    for (const document of recentDocuments) {
      const app = registeredApps.find(registeredApp => registeredApp.id === document.appId)
      const launchProps = getRecentDocumentLaunchProps(document)
      const preview = resolveAppPreview(app, launchProps)
      actions.push({
        id: `recent-document-${document.id}`,
        type: 'recent',
        title: preview.title,
        subtitle: preview.subtitle ?? 'Recent document',
        icon: getRecentDocumentIcon(document),
        action: () => {
          launchApp(document.appId, launchProps)
          closeCommandPalette()
        },
        intent: app?.prefetch,
        keywords: [
          'recent',
          'document',
          document.kind,
          preview.title,
          document.title,
          document.url,
        ],
      })
    }

    for (const app of recentApps) {
      const registeredApp = registeredApps.find(entry => entry.id === app.appId)
      // Every registered app already appears in the palette's app list, so a bare
      // "recent app" entry would duplicate it (e.g. two "Slides" rows). Skip recents
      // that map to a registered app; recent *documents* above stay because they
      // deep-link to a specific file/deck rather than just relaunching the app.
      if (registeredApp) {
        continue
      }
      const preview = resolveAppPreview(undefined)
      actions.push({
        id: `recent-app-${app.appId}`,
        type: 'recent',
        title: preview.title,
        subtitle: preview.subtitle ?? 'Recent app',
        icon: (typeof app.icon === 'string' ? app.icon : 'appWindow') as IconName,
        action: () => {
          launchApp(app.appId)
          closeCommandPalette()
        },
        keywords: ['recent', 'app', preview.title, app.name],
      })
    }

    if (theme) {
      actions.push({
        id: 'toggle-theme',
        type: 'action',
        title: `Switch to ${theme.theme === 'dark' ? 'Light' : 'Dark'} Mode`,
        subtitle: 'Change theme',
        icon: theme.theme === 'dark' ? 'sunDuotone' : 'moonDuotone',
        action: () => {
          theme.setTheme(theme.theme === 'dark' ? 'light' : 'dark')
          closeCommandPalette()
        },
        keywords: ['theme', 'dark', 'light', 'mode', 'appearance'],
      })
    }
    actions.push({
      id: 'window-overview',
      type: 'action',
      title: 'Window Overview',
      subtitle: 'Show open windows',
      icon: 'layoutGrid',
      action: () => {
        toggleOverview()
        closeCommandPalette()
      },
      keywords: ['overview', 'expose', 'mission control', 'windows'],
    })
    return actions
  }, [
    appMenus,
    recentDocuments,
    recentApps,
    theme,
    toggleOverview,
    closeCommandPalette,
    registeredApps,
    launchApp,
  ])

  // Initialize desktop items from provider defaults
  const { defaultDesktopItems } = useOs63()
  const initializeDefaults = useDesktopItemsStore(state => state.initializeDefaults)
  const removeUnregisteredWidgets = useDesktopItemsStore(state => state.removeUnregisteredWidgets)
  useEffect(() => {
    // First, so a saved desktop left empty by dropped widgets gets the defaults.
    removeUnregisteredWidgets()
    if (defaultDesktopItems) {
      initializeDefaults(defaultDesktopItems)
    }
  }, [defaultDesktopItems, initializeDefaults, removeUnregisteredWidgets])

  // The files on the desktop take their places once the defaults have theirs.
  const { desktopFiles } = useOs63()
  const syncFiles = useDesktopItemsStore(state => state.syncFiles)
  const files = desktopFiles?.files
  useEffect(() => {
    if (files) syncFiles(files.map(file => file.id))
  }, [files, syncFiles])

  // Desktop items reposition
  const repositionOutOfBoundsItems = useDesktopItemsStore(state => state.repositionOutOfBoundsItems)
  const windowConstraintArea = useWindowConstraintArea()

  useEffect(() => {
    void windowConstraintArea
    const frame = requestAnimationFrame(() => {
      adjustWindowsToViewport()
      repositionOutOfBoundsItems()
    })

    return () => cancelAnimationFrame(frame)
  }, [adjustWindowsToViewport, repositionOutOfBoundsItems, windowConstraintArea])

  // Resize handler
  useEffect(() => {
    let resizeTimeout: number | null = null
    const handleResize = () => {
      if (resizeTimeout !== null) clearTimeout(resizeTimeout)
      resizeTimeout = window.setTimeout(() => {
        adjustWindowsToViewport()
        repositionOutOfBoundsItems()
        resizeTimeout = null
      }, 150)
    }
    window.addEventListener('resize', handleResize)
    window.visualViewport?.addEventListener('resize', adjustWindowsToViewport)
    return () => {
      window.removeEventListener('resize', handleResize)
      window.visualViewport?.removeEventListener('resize', adjustWindowsToViewport)
      if (resizeTimeout !== null) clearTimeout(resizeTimeout)
    }
  }, [adjustWindowsToViewport, repositionOutOfBoundsItems])

  const windows = useVisibleWindows()
  const focusedWindowId = useFocusedWindowId()
  const overviewWindowIds = useOverviewWindowIds()
  const overviewWindowIndexById = useMemo(
    () => new Map(overviewWindowIds.map((windowId, index) => [windowId, index])),
    [overviewWindowIds]
  )
  const overviewLayout = useWindowOverviewLayout(overviewWindowIds.length, isOverviewOpen)
  const showMenuBar = themeBehavior.appCenter.triggerPlacement === 'dock'
  const reduceMotion = useReducedMotion()

  // Switching systems adds or removes the menu bar, which moves the window stage.
  // Offset the windows by the same distance before paint so they hold their place.
  const windowStageRef = useRef<HTMLDivElement>(null)
  const shellRef = useRef({ system: osSystem, stageTop: 0 })
  const hasSwitchedSystemRef = useRef(false)
  if (shellRef.current.system !== osSystem) {
    hasSwitchedSystemRef.current = true
  }
  useLayoutEffect(() => {
    const stageTop = windowStageRef.current?.offsetTop ?? 0
    const previous = shellRef.current
    shellRef.current = { system: osSystem, stageTop }
    if (previous.system !== osSystem) {
      offsetWindows(previous.stageTop - stageTop)
    }
  })

  const desktopChromeStyle = isMacShell
    ? ({
        '--os-launcher-height': `${DOCK_CONFIG.panelHeight}px`,
      } as CSSProperties)
    : undefined

  return (
    <UIProvider
      className="relative flex h-full w-full flex-col overflow-hidden"
      data-dock-presence={themeBehavior.dockPresence}
      data-launcher-variant={themeBehavior.launcher.variant}
      data-os63-system={osSystem}
      data-os63-ui-theme={uiTheme ?? 'modern'}
      data-os-system={osSystem}
      data-os-theme={uiTheme ?? 'modern'}
      data-overview-open={isOverviewOpen ? '' : undefined}
      data-slot="desktop-root"
      data-titlebar-density={themeBehavior.titleBarDensity}
      data-window-radius={themeBehavior.windowRadius}
      input="pointer"
      os={osSystem}
      style={desktopChromeStyle}
    >
      <FocusedWindowShortcuts desktopMenus={desktopMenus} enabled={!isLocked} />
      <QuickSettingsIconPreload />
      <WidgetDndProvider>
        <DesktopContextMenu>
          <div
            className="fixed inset-0 z-0 grid *:col-start-1 *:row-start-1 *:min-h-0 *:min-w-0"
            data-slot="desktop-canvas"
          >
            <div
              className="pointer-events-none relative size-full min-h-0 min-w-0"
              data-slot="desktop-wallpaper-layer"
            >
              {wallpaper ?? <DesktopWallpaperFallback />}
            </div>
            <div className="relative size-full min-h-0 min-w-0">
              <DesktopItemsLayer />
            </div>
            <DesktopGridDebug />
          </div>
        </DesktopContextMenu>

        <AnimatePresence initial={false} mode="popLayout">
          {showMenuBar && (
            <motion.div
              animate={
                isDesktopReady
                  ? { opacity: 1, y: 0, filter: 'blur(0px)' }
                  : { opacity: 0, y: -20, filter: 'blur(4px)' }
              }
              exit={{ y: -40, transition: { duration: reduceMotion ? 0 : 0.2, ease: 'easeOut' } }}
              initial={{ opacity: 1, y: -40, filter: 'blur(0px)' }}
              key="menu-bar"
              transition={{
                duration: reduceMotion ? 0 : 0.35,
                ease: [0.16, 1, 0.3, 1],
                delay: hasSwitchedSystemRef.current ? 0 : 0.1,
              }}
            >
              <TitleBar
                isNotificationCenterOpen={openLauncherFlyout === 'notifications'}
                isQuickSettingsOpen={openLauncherFlyout === 'quick-settings'}
                onOpenSearch={openCommandPalette}
                onToggleNotificationCenter={() => toggleLauncherFlyoutPanel('notifications')}
                onToggleQuickSettings={() => toggleLauncherFlyoutPanel('quick-settings')}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {isMacShell && (
          <>
            <NotificationCenterPanel
              anchor="menu-bar"
              onClose={closeLauncherFlyout}
              open={openLauncherFlyout === 'notifications'}
            />
            <QuickSettingsPanel
              anchor="menu-bar"
              onClose={closeLauncherFlyout}
              open={openLauncherFlyout === 'quick-settings'}
            />
          </>
        )}

        <motion.div
          animate={isDesktopReady ? { opacity: 1 } : { opacity: 0 }}
          className="pointer-events-none relative flex-1 p-1"
          data-slot="desktop-window-stage"
          initial={false}
          ref={windowStageRef}
          transition={{ duration: 0.35, ease: 'easeOut', delay: 0.05 }}
        >
          <WindowsContainer isOverviewOpen={isOverviewLayerLifted}>
            {windows.map(window => (
              <WindowFrameContainer
                focusedWindowId={focusedWindowId}
                key={window.id}
                overviewIndex={isOverviewOpen ? (overviewWindowIndexById.get(window.id) ?? -1) : -1}
                overviewLayout={overviewLayout}
                overviewTotal={isOverviewOpen ? overviewWindowIds.length : 0}
                windowId={window.id}
              />
            ))}
          </WindowsContainer>
        </motion.div>

        <AppsLauncher
          apps={listedApps}
          behavior={themeBehavior.appCenter}
          isOpen={openLauncherFlyout === 'start-menu'}
          onClose={closeLauncherFlyout}
          onLaunchApp={launchAppFromCenter}
          recentApps={recentApps}
          recentDocuments={recentDocuments}
        />

        <motion.div
          animate={isDesktopReady ? { y: 0 } : { y: 80 }}
          // Dock is shell chrome: it must sit above the window layer in every
          // shell (macOS/Windows/etc.). The window stage escapes a positive
          // z-index into this stacking context, so the dock needs an explicit
          // one too — flex item, so z-index applies without positioning.
          className="relative z-[var(--z-layer-dock)] w-full min-w-0"
          // A new shell brings its own launcher, which rises into place.
          initial={hasSwitchedSystemRef.current ? { y: 80 } : false}
          key={osSystem}
          transition={{
            duration: reduceMotion ? 0 : 0.4,
            ease: [0.16, 1, 0.3, 1],
            delay: hasSwitchedSystemRef.current ? 0 : 0.15,
          }}
        >
          <Dock
            closeLauncherFlyout={closeLauncherFlyout}
            openLauncherFlyout={openLauncherFlyout}
            toggleLauncherFlyout={toggleLauncherFlyoutPanel}
          />
        </motion.div>

        <CommandPalette
          actions={quickActions}
          apps={listedApps.map(app => ({
            id: app.id,
            name: app.name,
            icon: (typeof app.icon === 'string' ? app.icon : 'layoutGrid') as IconName,
            onIntent: app.prefetch,
            onClick: () => {
              launchApp(app.id)
            },
          }))}
          isOpen={isCommandPaletteOpen}
          onClose={closeCommandPalette}
        />
        <WindowOverview />
        <WindowSwitcher />
      </WidgetDndProvider>
      <DesktopBrightnessOverlay />
    </UIProvider>
  )
}
