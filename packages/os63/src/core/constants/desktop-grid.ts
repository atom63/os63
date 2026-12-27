/**
 * Desktop Grid Configuration
 * Controls the layout grid for desktop icons and widgets
 */

import { getWindowBehaviorBounds } from './layout'

export const DESKTOP_GRID = {
  /** Size of each grid cell in pixels (square grid like macOS) */
  CELL_SIZE: 90,
  /** Gap between grid cells in pixels */
  GAP: 8,
  /** Minimum padding from edges */
  MIN_PADDING: 16,
} as const

/**
 * Get maximum grid columns based on viewport width
 */
export function getMaxGridColumns(): number {
  const availableWidth = globalThis.window.innerWidth - DESKTOP_GRID.MIN_PADDING * 2
  return Math.floor(
    (availableWidth + DESKTOP_GRID.GAP) / (DESKTOP_GRID.CELL_SIZE + DESKTOP_GRID.GAP)
  )
}

/**
 * Get maximum grid rows based on viewport height
 */
export function getMaxGridRows(): number {
  const availableHeight = getWindowBehaviorBounds().height - DESKTOP_GRID.MIN_PADDING * 2
  return Math.floor(
    (availableHeight + DESKTOP_GRID.GAP) / (DESKTOP_GRID.CELL_SIZE + DESKTOP_GRID.GAP)
  )
}

/**
 * Calculate the horizontal offset to center the grid
 */
export function getGridOffsetX(): number {
  const columns = getMaxGridColumns()
  const gridWidth = columns * DESKTOP_GRID.CELL_SIZE + (columns - 1) * DESKTOP_GRID.GAP
  const availableWidth = globalThis.window.innerWidth
  return Math.max(DESKTOP_GRID.MIN_PADDING, (availableWidth - gridWidth) / 2)
}

/**
 * Calculate the vertical offset (top padding)
 */
function getGridOffsetY(): number {
  return DESKTOP_GRID.MIN_PADDING
}

/**
 * Convert grid position to pixel coordinates (centered grid)
 */
export function gridToPixel(gridX: number, gridY: number): { x: number; y: number } {
  const offsetX = getGridOffsetX()
  const offsetY = getGridOffsetY()

  return {
    x: offsetX + gridX * (DESKTOP_GRID.CELL_SIZE + DESKTOP_GRID.GAP),
    y: offsetY + gridY * (DESKTOP_GRID.CELL_SIZE + DESKTOP_GRID.GAP),
  }
}

/**
 * Convert pixel coordinates to grid position (snaps to nearest cell)
 */
export function pixelToGrid(pixelX: number, pixelY: number): { x: number; y: number } {
  const offsetX = getGridOffsetX()
  const offsetY = getGridOffsetY()

  const x = Math.round((pixelX - offsetX) / (DESKTOP_GRID.CELL_SIZE + DESKTOP_GRID.GAP))
  const y = Math.round((pixelY - offsetY) / (DESKTOP_GRID.CELL_SIZE + DESKTOP_GRID.GAP))

  return { x: Math.max(0, x), y: Math.max(0, y) }
}

/**
 * Check if a grid position is within valid bounds
 */
export function isValidGridPosition(gridX: number, gridY: number): boolean {
  return gridX >= 0 && gridY >= 0 && gridX < getMaxGridColumns() && gridY < getMaxGridRows()
}
