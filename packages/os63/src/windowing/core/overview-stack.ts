import { OS_Z_LAYERS } from '@atom63/styles/os/z-layers'

/** Z-order for window overview — above the dock (`--z-layer-dock`: 900). */
export const OVERVIEW_Z_INDEX = {
  backdrop: OS_Z_LAYERS.overviewBackdrop,
  label: OS_Z_LAYERS.overviewLabel,
  windowBase: OS_Z_LAYERS.overviewWindow,
} as const

export function getOverviewWindowZIndex(index: number, total: number, isHovered: boolean): number {
  return OVERVIEW_Z_INDEX.windowBase + (total - index) + (isHovered ? total : 0)
}
