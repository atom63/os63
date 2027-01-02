import { castDraft, type Draft, enableMapSet } from 'immer'
import type { StoreApi, UseBoundStore } from 'zustand'
import { create } from 'zustand'
import { immer } from 'zustand/middleware/immer'
import { readWindowConstraintArea } from '../../../core/constants/layout'
import { getMinimizeTarget, getRestoreOrigin } from '../../../core/dock-flight'
import { getAppLaunchOrigin } from '../../../core/launch-origin'
import type {
  AppDefinition,
  LaunchAppOptions,
  Position,
  RecentAppEntry,
  RecentDocumentEntry,
  RecentDocumentKind,
  Size,
  Window,
  WindowConfig,
  WindowMenus,
} from '../../../core/types'
import {
  calculateSnapBounds,
  clampWindowDragPosition,
  getStateBeforeMinimize,
  isWindowHidden,
  type SnapDirection,
} from '../../../core/window-behavior'
import {
  compactWindowZIndexes,
  getNextWindowZIndex,
  WINDOW_Z_BASE,
  WINDOW_Z_CEILING,
} from '../../../core/window-layers'
import { resolveAppPreview } from '../../../core/window-preview'
import { startGenie } from '../../../core/genie-store'
import { captureWindowSnapshot, dropWindowSnapshot } from '../../../core/window-snapshot'
import {
  DEFAULT_MAX_SIZE,
  DEFAULT_MIN_SIZE,
  DEFAULT_WINDOW_SIZE,
  getCascadePosition,
  getCenterPosition,
  isMobileViewport,
} from './window-manager-layout'
import { loadWindowState, saveWindowState } from './window-manager-persistence'
import {
  loadPinnedAppIds,
  loadRecents,
  type RecentAppSnapshot,
  savePinnedAppIds,
  saveRecents,
} from './window-manager-recents'
import { useWindowScrollStore } from './window-scroll-store'
import {
  loadWindowSession,
  type PersistedDesktopSession,
  queueWindowSessionSave,
} from './window-session-persistence'

// Enable MapSet support in Immer for Map usage in state
enableMapSet()

export interface WindowManagerState {
  // App registry
  apps: Map<string, AppDefinition>
  focusedWindowId: string | null
  hasRestoredWindowSession: boolean
  isOverviewOpen: boolean
  /** The overview shows the windows of this app alone, or all when it is null. */
  overviewAppId: string | null
  nextZIndex: number
  recentApps: RecentAppEntry[]
  recentDocuments: RecentDocumentEntry[]
  recentAppSnapshots: RecentAppSnapshot[]
  /** What windows show now, by window id, where that is no longer what they were opened with. */
  shownDocuments: Map<string, string>
  // State
  windows: Map<string, Window>
}

interface WindowManagerActions {
  adjustWindowsToViewport: () => void
  /** Gives windows the state they had before, by id. One that was not there then is closed. */
  putWindowsBack: (windows: ReadonlyMap<string, Window | undefined>) => void
  /** Move free-floating windows vertically, e.g. to hold their place on screen
   *  when the shell chrome above the window stage changes height. */
  offsetWindows: (deltaY: number) => void

  // Utility
  closeAllWindows: () => void
  closeWindow: (windowId: string) => void
  /** Puts the desktop in front: every window stays open, and none has the keyboard. */
  focusDesktop: () => void
  focusWindow: (windowId: string) => void
  getAllApps: () => AppDefinition[]
  getApp: (appId: string) => AppDefinition | undefined
  getRecentDocuments: () => RecentDocumentEntry[]

  // Getters
  getWindow: (windowId: string) => Window | undefined
  getWindows: () => Window[]
  closeOverview: () => void

  // App launching
  launchApp: (
    appId: string,
    props?: Record<string, unknown>,
    options?: LaunchAppOptions
  ) => Window | null
  maximizeWindow: (windowId: string) => void
  minimizeWindow: (windowId: string) => void
  moveWindow: (windowId: string, position: Position) => void
  /** With an app, only its windows. */
  openOverview: (appId?: string) => void

  // Window management
  openWindow: (config: WindowConfig) => Window
  // App registry
  registerApp: (app: AppDefinition) => void

  /** Centres a window that has a size of its own. */
  centerWindow: (windowId: string) => void
  clearRecentItems: () => void
  /** Puts an app's windows away without a place in the Dock, until the app is opened again. */
  hideApp: (appId: string) => void
  hideOtherApps: (appId: string) => void
  showHiddenApps: () => void

  // Window manipulation
  resizeWindow: (windowId: string, size: Size) => void
  restoreWindow: (windowId: string) => void
  restoreWindowSession: () => void
  setAppPinned: (appId: string, isPinned: boolean) => void
  /** Says what a window shows now. Without a document, it is what the window was opened with. */
  setShownDocument: (windowId: string, documentId?: string) => void
  setWindowMenus: (windowId: string, menus: WindowMenus) => void
  selectOverviewWindow: (windowId: string) => void
  snapWindow: (windowId: string, direction: SnapDirection) => void
  toggleMaximize: (windowId: string) => void
  toggleOverview: () => void
}

export type WindowManagerStore = WindowManagerState & WindowManagerActions

const persistedRecents = loadRecents()

const defaultState: WindowManagerState = {
  windows: new Map(),
  focusedWindowId: null,
  hasRestoredWindowSession: false,
  isOverviewOpen: false,
  overviewAppId: null,
  nextZIndex: WINDOW_Z_BASE,
  apps: new Map(),
  recentApps: [],
  recentDocuments: persistedRecents.documents,
  recentAppSnapshots: persistedRecents.apps,
  shownDocuments: new Map(),
}

const MAX_RECENT_APPS = 8
const MAX_RECENT_DOCUMENTS = 12
const persistedPinnedAppIds = loadPinnedAppIds()

function getCurrentPinnedAppIds(state: WindowManagerState): string[] {
  return Array.from(state.apps.values())
    .filter(app => app.isPinned)
    .map(app => app.id)
}

function persistRecents(state: WindowManagerState): void {
  saveRecents(state.recentAppSnapshots, state.recentDocuments)
}

function hydrateRecentApps(state: WindowManagerState): void {
  state.recentApps = state.recentAppSnapshots
    .map(snapshot => {
      const app = state.apps.get(snapshot.appId)
      if (!app) {
        return null
      }

      return {
        appId: app.id,
        name: app.name,
        icon: app.icon,
        lastOpenedAt: snapshot.lastOpenedAt,
      } satisfies RecentAppEntry
    })
    .filter(entry => entry !== null)
    .slice(0, MAX_RECENT_APPS)
}

function getPersistedDesktopSession(state: WindowManagerState): PersistedDesktopSession {
  return {
    focusedWindowId: state.focusedWindowId,
    drawerScopes: loadWindowSession()?.desktop.drawerScopes ?? [],
  }
}

function queueSessionSave(state: WindowManagerState): void {
  queueWindowSessionSave(state, getPersistedDesktopSession(state))
}

/** The window in front of the ones on the desktop, or none. */
function getTopWindowId(state: WindowManagerState, exceptId?: string): string | null {
  const [top] = Array.from(state.windows.values())
    .filter(window => window.state !== 'minimized' && window.id !== exceptId)
    .sort((a, b) => b.zIndex - a.zIndex)
  return top?.id ?? null
}

/** Back from the Dock or from hiding, as it was before, such as filling the screen. */
function revealWindow(window: Draft<Window>): void {
  window.state = getStateBeforeMinimize(window)
  window.metadata.stateBeforeMinimize = undefined
  window.metadata.isHidden = undefined
  // The screen may have another size by now.
  fitWindowToStage(window)
}

function raiseWindow(state: WindowManagerState, window: Window): void {
  compactWindowStackIfNeeded(state)
  window.zIndex = getNextWindowZIndex(state.nextZIndex)
  state.nextZIndex = window.zIndex
}

/** A hidden app comes back with all of its windows, in the order they had. */
function showHiddenWindows(state: WindowManagerState, appId: string): void {
  const hidden = [...state.windows.values()]
    .filter(window => window.appId === appId && isWindowHidden(window))
    .sort((a, b) => a.zIndex - b.zIndex)
  for (const window of hidden) {
    revealWindow(castDraft(window))
    raiseWindow(state, window)
  }
}

/** Hidden windows are away like minimized ones; only the Dock tells them apart. */
function hideWindows(state: WindowManagerState, isAway: (window: Window) => boolean): void {
  for (const window of state.windows.values()) {
    if (window.state === 'minimized' || !isAway(window)) continue
    window.metadata.stateBeforeMinimize = window.state
    window.metadata.isHidden = true
    window.launchOrigin = undefined
    window.state = 'minimized'
    saveWindowState(window)
  }
  const focused = state.windows.get(state.focusedWindowId ?? '')
  if (focused?.state === 'minimized') state.focusedWindowId = getTopWindowId(state)
}

/** A size saved before the app's own limits changed comes back inside the new ones. */
function fitSavedSize({ size, state }: Pick<Window, 'size' | 'state'>, min: Size, max: Size): Size {
  // Maximized and snapped windows take the size of the screen.
  if (state !== 'normal') return size
  return {
    height: Math.max(min.height, Math.min(size.height, max.height)),
    width: Math.max(min.width, Math.min(size.width, max.width)),
  }
}

function compactWindowStackIfNeeded(state: WindowManagerState): void {
  if (state.nextZIndex < WINDOW_Z_CEILING) {
    return
  }

  const compacted = compactWindowZIndexes(Array.from(state.windows.values()))
  for (const window of compacted) {
    const stateWindow = state.windows.get(window.id)
    if (stateWindow) {
      stateWindow.zIndex = window.zIndex
    }
  }

  state.nextZIndex = WINDOW_Z_BASE + compacted.length
}

function getDocumentKind(
  appId: string,
  props: Record<string, unknown>
): RecentDocumentKind | undefined {
  if (appId !== 'preview') return undefined
  if (typeof props.markdownUrl === 'string') return 'markdown'
  return typeof props.src === 'string' ? 'document' : 'image'
}

function recordRecentApp(state: WindowManagerState, app: AppDefinition): void {
  const entry: RecentAppEntry = {
    appId: app.id,
    name: app.name,
    icon: app.icon,
    lastOpenedAt: new Date(),
  }

  state.recentApps = [entry, ...state.recentApps.filter(recent => recent.appId !== app.id)].slice(
    0,
    MAX_RECENT_APPS
  )
  state.recentAppSnapshots = [
    { appId: app.id, lastOpenedAt: entry.lastOpenedAt },
    ...state.recentAppSnapshots.filter(recent => recent.appId !== app.id),
  ].slice(0, MAX_RECENT_APPS)
  persistRecents(state)
}

function getPrimaryDocumentUrl(appId: string, props: Record<string, unknown>): string | undefined {
  if (appId === 'preview') {
    const images = props.images
    if (Array.isArray(images)) {
      const firstImage = images[0]
      if (typeof firstImage === 'string') {
        return firstImage
      }
      if (
        firstImage &&
        typeof firstImage === 'object' &&
        'src' in firstImage &&
        typeof firstImage.src === 'string'
      ) {
        return firstImage.src
      }
    }
  }

  if (appId === 'preview' && typeof props.markdownUrl === 'string') {
    return props.markdownUrl
  }

  if (typeof props.src === 'string') {
    return props.src
  }

  return undefined
}

/** The window that already shows what a launch asks for: any of the app's, when it asks for no more. */
function findOpenWindow(
  { shownDocuments, windows }: WindowManagerState,
  app: AppDefinition,
  props: Record<string, unknown>
): Window | undefined {
  const fromTheFront = [...windows.values()]
    .filter(window => window.appId === app.id)
    .sort((a, b) => b.zIndex - a.zIndex)
  if (Object.keys(props).length === 0) return fromTheFront[0]

  const getDocumentId = (from: Record<string, unknown>) =>
    app.getDocumentId?.(from) ?? getPrimaryDocumentUrl(app.id, from)
  const documentId = getDocumentId(props)
  if (documentId === undefined) return undefined
  return fromTheFront.find(({ id, metadata }) => {
    const openedWith = (metadata.appProps ?? {}) as Record<string, unknown>
    return (shownDocuments.get(id) ?? getDocumentId(openedWith)) === documentId
  })
}

function recordRecentDocument(
  state: WindowManagerState,
  appId: string,
  props: Record<string, unknown>
): void {
  const kind = getDocumentKind(appId, props)
  if (!kind) {
    return
  }

  const url = getPrimaryDocumentUrl(appId, props)
  if (!url) {
    return
  }

  const title = resolveAppPreview(state.apps.get(appId), props).title || url
  const entry: RecentDocumentEntry = {
    id: `${appId}:${url}`,
    appId,
    kind,
    title,
    url,
    lastOpenedAt: new Date(),
  }

  state.recentDocuments = [
    entry,
    ...state.recentDocuments.filter(recent => recent.id !== entry.id),
  ].slice(0, MAX_RECENT_DOCUMENTS)
  persistRecents(state)
}

/** Keeps a window on the stage: one that fills a region fills it again, another one is moved and shrunk. */
function fitWindowToStage(window: Draft<Window>): void {
  // A phone draws every window edge to edge. Its own place is for a larger screen.
  if (isMobileViewport()) return
  if (window.metadata.isToBeCentered) {
    window.metadata.isToBeCentered = undefined
    if (window.state === 'normal') window.position = getCenterPosition(window.size)
  }
  const { width: desktopWidth, height: desktopHeight } = readWindowConstraintArea()
  if (window.state === 'maximized') {
    // Update maximized windows to fit new viewport
    window.position = { x: 0, y: 0 }
    window.size = { width: desktopWidth, height: desktopHeight }
  } else if (window.state === 'snapped') {
    // Update snapped windows to fit new viewport using stored direction
    const direction =
      (window.metadata.snapDirection as SnapDirection | undefined) ??
      (window.position.x > 0 ? 'right' : 'left')
    Object.assign(window, calculateSnapBounds(direction))
  } else if (window.state === 'normal') {
    // Constrain window size to fit within viewport if it's too large
    const maxWidth = Math.min(window.size.width, desktopWidth)
    const maxHeight = Math.min(window.size.height, desktopHeight)

    if (window.size.width !== maxWidth || window.size.height !== maxHeight) {
      window.size = { width: maxWidth, height: maxHeight }
    }

    const clampedPosition = clampWindowDragPosition(window.position)

    if (window.position.x !== clampedPosition.x || window.position.y !== clampedPosition.y) {
      window.position = clampedPosition
      saveWindowState(window)
    }
  }
}

export const useWindowManager: UseBoundStore<StoreApi<WindowManagerStore>> =
  create<WindowManagerStore>()(
    immer((set, get) => ({
      ...defaultState,

      // App registry
      registerApp: (app: AppDefinition) => {
        set(state => {
          state.apps.set(app.id, {
            ...app,
            isPinned: persistedPinnedAppIds ? persistedPinnedAppIds.includes(app.id) : app.isPinned,
          })
          hydrateRecentApps(state)
        })
      },

      getApp: (appId: string) => {
        return get().apps.get(appId)
      },

      getAllApps: () => {
        return Array.from(get().apps.values())
      },

      openOverview: appId => {
        set(state => {
          state.overviewAppId = appId ?? null
          state.isOverviewOpen = true
        })
      },

      closeOverview: () => {
        set(state => {
          state.isOverviewOpen = false
        })
      },

      toggleOverview: () => {
        set(state => {
          if (!state.isOverviewOpen) state.overviewAppId = null
          state.isOverviewOpen = !state.isOverviewOpen
        })
      },

      selectOverviewWindow: (windowId: string) => {
        get().focusWindow(windowId)
      },

      getRecentDocuments: () => {
        return get().recentDocuments
      },

      // Window management
      openWindow: (config: WindowConfig) => {
        const currentState = get()
        const app = currentState.apps.get(config.appId)

        // Check if app is singleton and already open
        if (app?.isSingleton) {
          const existingWindow = Array.from(currentState.windows.values()).find(
            w => w.appId === config.appId
          )
          if (existingWindow) {
            get().focusWindow(existingWindow.id)
            return existingWindow
          }
        }

        // Generate window ID
        const windowId =
          config.id || `window-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`

        // Try to load persisted state for this app
        const persistedState =
          app?.isPlaceRemembered === false ? null : loadWindowState(config.appId)

        // Determine size (persisted > config > app default > default)
        const minSize = config.minSize || app?.minSize || DEFAULT_MIN_SIZE
        const maxSize = config.maxSize || app?.maxSize || DEFAULT_MAX_SIZE
        const size = persistedState
          ? fitSavedSize(persistedState, minSize, maxSize)
          : config.size || app?.defaultSize || DEFAULT_WINDOW_SIZE

        // Determine position (persisted > config > cascade/center)
        let position: Position
        if (persistedState?.position) {
          position = persistedState.position
        } else if (!config.position || config.position === 'cascade') {
          position = getCascadePosition()
        } else if (config.position === 'center') {
          position = getCenterPosition(size)
        } else {
          position = config.position
        }

        // Determine state (persisted > config > normal)
        const windowState =
          (persistedState?.state !== 'minimized' ? persistedState?.state : undefined) ||
          config.state ||
          'normal'

        // Create window
        const window: Window = {
          id: windowId,
          appId: config.appId,
          title: config.title,
          position,
          size,
          minSize,
          maxSize,
          state: windowState,
          zIndex: WINDOW_Z_BASE,
          isResizable: config.isResizable ?? true,
          isDraggable: config.isDraggable ?? true,
          isClosable: config.isClosable ?? true,
          isMinimizable: config.isMinimizable ?? true,
          isMaximizable: config.isMaximizable ?? true,
          launchOrigin: config.launchOrigin,
          content: config.content,
          metadata: {
            ...config.metadata,
            ...persistedState?.metadata,
            // The middle of a phone is not the middle of the screen it may show on next.
            isToBeCentered:
              (!persistedState && config.position === 'center' && isMobileViewport()) || undefined,
          },
          menus: config.menus || [],
          mountPolicy: config.mountPolicy ?? app?.mountPolicy ?? 'unmount-minimized',
        }

        set(state => {
          showHiddenWindows(state, config.appId)
          compactWindowStackIfNeeded(state)
          window.zIndex = getNextWindowZIndex(state.nextZIndex)
          state.windows.set(windowId, castDraft(window))
          state.focusedWindowId = windowId
          state.isOverviewOpen = false
          state.nextZIndex = window.zIndex
          if (app) {
            recordRecentApp(state, app)
            const props = config.metadata?.appProps
            if (props && typeof props === 'object') {
              recordRecentDocument(state, config.appId, props as Record<string, unknown>)
            }
          }
        })

        queueSessionSave(get())
        return window
      },

      closeWindow: (windowId: string) => {
        dropWindowSnapshot(windowId)
        set(state => {
          state.windows.delete(windowId)

          // Update focused window
          if (state.focusedWindowId === windowId) {
            state.focusedWindowId = getTopWindowId(state)
          }
        })

        // Clear scroll position for this window
        useWindowScrollStore.getState().clearScrollPosition(windowId)
        queueSessionSave(get())
      },

      putWindowsBack: windows => {
        for (const [id, before] of windows) {
          if (!before) get().closeWindow(id)
        }
        set(state => {
          for (const before of windows.values()) {
            if (!before) continue
            state.windows.set(before.id, castDraft(before))
            state.nextZIndex = Math.max(state.nextZIndex, before.zIndex)
          }
          state.focusedWindowId = getTopWindowId(state)
        })
        for (const before of windows.values()) {
          if (before) saveWindowState(before)
        }
        queueSessionSave(get())
      },

      focusDesktop: () => {
        if (get().focusedWindowId === null) return
        set(state => {
          state.focusedWindowId = null
        })
        queueSessionSave(get())
      },

      focusWindow: (windowId: string) => {
        const current = get().windows.get(windowId)
        const isInDock = current?.state === 'minimized' && !isWindowHidden(current)
        const origin = isInDock ? getRestoreOrigin(current) : undefined
        if (isInDock) startGenie(current, origin, 'window')

        set(state => {
          const window = state.windows.get(windowId)
          if (!window) return

          showHiddenWindows(state, window.appId)
          if (window.state === 'minimized') {
            revealWindow(window)
            window.launchOrigin = origin
          }

          raiseWindow(state, window)
          state.focusedWindowId = windowId
          // A window that comes to the front would stay unseen behind the overview.
          state.isOverviewOpen = false

          const app = state.apps.get(window.appId)
          if (app) {
            recordRecentApp(state, app)
          }
        })
        if (current?.state === 'minimized') dropWindowSnapshot(windowId)
        queueSessionSave(get())
      },

      minimizeWindow: (windowId: string) => {
        const current = get().windows.get(windowId)
        if (!current || current.state === 'minimized') return
        // Both read the page as it is before the window leaves it.
        const target = getMinimizeTarget(current)
        if (target) captureWindowSnapshot(windowId)
        startGenie(current, target, 'dock')

        set(state => {
          const window = state.windows.get(windowId)
          if (!window) return

          window.metadata.stateBeforeMinimize = window.state
          window.launchOrigin = target
          window.state = 'minimized'

          saveWindowState(window)

          // Focus next window
          if (state.focusedWindowId === windowId) {
            state.focusedWindowId = getTopWindowId(state, windowId)
          }
        })
        queueSessionSave(get())
      },

      hideApp: (appId: string) => {
        set(state => hideWindows(state, window => window.appId === appId))
        queueSessionSave(get())
      },

      hideOtherApps: (appId: string) => {
        set(state => hideWindows(state, window => window.appId !== appId))
        queueSessionSave(get())
      },

      showHiddenApps: () => {
        set(state => {
          for (const window of state.windows.values()) {
            if (isWindowHidden(window)) revealWindow(window)
          }
          state.focusedWindowId ??= getTopWindowId(state)
          // The window in front stays there.
          const focused = state.windows.get(state.focusedWindowId ?? '')
          if (focused) raiseWindow(state, focused)
        })
        queueSessionSave(get())
      },

      centerWindow: (windowId: string) => {
        const window = get().windows.get(windowId)
        if (window?.state === 'normal') get().moveWindow(windowId, getCenterPosition(window.size))
      },

      clearRecentItems: () => {
        set(state => {
          state.recentApps = []
          state.recentAppSnapshots = []
          state.recentDocuments = []
        })
        saveRecents([], [])
      },

      maximizeWindow: (windowId: string) => {
        set(state => {
          const window = state.windows.get(windowId)
          if (!window) return

          // Fixed-size utility windows (isMaximizable: false) must never enter
          // the maximized state, regardless of which path triggers it.
          if (!window.isMaximizable) {
            return
          }

          // Store current position/size for restore
          if (window.state === 'normal') {
            window.metadata.restorePosition = { ...window.position }
            window.metadata.restoreSize = { ...window.size }
          }

          // Calculate desktop area dimensions
          // The desktop area is the main container (flex-1) between title bar and dock
          const { width: desktopWidth, height: desktopHeight } = readWindowConstraintArea()

          window.state = 'maximized'
          window.position = { x: 0, y: 0 }
          window.size = { width: desktopWidth, height: desktopHeight }

          saveWindowState(window)
        })
        queueSessionSave(get())
      },

      toggleMaximize: (windowId: string) => {
        const window = get().windows.get(windowId)
        if (!window) {
          return
        }

        if (window.state === 'maximized' || window.state === 'snapped') {
          get().restoreWindow(windowId)
        } else {
          get().maximizeWindow(windowId)
        }
      },

      restoreWindow: (windowId: string) => {
        set(state => {
          const window = state.windows.get(windowId)
          if (!window) return

          // Extract values from Immer proxies BEFORE they're revoked
          const restorePos = window.metadata.restorePosition
            ? { ...(window.metadata.restorePosition as Position) }
            : null
          const restoreSize = window.metadata.restoreSize
            ? { ...(window.metadata.restoreSize as Size) }
            : null

          // Restore from metadata if available
          if (restorePos) {
            window.position = restorePos
          }

          if (restoreSize) {
            window.size = restoreSize
          }

          // Clear metadata
          window.metadata.restorePosition = undefined
          window.metadata.restoreSize = undefined
          window.metadata.snapDirection = undefined

          window.state = 'normal'

          // Save to localStorage (metadata cleared after restore)
          saveWindowState(window)
        })
        queueSessionSave(get())
      },

      snapWindow: (windowId: string, direction: SnapDirection) => {
        set(state => {
          const window = state.windows.get(windowId)
          if (!window) return

          // Snapping tiles/resizes the window to a screen region. Fixed-size,
          // non-maximizable utility windows (Calculator, About) opt out of it.
          if (!window.isMaximizable) {
            return
          }

          // Store current position/size for restore if not already snapped/maximized
          if (window.state === 'normal') {
            window.metadata.restorePosition = { ...window.position }
            window.metadata.restoreSize = { ...window.size }
          }

          // Update state to snapped and track direction for viewport adjustment
          window.state = 'snapped'
          window.metadata.snapDirection = direction

          const bounds = calculateSnapBounds(direction)
          window.position = bounds.position
          window.size = bounds.size

          saveWindowState(window)
        })
        queueSessionSave(get())
      },

      resizeWindow: (windowId: string, size: Size) => {
        set(state => {
          const window = state.windows.get(windowId)
          if (!window?.isResizable) {
            return
          }

          // Clamp to min/max size
          window.size = {
            width: Math.max(window.minSize.width, Math.min(size.width, window.maxSize.width)),
            height: Math.max(window.minSize.height, Math.min(size.height, window.maxSize.height)),
          }

          saveWindowState(window)
        })
        queueSessionSave(get())
      },

      moveWindow: (windowId: string, position: Position) => {
        set(state => {
          const window = state.windows.get(windowId)
          if (!window?.isDraggable) {
            return
          }

          window.position = clampWindowDragPosition(position)
          if (window.state === 'snapped') {
            window.state = 'normal'
            window.metadata.snapDirection = undefined
            window.metadata.restorePosition = undefined
            window.metadata.restoreSize = undefined
          }

          saveWindowState(window)
        })
        queueSessionSave(get())
      },

      setAppPinned: (appId: string, isPinned: boolean) => {
        set(state => {
          const app = state.apps.get(appId)
          if (!app) {
            return
          }

          app.isPinned = isPinned
          // A pin of an app that is not registered now waits for the app to come back.
          const awayPins = (loadPinnedAppIds() ?? []).filter(id => !state.apps.has(id))
          savePinnedAppIds([...getCurrentPinnedAppIds(state), ...awayPins])
        })
      },

      setShownDocument: (windowId: string, documentId?: string) => {
        if (get().shownDocuments.get(windowId) === documentId) return
        set(state => {
          if (documentId === undefined) state.shownDocuments.delete(windowId)
          else state.shownDocuments.set(windowId, documentId)
        })
      },

      setWindowMenus: (windowId: string, menus: WindowMenus) => {
        set(state => {
          const window = state.windows.get(windowId)
          if (!window) return

          window.menus = castDraft(menus)
        })
      },

      // Getters
      getWindow: (windowId: string) => {
        return get().windows.get(windowId)
      },

      getWindows: () => {
        return Array.from(get().windows.values())
      },

      // App launching
      launchApp: (
        appId: string,
        props: Record<string, unknown> = {},
        options: LaunchAppOptions = {}
      ) => {
        const app = get().getApp(appId)
        if (!app) {
          return null
        }

        const existingWindow = options.isNewWindow ? undefined : findOpenWindow(get(), app, props)

        // If found, focus the existing window instead of creating a new one
        if (existingWindow) {
          set(state => {
            recordRecentDocument(state, appId, props)
          })
          get().focusWindow(existingWindow.id)
          return existingWindow
        }

        // Generate window ID first
        const windowId = `window-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
        const windowTitle = resolveAppPreview(app, props).title

        return get().openWindow({
          id: windowId,
          appId,
          title: windowTitle,
          size: app.defaultSize,
          position: app.defaultPosition,
          minSize: app.minSize,
          maxSize: app.maxSize,
          isClosable: app.isClosable,
          isDraggable: app.isDraggable,
          isMaximizable: app.isMaximizable,
          isMinimizable: app.isMinimizable,
          isResizable: app.isResizable,
          launchOrigin: options.launchOrigin ?? getAppLaunchOrigin(appId),
          metadata: {
            appProps: props, // Store props for duplicate detection
          },
        })
      },

      restoreWindowSession: () => {
        const currentState = get()
        if (currentState.hasRestoredWindowSession || currentState.windows.size > 0) {
          set(state => {
            state.hasRestoredWindowSession = true
          })
          return
        }

        const session = loadWindowSession()
        if (!session || session.windows.length === 0) {
          set(state => {
            state.hasRestoredWindowSession = true
          })
          return
        }

        const restoredWindows: Window[] = []

        for (const snapshot of session.windows) {
          const app = currentState.apps.get(snapshot.appId)
          if (!app?.session?.restore) {
            continue
          }

          const minSize = app.minSize || DEFAULT_MIN_SIZE
          const maxSize = app.maxSize || DEFAULT_MAX_SIZE
          const size = fitSavedSize(snapshot, minSize, maxSize)
          const position = clampWindowDragPosition(snapshot.position)
          const preview = resolveAppPreview(app, snapshot.props)

          restoredWindows.push({
            id: snapshot.id,
            appId: snapshot.appId,
            title: preview.title || snapshot.title || app.name,
            position,
            size,
            minSize,
            maxSize,
            state: snapshot.state,
            zIndex: snapshot.zIndex,
            isResizable: app.isResizable ?? true,
            isDraggable: app.isDraggable ?? true,
            isClosable: app.isClosable ?? true,
            isMinimizable: app.isMinimizable ?? true,
            isMaximizable: app.isMaximizable ?? true,
            metadata: {
              ...snapshot.metadata,
              appProps: snapshot.props,
              isRestored: true,
            },
            menus: [],
            mountPolicy: app.mountPolicy ?? 'unmount-minimized',
          })
        }

        set(state => {
          state.hasRestoredWindowSession = true

          for (const win of restoredWindows) {
            state.windows.set(win.id, castDraft(win))
            state.nextZIndex = Math.max(state.nextZIndex, win.zIndex + 1)
          }

          const focusedWindow = session.desktop.focusedWindowId
            ? state.windows.get(session.desktop.focusedWindowId)
            : undefined

          if (focusedWindow && focusedWindow.state !== 'minimized') {
            state.focusedWindowId = focusedWindow.id
          } else {
            state.focusedWindowId = getTopWindowId(state)
          }
        })
      },

      // Utility
      closeAllWindows: () => {
        set(state => {
          state.windows.clear()
          state.focusedWindowId = null
        })

        // Clear all scroll positions
        useWindowScrollStore.getState().clearAllScrollPositions()
        queueSessionSave(get())
      },

      offsetWindows: deltaY => {
        if (deltaY === 0) return

        set(state => {
          for (const window of state.windows.values()) {
            const restorePosition = window.metadata.restorePosition as Position | undefined
            if (restorePosition) {
              window.metadata.restorePosition = {
                x: restorePosition.x,
                y: Math.max(0, restorePosition.y + deltaY),
              }
            }

            if (window.state === 'normal' || window.state === 'minimized') {
              window.position = {
                x: window.position.x,
                y: Math.max(0, window.position.y + deltaY),
              }
            }
          }
        })
        queueSessionSave(get())
      },

      adjustWindowsToViewport: () => {
        set(state => {
          for (const window of state.windows.values()) fitWindowToStage(window)
        })
      },
    }))
  )
