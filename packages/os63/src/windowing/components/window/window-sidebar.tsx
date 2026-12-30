import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { cn } from '../../core/cn'

interface WindowSidebarProps {
  children: React.ReactNode
  className?: string
  /**
   * Whether the sidebar's positioning context includes a toolbar row.
   * When true the overlay panel and its backdrop are offset by h-11 (44px)
   * so they start below the toolbar rather than covering it.
   *
   * Only set this when the sidebar is a direct child of the full-window
   * container (i.e. containerRef in Finder/Library). If the sidebar is
   * already inside a sub-container that sits below the toolbar (e.g. the
   * slides contentAreaRef), leave this false — the container itself already
   * excludes the toolbar row.
   */
  hasToolbar?: boolean
  isOverlay?: boolean
  isVisible: boolean
  maxWidth?: number
  minWidth?: number
  onClose?: () => void
  onWidthChange?: (width: number) => void
  /** Maximum width when in overlay mode. Defaults to 280. */
  overlayMaxWidth?: number
  /** Which edge the sidebar attaches to. Default is 'left'. */
  side?: 'left' | 'right'
  width: number
}

export function WindowSidebar({
  isVisible,
  isOverlay = false,
  side = 'left',
  width,
  minWidth = 160,
  maxWidth = 320,
  overlayMaxWidth = 280,
  onWidthChange,
  onClose,
  children,
  className,
  hasToolbar = false,
}: WindowSidebarProps) {
  const [isResizing, setIsResizing] = useState(false)
  const [startX, setStartX] = useState(0)
  const [startWidth, setStartWidth] = useState(0)

  const handleMouseDown = (e: React.MouseEvent) => {
    if (isOverlay) {
      return // Don't allow resizing in overlay mode
    }
    e.preventDefault()
    setIsResizing(true)
    setStartX(e.clientX)
    setStartWidth(width)
  }

  useEffect(() => {
    if (!isResizing) {
      return
    }

    const handleMouseMove = (e: MouseEvent) => {
      const delta = e.clientX - startX
      // Right sidebar: dragging left (negative delta) expands width
      const adjustedDelta = side === 'right' ? -delta : delta
      const newWidth = Math.max(minWidth, Math.min(maxWidth, startWidth + adjustedDelta))
      onWidthChange?.(newWidth)
    }

    const handleMouseUp = () => {
      setIsResizing(false)
    }

    document.addEventListener('mousemove', handleMouseMove)
    document.addEventListener('mouseup', handleMouseUp)

    return () => {
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
    }
  }, [isResizing, startX, startWidth, minWidth, maxWidth, onWidthChange, side])

  const effectiveWidth = isOverlay ? Math.min(width, overlayMaxWidth) : width

  return (
    <>
      {/* Overlay backdrop — same scrim contract as Dialog/Sheet/Drawer */}
      <AnimatePresence initial={false}>
        {isVisible && isOverlay && (
          <motion.div
            animate={{ opacity: 1 }}
            className={cn(
              'absolute z-[var(--z-layer-window-overlay)] [background-color:var(--a63-scrim)] [backdrop-filter:blur(2px)]',
              hasToolbar ? 'inset-x-0 top-11 bottom-0 rounded-b' : 'inset-0'
            )}
            data-slot="window-sidebar-overlay"
            exit={{ opacity: 0 }}
            initial={{ opacity: 0 }}
            onClick={onClose}
            transition={{ duration: 0.2 }}
          />
        )}
      </AnimatePresence>

      {/* Sidebar - stays mounted to preserve scroll position */}
      <motion.div
        // Closed it is hidden too: at no width its shadow still draws a line, and its rows still take the focus.
        animate={
          isVisible
            ? { visibility: 'visible', width: effectiveWidth }
            : { width: 0, transitionEnd: { visibility: 'hidden' } }
        }
        className={cn(
          // Pane fill must read as chrome, not glass-over-content: the old 30%
          // muted mix let Finder icons bleed through. Use muted→panel + surface
          // backdrop so Aqua can still frost without transparency ghosts.
          'relative flex flex-shrink-0 flex-col overflow-hidden [border-color:color-mix(in_oklch,var(--a63-border-subtle)_70%,transparent)] [background-color:color-mix(in_oklch,var(--a63-surface-muted)_88%,var(--a63-surface-panel))] [background-image:var(--a63-overlay-gloss),var(--a63-overlay-texture-image)] [background-blend-mode:normal,var(--a63-overlay-texture-blend)] [backdrop-filter:var(--a63-surface-backdrop)]',
          isVisible &&
            (side === 'right'
              ? '[border-left-width:1px] [border-left-style:solid]'
              : '[border-right-width:1px] [border-right-style:solid]'),
          // Floating overlay mode: opaque overlay plate + elevation
          isOverlay &&
            '[background-color:var(--a63-surface-overlay)] [backdrop-filter:var(--a63-overlay-backdrop)]',
          // Closed, it has no width, and its shadow would draw a line along the window's edge.
          isOverlay && isVisible && '[box-shadow:var(--a63-elevation-3)]',
          isOverlay &&
            side === 'left' &&
            (hasToolbar
              ? 'absolute top-11 bottom-0 left-0 z-[var(--z-layer-window-chrome)] rounded-es-sm'
              : 'absolute top-0 bottom-0 left-0 z-[var(--z-layer-window-chrome)]'),
          isOverlay &&
            side === 'right' &&
            (hasToolbar
              ? 'absolute top-11 right-0 bottom-0 z-[var(--z-layer-window-chrome)] rounded-ee-sm'
              : 'absolute top-0 right-0 bottom-0 z-[var(--z-layer-window-chrome)]'),
          className
        )}
        data-slot="window-sidebar"
        data-side={side}
        initial={{ visibility: 'hidden', width: 0 }}
        style={{
          pointerEvents: isVisible ? 'auto' : 'none',
        }}
        transition={isResizing ? { duration: 0 } : { type: 'spring', damping: 30, stiffness: 300 }}
      >
        {/* Content wrapper - fixed at target width so text doesn't reflow during the animated clip */}
        <div className="flex flex-1 flex-col overflow-hidden" style={{ minWidth: effectiveWidth }}>
          {children}
        </div>

        {/* Resize Handle (only in non-overlay mode) */}
        {!isOverlay && (
          <button
            aria-label="Resize sidebar"
            className={cn(
              'hover:bg-border absolute top-0 h-full w-0.5 cursor-col-resize transition-colors',
              side === 'right' ? 'left-0' : 'right-0',
              isResizing && 'bg-ring'
            )}
            onMouseDown={handleMouseDown}
            type="button"
          />
        )}
      </motion.div>
    </>
  )
}
