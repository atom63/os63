import { WindowSidebar as DesktopSidebar } from '@atom63/ui-react/desktop'
import type { CSSProperties } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useRef } from 'react'
import { WINDOW_TRANSITION } from '../../core/window-transitions'
import { DEFAULT_SIDEBAR_WIDTH, useWindowUIStore } from './stores/window-ui-store'

const MIN_WIDTH = 160
const MAX_WIDTH = 320
const KEY_STEP = 16

const clampWidth = (width: number) => Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, width))

const MotionSidebar = motion.create(DesktopSidebar)

/** The column beside the body, as wide as the person drags it. The window keeps the width. */
export function WindowSideColumn({
  isAnimated = true,
  slotRef,
  windowId,
}: {
  /** Whether it slides in; it always slides out. */
  isAnimated?: boolean
  slotRef: (slot: HTMLElement | null) => void
  windowId: string
}) {
  const width = useWindowUIStore(state => state.sidebarWidths[windowId] ?? DEFAULT_SIDEBAR_WIDTH)
  const setSidebarWidth = useWindowUIStore(state => state.setSidebarWidth)
  const prefersReducedMotion = useReducedMotion()
  const stopDrag = useRef<() => void>(undefined)
  useEffect(() => () => stopDrag.current?.(), [])

  const resizeTo = (next: number) => setSidebarWidth(windowId, clampWidth(next))

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return
    event.preventDefault()
    const startX = event.clientX
    const drag = new AbortController()
    const { signal } = drag
    stopDrag.current = () => drag.abort()
    document.addEventListener('pointermove', move => resizeTo(width + move.clientX - startX), {
      signal,
    })
    for (const end of ['pointerup', 'pointercancel']) {
      document.addEventListener(end, () => drag.abort(), { signal })
    }
  }

  return (
    <MotionSidebar
      // Its width stays, so the names never wrap on the way; the window clips what is outside it.
      animate={{ marginInlineStart: 0 }}
      // On a phone its last rows end above the Dock.
      className="relative w-(--window-side-column-width)! in-data-window-phone:pb-(--os63-window-end)"
      exit={{ marginInlineStart: -width }}
      initial={isAnimated ? { marginInlineStart: -width } : false}
      // eslint-disable-next-line atom63/no-inline-style -- the person drags the width at runtime.
      style={{ '--window-side-column-width': `${width}px` } as CSSProperties}
      transition={prefersReducedMotion ? { duration: 0 } : WINDOW_TRANSITION.medium}
    >
      <div className="contents" ref={slotRef} />
      {/* eslint-disable jsx-a11y/no-noninteractive-element-interactions, jsx-a11y/no-noninteractive-tabindex -- a separator a person moves is a control (ARIA window splitter). */}
      <div
        aria-label="Resize sidebar"
        aria-orientation="vertical"
        aria-valuemax={MAX_WIDTH}
        aria-valuemin={MIN_WIDTH}
        aria-valuenow={width}
        className="focus-visible:outline-ring z-sticky absolute inset-y-0 end-0 w-1 cursor-col-resize touch-none outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid"
        onKeyDown={event => {
          const step = { ArrowLeft: -KEY_STEP, ArrowRight: KEY_STEP }[event.key]
          if (!step) return
          event.preventDefault()
          event.stopPropagation()
          resizeTo(width + step)
        }}
        onPointerDown={handlePointerDown}
        role="separator"
        tabIndex={0}
      />
      {/* eslint-enable jsx-a11y/no-noninteractive-element-interactions, jsx-a11y/no-noninteractive-tabindex */}
    </MotionSidebar>
  )
}
