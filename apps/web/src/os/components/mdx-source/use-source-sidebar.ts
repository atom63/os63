// apps/web/src/os/components/mdx-source/use-source-sidebar.ts
import { useWindowUIStore } from '@/os/components/window'
import { type RefObject, useEffect, useState } from 'react'
import {
  SOURCE_SIDEBAR_DEFAULT_WIDTH,
  isOverlayWidth,
  sourceWidthKey,
} from './source-sidebar-utils'

export interface SourceSidebarState {
  width: number
  onWidthChange: (width: number) => void
  isOverlay: boolean
}

/**
 * Wiring for a right-side source panel built on WindowSidebar: persisted width
 * (per window) + responsive overlay detection from the host container width.
 * Mirrors Finder's sidebar pattern, minus the auto-hide (the host owns
 * visibility).
 */
export function useSourceSidebar(
  windowId: string,
  containerRef: RefObject<HTMLElement | null>
): SourceSidebarState {
  const key = sourceWidthKey(windowId)
  const width = useWindowUIStore(state => state.sidebarWidths[key] ?? SOURCE_SIDEBAR_DEFAULT_WIDTH)
  const setSidebarWidth = useWindowUIStore(state => state.setSidebarWidth)
  const [isOverlay, setIsOverlay] = useState(false)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    const update = (w: number) => setIsOverlay(isOverlayWidth(w))
    update(container.getBoundingClientRect().width)
    const observer = new ResizeObserver(entries => {
      requestAnimationFrame(() => {
        for (const entry of entries) update(entry.contentRect.width)
      })
    })
    observer.observe(container)
    return () => observer.disconnect()
  }, [containerRef])

  return {
    width,
    onWidthChange: (next: number) => setSidebarWidth(key, next),
    isOverlay,
  }
}
