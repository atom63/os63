/**
 * Window drag, resize, and snap logic extracted from WindowFrame.
 *
 * Key performance decisions:
 * - Position/size read from refs (not closure) so the main effect never
 *   re-registers during drag or resize (~60 fewer teardown/setups per sec).
 * - Drag writes left/top directly; position committed once on mouseup.
 * - Resize updates DOM directly; size/position committed once on mouseup
 *   (eliminates ~60 Immer transactions per second during resize).
 * - dragStart/resizeStart/resizeDirection stored as refs, not state,
 *   so starting a drag/resize triggers exactly one state change (isDragging/isResizing).
 * - showSnapPreview is state (needed for render) but the effect reads it
 *   from currentSnapZoneRef so it doesn't appear in the effect deps.
 */

import { useEffect, useRef, useState } from 'react'
import { useStableCallback } from '../../../core/hooks/use-stable-callback'
import type { Position, Size, Window } from '../../../core/types'
import {
  calculateResizeGeometry,
  clampWindowDragPosition,
  getSnapDirectionForPoint,
  type ResizeDirection,
  type SnapDirection,
} from '../../../core/window-behavior'

interface UseDragResizeProps {
  isMobile: boolean
  onFocus: () => void
  onMaximize: () => void
  onMove: (position: Position) => void
  onResize: (size: Size) => void
  onSnap: (direction: SnapDirection) => void
  window: Window
  windowRef: React.RefObject<HTMLDivElement | null>
}

export function useDragResize({
  window: win,
  windowRef,
  onMove,
  onResize,
  onMaximize,
  onSnap,
  onFocus,
  isMobile,
}: UseDragResizeProps) {
  // --- Stable callbacks (never change, so effect deps stay fixed) ---
  const stableOnMove = useStableCallback(onMove)
  const stableOnResize = useStableCallback(onResize)
  const stableOnMaximize = useStableCallback(onMaximize)
  const stableOnSnap = useStableCallback(onSnap)

  // --- State (drives renders) ---
  const [isDragging, setIsDragging] = useState(false)
  const [isResizing, setIsResizing] = useState(false)
  const [showSnapPreview, setShowSnapPreview] = useState<SnapDirection | null>(null)
  // Drag-to-restore flow (rare, needs effect trigger)
  const [pendingDragStart, setPendingDragStart] = useState<Position | null>(null)
  const [preDragWindowState, setPreDragWindowState] = useState<{
    size: Size
    position: Position
  } | null>(null)

  // --- Refs (no renders, read inside effects/handlers) ---
  const currentPositionRef = useRef<Position>(win.position)
  const windowSizeRef = useRef<Size>(win.size)
  const dragOffsetRef = useRef<Position>({ x: 0, y: 0 })
  const dragStartRef = useRef<Position>({ x: 0, y: 0 })
  const resizeStartRef = useRef<{
    pos: Position
    size: Size
    windowPos: Position
  }>({
    pos: { x: 0, y: 0 },
    size: { width: 0, height: 0 },
    windowPos: { x: 0, y: 0 },
  })
  const resizeDirectionRef = useRef<ResizeDirection | null>(null)
  const resizeCurrentRef = useRef<{ size: Size; position: Position } | null>(null)
  const currentSnapZoneRef = useRef<SnapDirection | null>(null)
  const rafRef = useRef<number | null>(null)

  // --- Keep refs in sync with props ---
  useEffect(() => {
    currentPositionRef.current = win.position
    windowSizeRef.current = win.size
    if (!(isDragging || isResizing) && windowRef.current) {
      dragOffsetRef.current = { x: 0, y: 0 }
      windowRef.current.style.transform = ''
    }
  }, [win.position, win.size, isDragging, isResizing, windowRef])

  // --- Drag initiation (mouse) ---
  const handleMouseDownDrag = (e: React.MouseEvent) => {
    if (!win.isDraggable) return
    e.stopPropagation()

    // Maximized/snapped: wait for real movement before restoring
    if (win.state === 'maximized' || win.state === 'snapped') {
      const startX = e.clientX
      const startY = e.clientY
      const DRAG_THRESHOLD = 5
      const snapshotSize = { ...win.size }
      const snapshotPosition = { ...win.position }

      const removePendingListeners = () => {
        document.removeEventListener('mousemove', handlePendingMove)
        document.removeEventListener('mouseup', handlePendingUp)
      }

      const handlePendingMove = (moveEvent: MouseEvent) => {
        const dx = moveEvent.clientX - startX
        const dy = moveEvent.clientY - startY
        if (Math.abs(dx) > DRAG_THRESHOLD || Math.abs(dy) > DRAG_THRESHOLD) {
          // Remove mousemove but intentionally keep mouseup registered. If the user
          // releases the mouse between now and when the pendingDragStart useEffect fires
          // (after the React re-render triggered by onMaximize()), handlePendingUp will
          // set pendingDragStart to null — which wins via React batching — preventing a
          // stuck isDragging=true state. After the drag properly starts, handlePendingUp
          // fires once on drag-end as a harmless no-op (all state already null).
          document.removeEventListener('mousemove', handlePendingMove)
          setPendingDragStart({ x: moveEvent.clientX, y: moveEvent.clientY })
          setPreDragWindowState({
            size: snapshotSize,
            position: snapshotPosition,
          })
          onMaximize()
        }
      }

      const handlePendingUp = () => {
        // Mouse released — cancel any pending drag whether or not threshold was crossed
        removePendingListeners()
        setPendingDragStart(null)
        setPreDragWindowState(null)
      }

      document.addEventListener('mousemove', handlePendingMove)
      document.addEventListener('mouseup', handlePendingUp)
      onFocus()
      return
    }

    dragStartRef.current = {
      x: e.clientX - currentPositionRef.current.x,
      y: e.clientY - currentPositionRef.current.y,
    }
    dragOffsetRef.current = { x: 0, y: 0 }
    if (windowRef.current) windowRef.current.style.willChange = 'left, top'
    setIsDragging(true)
    onFocus()
  }

  // --- Drag initiation (touch) ---
  const handleTouchStartDrag = (e: React.TouchEvent) => {
    if (!win.isDraggable) return
    const touch = e.touches[0]
    if (!touch) return
    e.stopPropagation()
    if (win.state === 'maximized' || win.state === 'snapped') return

    dragStartRef.current = {
      x: touch.clientX - currentPositionRef.current.x,
      y: touch.clientY - currentPositionRef.current.y,
    }
    dragOffsetRef.current = { x: 0, y: 0 }
    if (windowRef.current) windowRef.current.style.willChange = 'left, top'
    setIsDragging(true)
    onFocus()
  }

  // --- Continue drag after restore from maximized ---
  useEffect(() => {
    if (!pendingDragStart || win.state !== 'normal') return

    // No timing bail-out needed: handlePendingUp cancels pendingDragStart if mouse is released early.

    let newWindowX: number
    let newWindowY: number
    let dragOffsetX: number
    let dragOffsetY: number

    if (preDragWindowState) {
      const cursorXInWindow = pendingDragStart.x - preDragWindowState.position.x
      const cursorYInWindow = pendingDragStart.y - preDragWindowState.position.y
      const relativeX = cursorXInWindow / preDragWindowState.size.width
      const relativeY = cursorYInWindow / preDragWindowState.size.height

      dragOffsetX = relativeX * win.size.width
      dragOffsetY = relativeY * win.size.height
      newWindowX = pendingDragStart.x - dragOffsetX
      newWindowY = Math.max(0, pendingDragStart.y - dragOffsetY)
      if (newWindowY === 0 && pendingDragStart.y - dragOffsetY < 0) {
        dragOffsetY = pendingDragStart.y
      }
    } else {
      newWindowX = win.position.x
      newWindowY = win.position.y
      dragOffsetX = pendingDragStart.x - win.position.x
      dragOffsetY = pendingDragStart.y - win.position.y
    }

    const newPosition = { x: newWindowX, y: newWindowY }
    currentPositionRef.current = newPosition
    onMove(newPosition)

    dragStartRef.current = { x: dragOffsetX, y: dragOffsetY }
    dragOffsetRef.current = { x: 0, y: 0 }
    setIsDragging(true)
    setPendingDragStart(null)
    setPreDragWindowState(null)
  }, [pendingDragStart, win.state, win.position, win.size, preDragWindowState, onMove])

  // --- Resize initiation ---
  const startResize = (clientX: number, clientY: number, direction: ResizeDirection) => {
    if (!win.isResizable || win.state === 'maximized' || win.state === 'snapped') return
    resizeDirectionRef.current = direction
    resizeStartRef.current = {
      pos: { x: clientX, y: clientY },
      size: { ...win.size },
      windowPos: { ...win.position },
    }
    resizeCurrentRef.current = null
    if (windowRef.current) windowRef.current.style.willChange = 'width, height, left, top'
    setIsResizing(true)
    onFocus()
  }

  const handleMouseDownResize = (e: React.MouseEvent, direction: ResizeDirection) => {
    e.stopPropagation()
    // Or the drag selects the text it passes. It also keeps the focus where it was, so move that by
    // hand: typing must not go on in the window behind.
    e.preventDefault()
    windowRef.current?.focus({ preventScroll: true })
    startResize(e.clientX, e.clientY, direction)
  }

  const handleTouchStartResize = (e: React.TouchEvent, direction: ResizeDirection) => {
    const touch = e.touches[0]
    if (!touch) return
    e.stopPropagation()
    startResize(touch.clientX, touch.clientY, direction)
  }

  // --- Main move/resize effect ---
  useEffect(() => {
    const handleMove = (clientX: number, clientY: number) => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)

      rafRef.current = requestAnimationFrame(() => {
        if (isDragging) {
          const newX = clientX - dragStartRef.current.x
          const newY = clientY - dragStartRef.current.y
          const finalPosition = clampWindowDragPosition(
            { x: newX, y: newY },
            windowSizeRef.current,
            { isMobile }
          )

          const offsetX = finalPosition.x - currentPositionRef.current.x
          const offsetY = finalPosition.y - currentPositionRef.current.y
          dragOffsetRef.current = { x: offsetX, y: offsetY }

          if (windowRef.current) {
            windowRef.current.style.left = `${finalPosition.x}px`
            windowRef.current.style.top = `${finalPosition.y}px`
          }

          // Fixed-size / non-maximizable windows (e.g. Calculator, About) can't be
          // tiled or maximized by dragging to an edge — skip snap detection so no
          // preview shows and drag-end commits a plain move instead.
          const newSnapZone = win.isMaximizable
            ? getSnapDirectionForPoint({ x: clientX, y: clientY })
            : null

          if (newSnapZone !== currentSnapZoneRef.current) {
            currentSnapZoneRef.current = newSnapZone
            setShowSnapPreview(newSnapZone)
          }
        } else if (isResizing && resizeDirectionRef.current) {
          const dir = resizeDirectionRef.current
          const start = resizeStartRef.current
          const { position, size } = calculateResizeGeometry({
            direction: dir,
            pointer: { x: clientX, y: clientY },
            start: {
              pointer: start.pos,
              position: start.windowPos,
              size: start.size,
            },
            minSize: win.minSize,
            maxSize: win.maxSize,
          })

          // Direct DOM update (bypass React/Immer during resize)
          if (windowRef.current) {
            windowRef.current.style.width = `${size.width}px`
            windowRef.current.style.height = `${size.height}px`
            if (dir.includes('w') || dir.includes('n')) {
              windowRef.current.style.left = `${position.x}px`
              windowRef.current.style.top = `${position.y}px`
            }
          }
          resizeCurrentRef.current = {
            size,
            position,
          }
        }
      })
    }

    const handleMouseMove = (e: MouseEvent) => handleMove(e.clientX, e.clientY)
    const handleTouchMove = (e: TouchEvent) => {
      const touch = e.touches[0]
      if (touch) handleMove(touch.clientX, touch.clientY)
    }

    const handleEnd = () => {
      // Drag end: snap or commit final position
      if (isDragging && currentSnapZoneRef.current) {
        if (currentSnapZoneRef.current === 'top') {
          stableOnMaximize()
        } else {
          stableOnSnap(currentSnapZoneRef.current)
        }
      } else if (isDragging && (dragOffsetRef.current.x !== 0 || dragOffsetRef.current.y !== 0)) {
        const finalPosition = {
          x: currentPositionRef.current.x + dragOffsetRef.current.x,
          y: currentPositionRef.current.y + dragOffsetRef.current.y,
        }
        currentPositionRef.current = finalPosition
        stableOnMove(finalPosition)
      }

      // Resize end: commit final size/position in one store transaction
      if (isResizing && resizeCurrentRef.current) {
        const { size, position } = resizeCurrentRef.current
        stableOnResize(size)
        const dir = resizeDirectionRef.current
        if (dir?.includes('w') || dir?.includes('n')) {
          currentPositionRef.current = position
          stableOnMove(position)
        }
        windowSizeRef.current = size
        resizeCurrentRef.current = null
      }

      setIsDragging(false)
      setIsResizing(false)
      setShowSnapPreview(null)
      currentSnapZoneRef.current = null
      resizeDirectionRef.current = null
      dragOffsetRef.current = { x: 0, y: 0 }

      if (windowRef.current) {
        windowRef.current.style.willChange = ''
      }
    }

    if (isDragging || isResizing) {
      document.addEventListener('mousemove', handleMouseMove)
      document.addEventListener('mouseup', handleEnd)
      document.addEventListener('touchmove', handleTouchMove, {
        passive: true,
      })
      document.addEventListener('touchend', handleEnd)
      document.addEventListener('touchcancel', handleEnd)

      return () => {
        document.removeEventListener('mousemove', handleMouseMove)
        document.removeEventListener('mouseup', handleEnd)
        document.removeEventListener('touchmove', handleTouchMove)
        document.removeEventListener('touchend', handleEnd)
        document.removeEventListener('touchcancel', handleEnd)
        if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
      }
    }
  }, [
    isDragging,
    isResizing,
    // All other values read from refs — no position/size/dragStart/resizeStart in deps
    stableOnMove,
    stableOnResize,
    stableOnMaximize,
    stableOnSnap,
    win.isMaximizable,
    win.minSize,
    win.maxSize,
    isMobile,
    windowRef,
  ])

  return {
    isDragging,
    isResizing,
    showSnapPreview,
    handleMouseDownDrag,
    handleTouchStartDrag,
    handleMouseDownResize,
    handleTouchStartResize,
  }
}
