import { useMemo } from 'react'
import { useShallow } from 'zustand/shallow'
import { useOs63 } from '../../provider'
import { useShellSession } from '../../stores/shell-session-store'
import {
  useAppWindowRows,
  useFocusedWindowId,
  useFocusedWindowMenus,
  useIsMobile,
  useRecentApps,
  useRecentDocuments,
  useWindowManager,
} from '../../windowing'
import { isWindowHidden } from '../../windowing/core/window-behavior'
import { useDesktopMenus } from '../desktop/use-desktop-menus'
import { getAppMenu, getSystemMenu, getWindowMenu } from './menu-bar-menus'

export function useSystemMenu() {
  const lock = useShellSession(state => state.lock)
  const reboot = useShellSession(state => state.reboot)
  const recentApps = useRecentApps()
  const recentDocuments = useRecentDocuments()
  return useMemo(
    () => getSystemMenu({ lock, recentApps, recentDocuments, restart: reboot }),
    [lock, reboot, recentApps, recentDocuments]
  )
}

/** The app in front, or the desktop's own app: its menu, then its commands. */
export function useAppMenus() {
  const { desktopAppId } = useOs63()
  const windowId = useFocusedWindowId()
  const app = useWindowManager(state =>
    state.apps.get(state.windows.get(state.focusedWindowId ?? '')?.appId ?? desktopAppId ?? '')
  )
  const appId = app?.id
  const windowInFront = useWindowManager(
    useShallow(state => {
      const window = state.windows.get(state.focusedWindowId ?? '')
      if (!window) return null
      const { id, isMaximizable, isMinimizable, state: windowState } = window
      return { id, isMaximizable, isMinimizable, state: windowState }
    })
  )
  const visibility = useWindowManager(
    useShallow(state => {
      const windows = [...state.windows.values()]
      const shown = windows.filter(window => window.state !== 'minimized')
      return {
        hasHiddenWindows: windows.some(isWindowHidden),
        hasOtherVisibleApps: shown.some(window => window.appId !== appId),
        isVisible: shown.some(window => window.appId === appId),
      }
    })
  )
  const rows = useAppWindowRows(appId)
  const isPhone = useIsMobile()
  const windowMenus = useFocusedWindowMenus()
  const desktopMenus = useDesktopMenus()
  const ownMenus = windowId === null ? desktopMenus : windowMenus

  return useMemo(() => {
    if (!app) return null
    return {
      appMenu: getAppMenu({
        ...visibility,
        appId: app.id,
        appName: app.name,
        isDesktopApp: app.id === desktopAppId,
        windowIds: rows.map(({ id }) => id),
      }),
      appName: app.name,
      menus: [...ownMenus, getWindowMenu(windowInFront, rows, isPhone)],
    }
  }, [app, desktopAppId, isPhone, ownMenus, rows, visibility, windowInFront])
}
