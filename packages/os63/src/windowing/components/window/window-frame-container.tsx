/**
 * Container component that subscribes to a single window's state
 * and provides stable callbacks to WindowFrame.
 * This prevents all windows from re-rendering when one window changes.
 */

import { useIsPresent } from 'motion/react'
import { memo, useCallback, useRef } from 'react'
import type { Position, Size, Window } from '../../core/types'
import { isWindowHidden, type SnapDirection } from '../../core/window-behavior'
import type { WindowOverviewLayout } from './hooks/use-window-overview-layout'
import { useWindowManager } from './stores/window-manager'
import { WindowFrame } from './window-frame'

interface WindowFrameContainerProps {
  focusedWindowId: string | null
  overviewIndex: number
  overviewLayout: WindowOverviewLayout | null
  overviewTotal: number
  windowId: string
}

const WindowFrameContainerComponent = ({
  windowId,
  focusedWindowId,
  overviewIndex,
  overviewLayout,
  overviewTotal,
}: WindowFrameContainerProps) => {
  const isPresent = useIsPresent()
  // Subscribe to this specific window's data
  const window = useWindowManager(state => state.windows.get(windowId))
  const lastVisibleWindowRef = useRef<Window | null>(null)

  if (window && window.state !== 'minimized') {
    lastVisibleWindowRef.current = window
  }

  // Get stable action references
  const closeWindow = useWindowManager(state => state.closeWindow)
  const focusWindow = useWindowManager(state => state.focusWindow)
  const minimizeWindow = useWindowManager(state => state.minimizeWindow)
  const toggleMaximize = useWindowManager(state => state.toggleMaximize)
  const resizeWindow = useWindowManager(state => state.resizeWindow)
  const moveWindow = useWindowManager(state => state.moveWindow)
  const snapWindow = useWindowManager(state => state.snapWindow)

  // Create stable callbacks bound to this window ID
  const handleClose = useCallback(() => {
    closeWindow(windowId)
  }, [closeWindow, windowId])

  const handleFocus = useCallback(() => {
    focusWindow(windowId)
  }, [focusWindow, windowId])

  const handleMinimize = useCallback(() => {
    minimizeWindow(windowId)
  }, [minimizeWindow, windowId])

  const handleMaximize = useCallback(() => {
    toggleMaximize(windowId)
  }, [toggleMaximize, windowId])

  const handleResize = useCallback(
    (size: Size) => {
      resizeWindow(windowId, size)
    },
    [resizeWindow, windowId]
  )

  const handleMove = useCallback(
    (position: Position) => {
      moveWindow(windowId, position)
    },
    [moveWindow, windowId]
  )

  const handleSnap = useCallback(
    (direction: SnapDirection) => {
      snapWindow(windowId, direction)
    },
    [snapWindow, windowId]
  )

  // On its way out, a window is drawn as it last was. A minimized one knows where it goes.
  const isMinimizing = !isPresent && window?.state === 'minimized'
  const frameWindow =
    isPresent || !lastVisibleWindowRef.current
      ? window
      : {
          ...lastVisibleWindowRef.current,
          launchOrigin: isMinimizing ? window.launchOrigin : undefined,
          state: 'normal' as const,
        }

  // Window was closed or doesn't exist outside AnimatePresence exit.
  if (!frameWindow) {
    return null
  }

  return (
    <WindowFrame
      exit={isPresent ? null : isMinimizing && !isWindowHidden(window) ? 'minimize' : 'close'}
      isFocused={windowId === focusedWindowId}
      onClose={handleClose}
      onFocus={handleFocus}
      onMaximize={handleMaximize}
      onMinimize={handleMinimize}
      onMove={handleMove}
      onResize={handleResize}
      onSnap={handleSnap}
      overviewIndex={overviewIndex}
      overviewLayout={overviewLayout}
      overviewTotal={overviewTotal}
      window={frameWindow}
    />
  )
}

// Memoize to prevent re-renders when parent re-renders with same props
export const WindowFrameContainer = memo(WindowFrameContainerComponent)
WindowFrameContainer.displayName = 'WindowFrameContainer'
