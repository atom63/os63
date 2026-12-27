import { OS_Z_LAYERS } from '@atom63/styles/os/z-layers'

export const WINDOW_Z_BASE = OS_Z_LAYERS.window
export const WINDOW_Z_CEILING = OS_Z_LAYERS.windowCeiling
export const SNAP_PREVIEW_Z_INDEX = OS_Z_LAYERS.snapPreview

interface WindowLayerEntry {
  id: string
  zIndex: number
}

export function getNextWindowZIndex(current: number): number {
  if (current >= WINDOW_Z_CEILING) {
    return WINDOW_Z_BASE + 1
  }

  return Math.max(current + 1, WINDOW_Z_BASE + 1)
}

export function compactWindowZIndexes<T extends WindowLayerEntry>(windows: T[]): T[] {
  return [...windows]
    .sort((a, b) => a.zIndex - b.zIndex)
    .map((window, index) => ({
      ...window,
      zIndex: WINDOW_Z_BASE + index + 1,
    }))
}
