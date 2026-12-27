import { SIDEBAR_OVERLAY_BREAKPOINT } from '@atom63/os63/windowing/constants'

/** Default docked width of the source panel (matches the previous fixed width). */
export const SOURCE_SIDEBAR_DEFAULT_WIDTH = 400

/**
 * Width-store key for a window's source panel. Suffixed with `:source` so it
 * never collides with an app-owned sidebar width on the same windowId (e.g. the
 * slides thumbnail sidebar).
 */
export function sourceWidthKey(windowId: string): string {
  return `${windowId}:source`
}

/** The panel overlays (slide-over) when the host container is narrower than the breakpoint. */
export function isOverlayWidth(containerWidth: number): boolean {
  return containerWidth < SIDEBAR_OVERLAY_BREAKPOINT
}
