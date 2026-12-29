/**
 * Container component that subscribes to a single window's state
 * and provides stable callbacks to WindowFrame.
 * This prevents all windows from re-rendering when one window changes.
 */

import { useIsPresent } from 'motion/react'
import { memo, useCallback, useRef, useState } from 'react'
import { useIsMobile } from '../../core/hooks/use-mobile'
import { useWindowConstraintArea } from '../../core/hooks/use-window-constraint-area'
import { type PhoneStand, toPhoneWindow } from '../../core/phone-window'
import type { Position, Size, Window } from '../../core/types'
import { isWindowHidden, type SnapDirection } from '../../core/window-behavior'
import type { OverviewPlacement } from '../../core/window-overview-layout'
import { useWindowManager } from './stores/window-manager'
import { WindowFrame } from './window-frame'

interface WindowFrameContainerProps {
  focusedWindowId: string | null
  isSetAside: boolean
  overviewPlacement: OverviewPlacement | null
  windowId: string
}

function usePhoneStand(windowId: string, focusedWindowId: string | null): PhoneStand {
  const [focus, setFocus] = useState({ before: '', id: focusedWindowId })
  if (focus.id !== focusedWindowId) setFocus({ before: focus.id ?? '', id: focusedWindowId })
  const wasClosed = useWindowManager(
    state => focus.before !== '' && !state.windows.has(focus.before)
  )
  if (focusedWindowId === null) return 'home'
  if (windowId !== focusedWindowId) return 'covered'
  return wasClosed ? 'uncovered' : 'front'
}

const WindowFrameContainerComponent = ({
  windowId,
  focusedWindowId,
  isSetAside,
  overviewPlacement,
}: WindowFrameContainerProps) => {
  const isPresent = useIsPresent()
  // Subscribe to this specific window's data
  const window = useWindowManager(state => state.windows.get(windowId))
  const isPhone = useIsMobile()
  const area = useWindowConstraintArea()
  const phoneStand = usePhoneStand(windowId, focusedWindowId)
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
      isSetAside={isSetAside}
      onClose={handleClose}
      onFocus={handleFocus}
      onMaximize={handleMaximize}
      onMinimize={handleMinimize}
      onMove={handleMove}
      onResize={handleResize}
      onSnap={handleSnap}
      overviewPlacement={overviewPlacement}
      // One on its way out stays in front until it is gone.
      phoneStand={isPhone ? (isPresent ? phoneStand : 'front') : null}
      window={isPhone ? toPhoneWindow(frameWindow, area) : frameWindow}
    />
  )
}

// Memoize to prevent re-renders when parent re-renders with same props
export const WindowFrameContainer = memo(WindowFrameContainerComponent)
WindowFrameContainer.displayName = 'WindowFrameContainer'
