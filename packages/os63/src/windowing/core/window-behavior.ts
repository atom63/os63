import {
  readWindowConstraintArea,
  viewportPointToStagePoint,
  WINDOWS_PADDING,
  type WindowConstraintArea,
} from './constants/layout'
import type { Position, Size, Window, WindowState } from './types'

export type SnapDirection =
  'left' | 'right' | 'top' | 'bottom' | 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'

export type ResizeDirection = 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w' | 'nw'

interface ResizeStartGeometry {
  pointer: Position
  position: Position
  size: Size
}

export interface ResizeGeometryInput {
  area?: WindowConstraintArea
  direction: ResizeDirection
  maxSize: Size
  minSize: Size
  pointer: Position
  start: ResizeStartGeometry
}

export interface WindowDragPolicyOptions {
  area?: WindowConstraintArea
  isMobile: boolean
}

const SNAP_EDGE_THRESHOLD = 20

function resolveConstraintArea(area?: WindowConstraintArea): WindowConstraintArea {
  return area ?? readWindowConstraintArea()
}

export function clampWindowDragPosition(
  position: Position,
  size: Size,
  options: WindowDragPolicyOptions
): Position {
  const { width, height } = resolveConstraintArea(options.area)

  if (options.isMobile) {
    return {
      x: Math.max(0, Math.min(position.x, width - size.width)),
      y: Math.max(0, Math.min(position.y, height - size.height)),
    }
  }

  return {
    x: position.x,
    y: Math.max(0, position.y),
  }
}

export function getSnapDirectionForPoint(
  point: Position,
  area?: WindowConstraintArea
): SnapDirection | null {
  const { width, height } = resolveConstraintArea(area)
  const stagePoint = viewportPointToStagePoint(point)
  const snapThreshold = SNAP_EDGE_THRESHOLD + WINDOWS_PADDING

  const isNearLeft = stagePoint.x <= snapThreshold
  const isNearRight = stagePoint.x >= width - snapThreshold
  const isNearTop = stagePoint.y <= snapThreshold
  const isNearBottom = stagePoint.y >= height - snapThreshold

  if (isNearLeft && isNearTop) return 'top-left'
  if (isNearRight && isNearTop) return 'top-right'
  if (isNearLeft && isNearBottom) return 'bottom-left'
  if (isNearRight && isNearBottom) return 'bottom-right'
  if (isNearLeft) return 'left'
  if (isNearRight) return 'right'
  if (isNearTop) return 'top'
  if (isNearBottom) return 'bottom'
  return null
}

export function calculateSnapBounds(
  direction: SnapDirection,
  area?: WindowConstraintArea
): { position: Position; size: Size } {
  const { width, height } = resolveConstraintArea(area)
  const halfWidth = width / 2
  const halfHeight = height / 2

  switch (direction) {
    case 'left':
      return { position: { x: 0, y: 0 }, size: { width: halfWidth, height } }
    case 'right':
      return { position: { x: halfWidth, y: 0 }, size: { width: halfWidth, height } }
    case 'top':
      return { position: { x: 0, y: 0 }, size: { width, height } }
    case 'bottom':
      return {
        position: { x: 0, y: halfHeight },
        size: { width, height: halfHeight },
      }
    case 'top-left':
      return { position: { x: 0, y: 0 }, size: { width: halfWidth, height: halfHeight } }
    case 'top-right':
      return { position: { x: halfWidth, y: 0 }, size: { width: halfWidth, height: halfHeight } }
    case 'bottom-left':
      return { position: { x: 0, y: halfHeight }, size: { width: halfWidth, height: halfHeight } }
    case 'bottom-right':
      return {
        position: { x: halfWidth, y: halfHeight },
        size: { width: halfWidth, height: halfHeight },
      }
  }
}

export function calculateResizeGeometry({
  area,
  direction,
  pointer,
  start,
  minSize,
  maxSize,
}: ResizeGeometryInput): { position: Position; size: Size } {
  const { width, height } = resolveConstraintArea(area)
  const deltaX = pointer.x - start.pointer.x
  const deltaY = pointer.y - start.pointer.y

  let nextWidth = start.size.width
  let nextHeight = start.size.height
  let x = start.position.x
  let y = start.position.y

  if (direction.includes('e')) nextWidth = start.size.width + deltaX
  if (direction.includes('w')) {
    nextWidth = start.size.width - deltaX
    x = start.position.x + deltaX
  }
  if (direction.includes('s')) nextHeight = start.size.height + deltaY
  if (direction.includes('n')) {
    nextHeight = start.size.height - deltaY
    y = start.position.y + deltaY
  }

  nextWidth = Math.max(minSize.width, Math.min(nextWidth, maxSize.width))
  nextHeight = Math.max(minSize.height, Math.min(nextHeight, maxSize.height))

  if (direction.includes('w')) {
    const right = start.position.x + start.size.width
    const maxLeftResize = right - minSize.width
    // The right edge is anchored, so the max width bounds how far left x can go.
    const minLeftResize = Math.max(WINDOWS_PADDING, right - maxSize.width)
    x = Math.max(minLeftResize, Math.min(x, maxLeftResize))
    nextWidth = right - x
  } else {
    nextWidth = Math.min(nextWidth, width - start.position.x - WINDOWS_PADDING)
  }

  if (direction.includes('n')) {
    const bottom = start.position.y + start.size.height
    const maxTopResize = bottom - minSize.height
    const minTopResize = Math.max(WINDOWS_PADDING, bottom - maxSize.height)
    y = Math.max(minTopResize, Math.min(y, maxTopResize))
    nextHeight = bottom - y
  } else {
    nextHeight = Math.min(nextHeight, height - start.position.y - WINDOWS_PADDING)
  }

  return {
    position: { x, y },
    size: { width: nextWidth, height: nextHeight },
  }
}

/** Put away with its app, not minimized into the Dock. */
export function isWindowHidden({ metadata, state }: Pick<Window, 'metadata' | 'state'>): boolean {
  return state === 'minimized' && metadata.isHidden === true
}

/** The state a minimized window goes back to. */
export function getStateBeforeMinimize({ metadata }: Pick<Window, 'metadata'>): WindowState {
  const { restoreSize, snapDirection, stateBeforeMinimize } = metadata
  if (stateBeforeMinimize) return stateBeforeMinimize as WindowState
  // Sessions from before that was saved. Only a window that fills a region has a size to go back to.
  if (!restoreSize) return 'normal'
  return snapDirection ? 'snapped' : 'maximized'
}
