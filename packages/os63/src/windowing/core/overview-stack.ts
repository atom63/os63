import { OS_Z_LAYERS } from '@atom63/styles/os/z-layers'

/**
 * The windows of the overview stand over everything on the desktop. What closes it lies right under
 * the Dock or the taskbar, which stays in reach.
 */
export const OVERVIEW_Z_INDEX = {
  backdrop: OS_Z_LAYERS.dock - 1,
  label: OS_Z_LAYERS.overviewLabel,
  windowBase: OS_Z_LAYERS.overviewWindow,
} as const
