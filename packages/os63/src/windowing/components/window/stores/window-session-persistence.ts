import { createOs63Storage } from '../../../../core/storage'
import type {
  AppDefinition,
  Position,
  SerializableLaunchProps,
  Size,
  Window,
  WindowState,
} from '../../../core/types'
import { getStateBeforeMinimize, isWindowHidden } from '../../../core/window-behavior'
import { getCurrentAppId } from './renamed-apps'
import type { WindowDrawerScope } from './window-drawer-store'
import type { WindowManagerState } from './window-manager'

const SESSION_VERSION = 1
const SAVE_DEBOUNCE_MS = 120

interface PersistedWindowSnapshot {
  appId: string
  id: string
  metadata?: {
    isHidden?: boolean
    restorePosition?: Position
    restoreSize?: Size
    snapDirection?: string
    stateBeforeMinimize?: WindowState
  }
  position: Position
  props: SerializableLaunchProps
  size: Size
  state: WindowState
  title: string
  zIndex: number
}

export interface PersistedDesktopSession {
  drawerScopes: Array<{ drawerId: string; scope: WindowDrawerScope }>
  focusedWindowId: string | null
}

export interface PersistedWindowSession {
  desktop: PersistedDesktopSession
  savedAt: string
  version: typeof SESSION_VERSION
  windows: PersistedWindowSnapshot[]
}

const storage = createOs63Storage<PersistedWindowSession>('window-session', {
  version: SESSION_VERSION,
  legacyKeys: ['os63-window-session-v1'],
})

let saveTimeoutId: ReturnType<typeof setTimeout> | undefined

function cloneSerializableLaunchProps(
  props: Record<string, unknown>
): SerializableLaunchProps | null {
  try {
    const cloned = JSON.parse(JSON.stringify(props)) as unknown
    if (!cloned || typeof cloned !== 'object' || Array.isArray(cloned)) {
      return null
    }

    return cloned as SerializableLaunchProps
  } catch {
    return null
  }
}

function getWindowSessionProps(
  app: AppDefinition | undefined,
  win: Window
): SerializableLaunchProps | null {
  if (!app?.session?.restore) {
    return null
  }

  const props =
    win.metadata.appProps && typeof win.metadata.appProps === 'object'
      ? (win.metadata.appProps as Record<string, unknown>)
      : {}

  return app.session.getLaunchProps?.(props) ?? cloneSerializableLaunchProps(props)
}

function getWindowSessionMetadata(win: Window): PersistedWindowSnapshot['metadata'] | undefined {
  const metadata: PersistedWindowSnapshot['metadata'] = {}

  if (win.metadata.restorePosition) {
    metadata.restorePosition = win.metadata.restorePosition as Position
  }

  if (win.metadata.restoreSize) {
    metadata.restoreSize = win.metadata.restoreSize as Size
  }

  if (typeof win.metadata.snapDirection === 'string') {
    metadata.snapDirection = win.metadata.snapDirection
  }

  if (win.state === 'minimized') {
    metadata.stateBeforeMinimize = getStateBeforeMinimize(win)
    if (isWindowHidden(win)) metadata.isHidden = true
  }

  return Object.keys(metadata).length > 0 ? metadata : undefined
}

function createWindowSession(
  state: WindowManagerState,
  desktop: PersistedDesktopSession
): PersistedWindowSession {
  const windows: PersistedWindowSnapshot[] = []

  for (const win of state.windows.values()) {
    const app = state.apps.get(win.appId)
    const props = getWindowSessionProps(app, win)
    if (!props) {
      continue
    }

    windows.push({
      id: win.id,
      appId: win.appId,
      title: win.title,
      position: win.position,
      size: win.size,
      state: win.state,
      zIndex: win.zIndex,
      props,
      metadata: getWindowSessionMetadata(win),
    })
  }

  return {
    version: SESSION_VERSION,
    savedAt: new Date().toISOString(),
    desktop,
    windows: windows.sort((a, b) => a.zIndex - b.zIndex),
  }
}

export function loadWindowSession(): PersistedWindowSession | null {
  const session = storage.read()
  if (session?.version !== SESSION_VERSION || !Array.isArray(session.windows)) return null
  return {
    ...session,
    windows: session.windows.map(win => ({ ...win, appId: getCurrentAppId(win.appId) })),
  }
}

export function queueWindowSessionSave(
  state: WindowManagerState,
  desktop: PersistedDesktopSession
): void {
  clearTimeout(saveTimeoutId)
  const session = createWindowSession(state, desktop)
  saveTimeoutId = setTimeout(() => storage.write(session), SAVE_DEBOUNCE_MS)
}

export const clearWindowSession = storage.remove

export function updateWindowSessionDrawers(
  drawerScopes: PersistedDesktopSession['drawerScopes']
): void {
  const session = loadWindowSession()
  storage.write({
    version: SESSION_VERSION,
    savedAt: new Date().toISOString(),
    desktop: { focusedWindowId: session?.desktop.focusedWindowId ?? null, drawerScopes },
    windows: session?.windows ?? [],
  })
}
