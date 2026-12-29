/**
 * Window Manager Persistence
 * localStorage save/load for window position, size, and state
 */

import { createOs63Storage } from '../../../../core/storage'
import { isMobileViewport, readWindowConstraintArea } from '../../../core/constants/layout'
import type { Position, Size, Window, WindowState } from '../../../core/types'

interface PersistedWindowState {
  appId: string
  metadata?: {
    restorePosition?: Position
    restoreSize?: Size
  }
  position: Position
  size: Size
  state: WindowState
}

const storage = createOs63Storage<Record<string, PersistedWindowState>>('window-positions', {
  version: 1,
  legacyKeys: ['atom63-os-window-positions'],
})

/** Remember where an app's window is, and where it goes back to from maximized or snapped. */
export function saveWindowState({ appId, metadata, position, size, state }: Window): void {
  const restorePosition = metadata.restorePosition as Position | undefined
  const restoreSize = metadata.restoreSize as Size | undefined

  storage.write({
    ...storage.read(),
    [appId]: {
      appId,
      position,
      size,
      state,
      metadata: restorePosition || restoreSize ? { restorePosition, restoreSize } : undefined,
    },
  })
}

/** Where the app's window was, or null when that place is no longer on screen. */
export function loadWindowState(appId: string): PersistedWindowState | null {
  const state = storage.read()?.[appId]
  if (!state?.position) return null

  // A phone keeps the place for the next larger screen, which fits it in.
  if (isMobileViewport()) return state

  const { x, y } = state.position
  const { width, height } = readWindowConstraintArea()
  return x >= 0 && y >= 0 && x <= width - 100 && y <= height - 100 ? state : null
}

export const clearWindowStates = storage.remove
