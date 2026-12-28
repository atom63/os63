import { WindowTitleBar as DesktopTitleBar } from '@atom63/ui-react/desktop'
import { memo, useCallback, useRef } from 'react'
import { cn } from '../../core/cn'

const DOUBLE_TAP_DELAY = 300 // ms between taps to count as double-tap

interface WindowTitleBarProps {
  /** The app's tools at the end of the bar. */
  children?: React.ReactNode
  isClosable: boolean
  isDraggable: boolean
  isMaximizable: boolean
  isMinimizable: boolean
  /** The app's tools before the title. */
  leading?: React.ReactNode
  onClose: () => void
  onDragStart: (e: React.MouseEvent) => void
  onMaximize: () => void
  onMinimize: () => void
  onTouchStart?: (e: React.TouchEvent) => void
  /** The button that opens and closes the app's places. */
  sidebarTool?: React.ReactNode
  title: React.ReactNode
  /** `toolbar` makes room for the app's tools. */
  variant?: 'title' | 'toolbar'
}

/** The design system's title bar with this window manager's drag and double tap. */
const WindowTitleBarComponent = ({
  children,
  leading,
  sidebarTool,
  title,
  isClosable,
  isMinimizable,
  isMaximizable,
  isDraggable,
  onClose,
  onMinimize,
  onMaximize,
  onDragStart,
  onTouchStart,
  variant,
}: WindowTitleBarProps) => {
  // Double-tap detection for mobile
  const lastTapRef = useRef<number>(0)

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    // The other buttons do not drag: the secondary one opens the window's menu.
    if (e.button !== 0) return
    e.preventDefault()
    e.stopPropagation()
    onDragStart(e)
  }

  // Handle touch with double-tap detection
  const handleTouchStart = useCallback(
    (e: React.TouchEvent) => {
      const now = Date.now()
      const timeSinceLastTap = now - lastTapRef.current

      if (isMaximizable && timeSinceLastTap < DOUBLE_TAP_DELAY && timeSinceLastTap > 0) {
        // Double-tap detected - maximize/restore
        e.preventDefault()
        e.stopPropagation()
        onMaximize()
        lastTapRef.current = 0 // Reset to prevent triple-tap
      } else {
        // Single tap - start drag
        lastTapRef.current = now
        onTouchStart?.(e)
      }
    },
    [isMaximizable, onMaximize, onTouchStart]
  )

  return (
    <DesktopTitleBar
      // Above the resize handles, which reach over the window's edge and would take the corner of Close.
      className={cn(
        'z-sticky relative',
        isDraggable && 'cursor-grab touch-none active:cursor-grabbing'
      )}
      leading={leading}
      sidebarTool={sidebarTool}
      onClose={isClosable ? onClose : undefined}
      onMaximize={isMaximizable ? onMaximize : undefined}
      onMinimize={isMinimizable ? onMinimize : undefined}
      onMouseDown={handleMouseDown}
      onTouchStart={handleTouchStart}
      title={title}
      variant={variant}
    >
      {children}
    </DesktopTitleBar>
  )
}

// Memoize title bar to prevent unnecessary re-renders
export const WindowTitleBar = memo(WindowTitleBarComponent, (prevProps, nextProps) => {
  return (
    prevProps.title === nextProps.title &&
    prevProps.variant === nextProps.variant &&
    prevProps.leading === nextProps.leading &&
    prevProps.sidebarTool === nextProps.sidebarTool &&
    prevProps.children === nextProps.children &&
    prevProps.isClosable === nextProps.isClosable &&
    prevProps.isMinimizable === nextProps.isMinimizable &&
    prevProps.isMaximizable === nextProps.isMaximizable &&
    prevProps.isDraggable === nextProps.isDraggable &&
    prevProps.onDragStart === nextProps.onDragStart &&
    prevProps.onMaximize === nextProps.onMaximize
  )
})
