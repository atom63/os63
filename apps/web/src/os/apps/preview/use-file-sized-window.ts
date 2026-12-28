import { getAppMetadata } from '@/config/apps.metadata'
import { DEFAULT_SIDEBAR_WIDTH, useWindowManager } from '@atom63/os63/windowing/components'
import {
  isMobileViewport,
  readWindowConstraintArea,
  SIDEBAR_OVERLAY_BREAKPOINT,
} from '@atom63/os63/windowing/constants'
import { type RefObject, useLayoutEffect } from 'react'

/** Kept free around the window, so it still reads as one on a desktop. */
const MARGIN = 32

/**
 * Gives a window that has just opened the shape of its file: its own size where there is room, and
 * smaller in proportion where there is not. A window the person has sized stays as it is.
 */
export function useFileSizedWindow(
  windowId: string,
  viewportRef: RefObject<HTMLElement | null>,
  size: { height: number; width: number } | null,
  options: {
    /** Whether the window opens with a column of thumbnails. */
    hasSidebar: boolean
    /** A picture shows whole. Pages scroll, so only their width has to fit. */
    isWhole: boolean
  }
) {
  const { hasSidebar, isWhole } = options
  const width = size?.width
  const height = size?.height
  useLayoutEffect(() => {
    const viewport = viewportRef.current
    const frame = viewport?.closest<HTMLElement>('[data-window-frame]')
    const { moveWindow, resizeWindow, windows } = useWindowManager.getState()
    const win = windows.get(windowId)
    const initial = getAppMetadata('preview')?.defaultSize
    if (!viewport || !frame || !win || !width || !height || isMobileViewport()) return
    // One that came back with the session is where the person left it.
    const isUntouched =
      !win.metadata.isRestored &&
      win.state === 'normal' &&
      win.size.width === initial?.width &&
      win.size.height === initial.height
    if (!isUntouched) return

    const area = readWindowConstraintArea()
    const besides = {
      height: frame.offsetHeight - viewport.clientHeight,
      // The column is not there yet when the first file is.
      width: hasSidebar ? DEFAULT_SIDEBAR_WIDTH : frame.offsetWidth - viewport.clientWidth,
    }
    const room = {
      height: area.height - MARGIN * 2 - besides.height,
      width: area.width - MARGIN * 2 - besides.width,
    }
    const scale = Math.min(1, room.width / width, isWhole ? room.height / height : 1)
    const next = {
      height: Math.round(Math.min(room.height, height * scale) + besides.height),
      width: Math.round(
        // Narrower than this, the thumbnails would cover the file.
        Math.max(width * scale + besides.width, hasSidebar ? SIDEBAR_OVERLAY_BREAKPOINT : 0)
      ),
    }
    resizeWindow(windowId, next)
    // It opened in its place among the other windows, and moves only as far as it has to.
    moveWindow(windowId, {
      x: Math.max(MARGIN, Math.min(win.position.x, area.width - MARGIN - next.width)),
      y: Math.max(MARGIN, Math.min(win.position.y, area.height - MARGIN - next.height)),
    })
  }, [hasSidebar, height, isWhole, viewportRef, width, windowId])
}
