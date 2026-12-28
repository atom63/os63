/**
 * Memoized selectors for window manager state
 * Reduces unnecessary re-renders by caching derived state
 */

import { useMemo, useRef } from 'react'
import { useShallow } from 'zustand/shallow'
import { shouldMountWindow } from '../../../core/mount-policy'
import { isWindowHidden } from '../../../core/window-behavior'
import { resolveWindowPreview } from '../../../core/window-preview'
import type { RecentAppEntry, RecentDocumentEntry, Window, WindowMenus } from '../../../core/types'
import { useWindowManager, type WindowManagerState } from './window-manager'

export interface LauncherAppState {
  icon: RecentAppEntry['icon']
  isFocused: boolean
  isMinimized: boolean
  isPinned: boolean
  isRunning: boolean
  name: string
  prefetch?: () => void
  windowId: string | null
}

function getTopAppWindow(windows: Map<string, Window>, appId: string): Window | undefined {
  let topWindow: Window | undefined
  for (const window of windows.values()) {
    if (window.appId !== appId) {
      continue
    }

    if (!topWindow || window.zIndex > topWindow.zIndex) {
      topWindow = window
    }
  }
  return topWindow
}

function getLauncherAppIdsSnapshot(
  state: WindowManagerState,
  kind: 'pinned' | 'floating'
): string[] {
  if (kind === 'pinned') {
    const ids: string[] = []
    for (const app of state.apps.values()) {
      if (app.isPinned) {
        ids.push(app.id)
      }
    }
    return ids
  }

  const ids: string[] = []
  const seenApps = new Set<string>()
  for (const window of state.windows.values()) {
    if (seenApps.has(window.appId)) {
      continue
    }

    const app = state.apps.get(window.appId)
    if (app && !app.isPinned) {
      ids.push(app.id)
      seenApps.add(window.appId)
    }
  }
  return ids
}

/** A derived list that keeps its reference until the text describing it changes. */
function useStableList<T>(
  select: (state: WindowManagerState) => T[],
  describe: (item: T) => string
): T[] {
  const previousRef = useRef<{ list: T[]; description: string }>({ list: [], description: '' })

  return useWindowManager(state => {
    const list = select(state)
    const description = list.map(describe).join('|')
    if (description !== previousRef.current.description) {
      previousRef.current = { list, description }
    }
    return previousRef.current.list
  })
}

export function useLauncherAppIds(kind: 'pinned' | 'floating'): string[] {
  return useStableList(
    state => getLauncherAppIdsSnapshot(state, kind),
    id => id
  )
}

/** The minimized windows, the one that was minimized last at the end. */
export function useMinimizedWindowIds(): string[] {
  const orderRef = useRef<string[]>([])
  const ids = useStableList(
    state =>
      Array.from(state.windows.values())
        .filter(window => window.state === 'minimized' && !isWindowHidden(window))
        .map(window => window.id),
    id => id
  )
  return useMemo(() => {
    const stayed = orderRef.current.filter(id => ids.includes(id))
    orderRef.current = [...stayed, ...ids.filter(id => !stayed.includes(id))]
    return orderRef.current
  }, [ids])
}

export function useLauncherAppState(appId: string): LauncherAppState | null {
  return useWindowManager(
    useShallow(state => {
      const app = state.apps.get(appId)
      if (!app) {
        return null
      }

      const topWindow = getTopAppWindow(state.windows, appId)
      const windowId = topWindow?.id ?? null
      const windowState = topWindow?.state ?? 'none'

      return {
        name: app.name,
        icon: app.icon,
        prefetch: app.prefetch,
        isPinned: app.isPinned ?? false,
        isRunning: windowId !== null,
        isMinimized: windowState === 'minimized',
        isFocused: windowId !== null && windowId === state.focusedWindowId,
        windowId,
      }
    })
  )
}

/**
 * Returns visible windows with stable array reference.
 * Only returns a new array when window list/order changes.
 * Position/size changes go directly to WindowFrame via window prop.
 */
export function useVisibleWindows(): Window[] {
  return useStableList(
    // Ordered by id, not zIndex: zIndex is an inline style on each window, so a
    // focus change must not reorder the DOM and re-animate AnimatePresence.
    state =>
      Array.from(state.windows.values())
        .filter(w => shouldMountWindow(w))
        .sort((a, b) => a.id.localeCompare(b.id)),
    w => `${w.id}:${w.state}`
  )
}

const NO_MENUS: WindowMenus = []

/** The commands of the window in front, or none. */
export function useFocusedWindowMenus(): WindowMenus {
  return useWindowManager(
    state => state.windows.get(state.focusedWindowId ?? '')?.menus ?? NO_MENUS
  )
}

export interface AppWindowRow {
  id: string
  isFocused: boolean
  title: string
}

/** An app's windows by name, for the end of its Window menu. */
export function useAppWindowRows(appId: string | undefined): AppWindowRow[] {
  return useStableList(
    state =>
      Array.from(state.windows.values())
        .filter(window => window.appId === appId)
        .map(window => ({
          id: window.id,
          isFocused: window.id === state.focusedWindowId,
          title: resolveWindowPreview(state.apps.get(window.appId), window).title,
        })),
    row => `${row.id}:${row.isFocused}:${row.title}`
  )
}

/** Only the focused window's ID, for minimal re-renders. */
export function useFocusedWindowId(): string | null {
  return useWindowManager(state => state.focusedWindowId)
}

export function useRecentApps(): RecentAppEntry[] {
  return useWindowManager(state => state.recentApps)
}

export function useRecentDocuments(): RecentDocumentEntry[] {
  return useWindowManager(state => state.recentDocuments)
}

const getOverviewWindows = (state: WindowManagerState) =>
  Array.from(state.windows.values())
    .filter(w => shouldMountWindow(w, 'overview'))
    .sort((a, b) => b.zIndex - a.zIndex)

export function useOverviewWindows(): Window[] {
  return useStableList(
    getOverviewWindows,
    w => `${w.id}:${w.state}:${w.zIndex}:${w.title}:${w.size.width}x${w.size.height}`
  )
}

export function useOverviewWindowIds(): string[] {
  return useStableList(
    state => getOverviewWindows(state).map(w => w.id),
    id => id
  )
}
