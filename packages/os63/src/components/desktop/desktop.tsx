import { UIProvider } from '@atom63/ui-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import type { CSSProperties } from 'react'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { AgentPointer } from '../../desktop-agent'
import { useOs63 } from '../../provider'
import { useDesktopItemsStore } from '../../stores/desktop-items-store'
import { selectIsDesktopReady, useShellSession } from '../../stores/shell-session-store'
import { registerWidgets } from '../../widgets/registry'
import {
  FocusedWindowShortcuts,
  GenieLayer,
  inferOsSystemId,
  type LaunchOriginRect,
  useFocusedWindowId,
  useIsMobile,
  useOverviewWindows,
  useRecentApps,
  useRecentDocuments,
  useVisibleWindows,
  useWindowConstraintArea,
  useWindowKeyboard,
  useWindowManager,
  useWindowOverviewLayout,
  WindowFrameContainer,
  type WindowMenus,
  WindowOverview,
  WindowsContainer,
  WindowSwitcher,
} from '../../windowing'
import { TitleBar } from '../title-bar/index'
import { useAppMenus } from '../title-bar/use-menu-bar-menus'
import { MadeOf } from '../made-of/made-of'
import { useMadeOf } from '../made-of/made-of-store'
import { AppsLauncher } from './apps'
import { ControlCenter } from './control-center'
import { DesktopBrightnessOverlay } from './desktop-brightness-overlay'
import { DesktopContextMenu } from './desktop-context-menu'
import { DesktopGridDebug } from './desktop-grid-debug'
import { DesktopWallpaperFallback } from './desktop-wallpaper-fallback'
import { Dock } from './dock'
import { getDockHeight } from './dock/config'
import { DockShelf } from './dock/dock-shelf'
import { MenuBarWidgetsPanel } from './dock/taskbar'
import { QuickSettingsIconPreload } from './dock/taskbar/panels/quick-settings-panel'
import { useDockItemSize } from './dock/use-dock-size'
import { DesktopItemsLayer } from './items'
import { PhoneHome } from './phone/phone-home'
import { type WidgetEditing, WidgetEditingContext, WidgetGallery } from './widgets'
import { type LauncherFlyoutId, toggleLauncherFlyout } from './launcher-flyout'
import { Spotlight, useSpotlight } from './spotlight'
import { DesktopNightShiftOverlay } from './desktop-night-shift-overlay'
import { useDesktopMenus } from './use-desktop-menus'
import { WidgetDndProvider } from './widgets'

/** Taller than on a desktop, for a finger, and clear of the camera at the top of the screen. */
const PHONE_MENU_BAR_HEIGHT = 'calc(40px + env(safe-area-inset-top))'

const NO_MENUS: WindowMenus = []

export function Desktop() {
  const { apps, widgets, wallpaper, system, uiTheme, themeBehavior } = useOs63()
  const osSystem = inferOsSystemId(system, uiTheme)
  const registerApp = useWindowManager(state => state.registerApp)
  const restoreWindowSession = useWindowManager(state => state.restoreWindowSession)
  const launchApp = useWindowManager(state => state.launchApp)
  const adjustWindowsToViewport = useWindowManager(state => state.adjustWindowsToViewport)
  const offsetWindows = useWindowManager(state => state.offsetWindows)
  const getAllApps = useWindowManager(state => state.getAllApps)

  const isMacShell = themeBehavior.launcher.variant === 'dock'
  const isPhone = useIsMobile()
  // Menus and dialogs open outside the desktop's own element, and take their sizes from the page.
  useLayoutEffect(() => {
    if (!isPhone) return
    const page = document.documentElement
    page.dataset.a63FormFactor = 'phone'
    page.dataset.a63Input = 'touch'
    page.style.setProperty('--os-menu-bar-height', PHONE_MENU_BAR_HEIGHT)
    return () => {
      delete page.dataset.a63FormFactor
      delete page.dataset.a63Input
      page.style.removeProperty('--os-menu-bar-height')
    }
  }, [isPhone])
  const isDesktopReady = useShellSession(selectIsDesktopReady)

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

  const { isOpen: isSpotlightOpen, close: closeSpotlight, open: openSpotlight } = useSpotlight()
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
    if (isSpotlightOpen) {
      closeSpotlight()
    }
  }, [closeSpotlight, closeLauncherFlyout, isSpotlightOpen, isOverviewOpen, openLauncherFlyout])
  const [isEditingWidgets, setIsEditingWidgets] = useState(false)
  const focusDesktop = useWindowManager(state => state.focusDesktop)
  const focusedWindowId = useFocusedWindowId()
  // No window has the focus while editing, so one that takes it was just opened or chosen.
  if (
    isEditingWidgets &&
    (isOverviewOpen || isSpotlightOpen || openLauncherFlyout || focusedWindowId)
  ) {
    setIsEditingWidgets(false)
  }
  const widgetEditing = useMemo<WidgetEditing>(
    () => ({
      isEditing: isEditingWidgets,
      start: () => {
        setOpenLauncherFlyout(null)
        focusDesktop()
        setIsEditingWidgets(true)
      },
      stop: () => setIsEditingWidgets(false),
    }),
    [focusDesktop, isEditingWidgets]
  )
  const launchAppFromCenter = useCallback(
    (appId: string, launchOrigin?: LaunchOriginRect) => {
      launchApp(appId, {}, { launchOrigin })
      setOpenLauncherFlyout(null)
    },
    [launchApp]
  )

  const desktopMenus = useDesktopMenus()
  const appMenus = useAppMenus()
  const isLocked = useShellSession(state => state.phase === 'locked')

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
    // A phone shows everything its own way, and what it shows keeps its place for a larger screen.
    if (isPhone) return
    const frame = requestAnimationFrame(() => {
      adjustWindowsToViewport()
      repositionOutOfBoundsItems()
    })

    return () => cancelAnimationFrame(frame)
  }, [adjustWindowsToViewport, isPhone, repositionOutOfBoundsItems, windowConstraintArea])

  // Resize handler
  useEffect(() => {
    if (isPhone) return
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
  }, [adjustWindowsToViewport, isPhone, repositionOutOfBoundsItems])

  const windows = useVisibleWindows()
  // What a window is made of is shown on the bare wallpaper.
  const takenApartId = useMadeOf(state => state.windowId)
  const isBare = isOverviewOpen || takenApartId !== null
  const overviewPlacements = useWindowOverviewLayout(useOverviewWindows(), isOverviewOpen)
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

  const dockItemSize = useDockItemSize()
  const desktopChromeStyle = isMacShell
    ? ({
        '--os-launcher-height': `${getDockHeight(dockItemSize)}px`,
      } as CSSProperties)
    : undefined

  return (
    <UIProvider
      className="relative flex h-full w-full flex-col overflow-hidden"
      data-dock-presence={themeBehavior.dockPresence}
      data-launcher-variant={themeBehavior.launcher.variant}
      data-os63-system={osSystem}
      data-os63-ui-theme={uiTheme ?? 'macos'}
      data-os-system={osSystem}
      data-os-theme={uiTheme ?? 'macos'}
      data-overview-open={isOverviewOpen ? '' : undefined}
      data-slot="desktop-root"
      data-titlebar-density={themeBehavior.titleBarDensity}
      data-window-radius={themeBehavior.windowRadius}
      formFactor={isPhone ? 'phone' : undefined}
      input={isPhone ? 'touch' : 'pointer'}
      os={osSystem}
      style={desktopChromeStyle}
    >
      <FocusedWindowShortcuts desktopMenus={desktopMenus} enabled={!isLocked} />
      <QuickSettingsIconPreload />
      <WidgetEditingContext value={widgetEditing}>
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
              {/* Only the wallpaper stays behind the overview. */}
              <motion.div
                animate={{ opacity: isBare ? 0 : 1 }}
                className="relative size-full min-h-0 min-w-0"
                // On a phone an app in front covers all of it.
                inert={isBare || (isPhone && focusedWindowId !== null)}
                initial={false}
                transition={{ duration: reduceMotion ? 0 : 0.22 }}
              >
                {isPhone ? <PhoneHome /> : <DesktopItemsLayer />}
              </motion.div>
              <DesktopGridDebug />
            </div>
          </DesktopContextMenu>

          <AnimatePresence initial={false} mode="popLayout">
            {showMenuBar && (
              <motion.div
                animate={
                  isDesktopReady
                    ? { opacity: isOverviewOpen ? 0 : 1, y: 0, filter: 'blur(0px)' }
                    : { opacity: 0, y: -20, filter: 'blur(4px)' }
                }
                exit={{ y: -40, transition: { duration: reduceMotion ? 0 : 0.2, ease: 'easeOut' } }}
                initial={{ opacity: 1, y: -40, filter: 'blur(0px)' }}
                // On a phone an app runs on under it.
                className={isPhone ? 'relative z-[var(--z-layer-window-ceiling)]' : undefined}
                inert={isOverviewOpen}
                key="menu-bar"
                transition={{
                  duration: reduceMotion ? 0 : 0.35,
                  ease: [0.16, 1, 0.3, 1],
                  delay: hasSwitchedSystemRef.current ? 0 : 0.1,
                }}
              >
                <TitleBar
                  isOverApp={isPhone && focusedWindowId !== null && !isOverviewOpen}
                  isWidgetsOpen={openLauncherFlyout === 'widgets'}
                  isControlCenterOpen={openLauncherFlyout === 'quick-settings'}
                  onOpenSearch={openSpotlight}
                  onToggleWidgets={() => {
                    // A phone has its widgets on the home screen.
                    if (isPhone) focusDesktop()
                    else toggleLauncherFlyoutPanel('widgets')
                  }}
                  onToggleControlCenter={() => toggleLauncherFlyoutPanel('quick-settings')}
                />
              </motion.div>
            )}
          </AnimatePresence>

          {isMacShell && (
            <>
              <MenuBarWidgetsPanel
                onClose={closeLauncherFlyout}
                open={openLauncherFlyout === 'widgets'}
              />
              <ControlCenter
                onClose={closeLauncherFlyout}
                open={openLauncherFlyout === 'quick-settings'}
              />
            </>
          )}

          <motion.div
            // The windows step aside for the widgets behind them.
            animate={{ opacity: isDesktopReady && !isEditingWidgets ? 1 : 0 }}
            className="pointer-events-none relative flex-1 p-1"
            data-slot="desktop-window-stage"
            inert={isEditingWidgets}
            initial={false}
            ref={windowStageRef}
            transition={{ duration: 0.35, ease: 'easeOut', delay: 0.05 }}
          >
            <WindowsContainer isOverviewOpen={isOverviewLayerLifted}>
              {windows.map(window => (
                <WindowFrameContainer
                  focusedWindowId={focusedWindowId}
                  isSetAside={
                    isOverviewOpen
                      ? !overviewPlacements.has(window.id)
                      : takenApartId !== null && takenApartId !== window.id
                  }
                  key={window.id}
                  overviewPlacement={overviewPlacements.get(window.id) ?? null}
                  windowId={window.id}
                />
              ))}
            </WindowsContainer>
          </motion.div>

          <AppsLauncher
            apps={listedApps}
            variant={themeBehavior.appCenter.variant}
            isOpen={openLauncherFlyout === 'start-menu'}
            onClose={closeLauncherFlyout}
            onLaunchApp={launchAppFromCenter}
            recentApps={recentApps}
            recentDocuments={recentDocuments}
          />

          <DockShelf
            isReady={isDesktopReady}
            keepsShown={openLauncherFlyout !== null}
            key={osSystem}
            risesAtOnce={hasSwitchedSystemRef.current}
          >
            <Dock
              closeLauncherFlyout={closeLauncherFlyout}
              openLauncherFlyout={openLauncherFlyout}
              toggleLauncherFlyout={toggleLauncherFlyoutPanel}
            />
          </DockShelf>

          {isMacShell && !isPhone && <GenieLayer />}
          <Spotlight
            isMac={isMacShell}
            isOpen={isSpotlightOpen}
            menus={appMenus?.menus ?? NO_MENUS}
            onClose={closeSpotlight}
          />
          <WidgetGallery />
          <WindowOverview />
          <MadeOf />
          <WindowSwitcher />
          {!isPhone && <AgentPointer />}
        </WidgetDndProvider>
      </WidgetEditingContext>
      {/* Only the Mac's Control Center can turn it off. */}
      {isMacShell && <DesktopNightShiftOverlay />}
      <DesktopBrightnessOverlay />
    </UIProvider>
  )
}
