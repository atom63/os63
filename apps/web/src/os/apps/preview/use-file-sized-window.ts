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
    const isUntouched =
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
    const middle = (start: number, before: number, after: number, end: number) =>
      Math.max(MARGIN, Math.min(start + (before - after) / 2, end - after))
    moveWindow(windowId, {
      x: middle(win.position.x, win.size.width, next.width, area.width - MARGIN),
      y: middle(win.position.y, win.size.height, next.height, area.height - MARGIN),
    })
  }, [hasSidebar, height, isWhole, viewportRef, width, windowId])
}
