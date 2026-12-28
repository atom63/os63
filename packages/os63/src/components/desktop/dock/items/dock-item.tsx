import type { IconName } from '@atom63/icons/icons'
import type { MotionValue, SpringOptions } from 'motion/react'
import { memo } from 'react'
import { useOs63 } from '../../../../provider'
import {
  getElementLaunchOrigin,
  getRecentDocumentLaunchProps,
  resolveWindowPreview,
  useLauncherAppState,
  useWindowManager,
} from '../../../../windowing'
import type { OsLauncherBehavior } from '../../../../windowing/core/os-theme'
import type { RecentDocumentEntry } from '../../../../windowing/core/types'
import { getAppIconTheme } from '../../items/icons/icon-themes'
import { getDockRunningAppClickAction } from '../behavior'
import { DockContextMenu, useAnyDockMenuOpen } from '../context-menu'
import { getTopAppWindowEntry } from '../utils'
import { DockIndicator } from './dock-indicator'
import { LauncherItemButton } from './launcher-item-button'
import { LauncherItemIconStack } from './launcher-item-icon-stack'
import { useLauncherItemMotion } from './use-launcher-item-motion'
import { useOverviewLauncherAction } from './use-overview-launcher-action'

interface DockItemProps {
  appId: string
  baseItemSize: number
  distance: number
  isFixedSize: boolean
  isMobile: boolean
  launcherBehavior: OsLauncherBehavior
  launcherItemSize: number
  magnification: number
  mobileItemSize: number
  mouseX: MotionValue<number>
  spring: SpringOptions
}

function DockItemComponent({
  appId,
  mouseX,
  spring,
  distance,
  magnification,
  baseItemSize,
  launcherBehavior,
  launcherItemSize,
  isFixedSize,
  isMobile,
}: DockItemProps) {
  const appState = useLauncherAppState(appId)
  const anyMenuOpen = useAnyDockMenuOpen()
  const { iconTheme = 'color' } = useOs63()
  const theme = getAppIconTheme(appId, iconTheme)
  const motion = useLauncherItemMotion({
    baseItemSize,
    distance,
    isFixedSize,
    itemSize: launcherItemSize,
    magnification,
    mouseX,
    spring,
  })

  const prefetchApp = () => {
    appState?.prefetch?.()
  }

  const handleClick = useOverviewLauncherAction((event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation()

    const state = useWindowManager.getState()
    const windowEntry = getTopAppWindowEntry(Array.from(state.windows.entries()), appId)
    const launchOrigin = getElementLaunchOrigin(
      motion.ref.current,
      launcherBehavior.variant === 'taskbar' ? 'taskbar' : 'dock'
    )
    const action = getDockRunningAppClickAction({
      clickRunningApp: launcherBehavior.clickRunningApp,
      isFocused: windowEntry?.[0] === state.focusedWindowId,
      state: windowEntry?.[1].state,
    })

    if (action === 'launch') {
      state.launchApp(appId, {}, { launchOrigin })
    } else if (windowEntry) {
      const [windowId] = windowEntry
      if (action === 'restore') {
        state.restoreWindow(windowId)
        state.focusWindow(windowId)
      } else if (action === 'minimize') {
        state.minimizeWindow(windowId)
      } else {
        state.focusWindow(windowId)
      }
    }

    motion.resetMagnification()
  })

  const handleOpen = () => {
    const state = useWindowManager.getState()
    const windowEntry = getTopAppWindowEntry(Array.from(state.windows.entries()), appId)
    const launchOrigin = getElementLaunchOrigin(
      motion.ref.current,
      launcherBehavior.variant === 'taskbar' ? 'taskbar' : 'dock'
    )
    if (!windowEntry) {
      state.launchApp(appId, {}, { launchOrigin })
    } else {
      const [windowId, window] = windowEntry
      if (window.state === 'minimized') {
        state.restoreWindow(windowId)
      }
      state.focusWindow(windowId)
    }
  }

  const handleMinimize = () => {
    const state = useWindowManager.getState()
    const windowEntry = Array.from(state.windows.entries()).find(([, w]) => w.appId === appId)
    if (windowEntry && windowEntry[1].state !== 'minimized') {
      state.minimizeWindow(windowEntry[0])
    }
  }

  const getAppWindows = () => {
    const state = useWindowManager.getState()
    return Array.from(state.windows.values())
      .filter(window => window.appId === appId)
      .sort((a, b) => b.zIndex - a.zIndex)
  }

  const getWindowPreview = (window: ReturnType<typeof getAppWindows>[number]) => {
    const state = useWindowManager.getState()
    return resolveWindowPreview(state.apps.get(window.appId), window)
  }

  const getRecentDocuments = () => {
    const state = useWindowManager.getState()
    return state.recentDocuments.filter(document => document.appId === appId).slice(0, 5)
  }

  const handleFocusWindow = (windowId: string) => {
    const state = useWindowManager.getState()
    const window = state.windows.get(windowId)
    if (!window) {
      return
    }

    if (window.state === 'minimized') {
      state.restoreWindow(windowId)
    }
    state.focusWindow(windowId)
  }

  const handleOpenRecentDocument = (document: RecentDocumentEntry) => {
    const state = useWindowManager.getState()
    const launchOrigin = getElementLaunchOrigin(
      motion.ref.current,
      launcherBehavior.variant === 'taskbar' ? 'taskbar' : 'dock'
    )
    state.launchApp(document.appId, getRecentDocumentLaunchProps(document), { launchOrigin })
  }

  const handleShowOverview = () => {
    const state = useWindowManager.getState()
    if (!state.isOverviewOpen) {
      state.openOverview()
    }
  }

  const handleTogglePinned = () => {
    const state = useWindowManager.getState()
    state.setAppPinned(appId, !appState?.isPinned)
  }

  const handleQuit = () => {
    const state = useWindowManager.getState()
    for (const [id, w] of state.windows) {
      if (w.appId === appId) {
        state.closeWindow(id)
      }
    }
  }

  if (!appState) return null

  const itemContent = (
    <LauncherItemIconStack
      appId={appId}
      gradient={theme?.gradient}
      iconColor={theme?.iconColor}
      iconName={(typeof appState.icon === 'string' ? appState.icon : 'appWindow') as IconName}
      indicator={
        <DockIndicator
          isFocused={appState.isFocused}
          isMinimized={appState.isMinimized}
          isRunning={appState.isRunning}
        />
      }
      isHoveredMotion={motion.isHoveredMotion}
      isMobile={isMobile}
      isRealistic={iconTheme === 'realistic'}
      label={appState.name}
      launcherBehavior={launcherBehavior}
      presentation={launcherBehavior.iconPresentation}
      suppressTooltip={anyMenuOpen}
    />
  )

  return (
    <DockContextMenu
      appName={appState.name}
      getRecentDocuments={getRecentDocuments}
      getWindowPreview={getWindowPreview}
      getWindows={getAppWindows}
      isMinimized={appState.isMinimized}
      isPinned={appState.isPinned}
      isRunning={appState.isRunning}
      launcherVariant={launcherBehavior.variant}
      onFocusWindow={handleFocusWindow}
      onMinimize={appState.isRunning ? handleMinimize : undefined}
      onOpen={handleOpen}
      onOpenRecentDocument={handleOpenRecentDocument}
      onOptions={
        appId === 'settings' ? () => useWindowManager.getState().launchApp('settings') : undefined
      }
      onQuit={appState.isRunning ? handleQuit : undefined}
      onShowOverview={appState.isRunning ? handleShowOverview : undefined}
      onTogglePinned={handleTogglePinned}
    >
      {() => (
        <LauncherItemButton
          aria-label={appState.name}
          buttonRef={motion.ref}
          data-focused={appState.isFocused ? '' : undefined}
          data-launch-origin-app-id={appId}
          data-launch-origin-source={launcherBehavior.variant === 'taskbar' ? 'taskbar' : 'dock'}
          data-launcher-item-grouping={launcherBehavior.itemGrouping}
          data-launcher-variant={launcherBehavior.variant}
          data-minimized={appState.isMinimized ? '' : undefined}
          data-pinned={appState.isPinned ? '' : undefined}
          data-running={appState.isRunning ? '' : undefined}
          data-slot="os-launcher-item"
          disableMotion={motion.disableMotion}
          fixedSize={motion.restingSize}
          isHoveredMotion={motion.isHoveredMotion}
          motionSize={motion.size}
          onClick={handleClick}
          onInteractionStart={prefetchApp}
          onPointerDown={prefetchApp}
          tabIndex={0}
        >
          {itemContent}
        </LauncherItemButton>
      )}
    </DockContextMenu>
  )
}

export const DockItem = memo(DockItemComponent)
