/**
 * Desktop Grid Collision Detection
 * Pure functions for checking grid position occupancy and finding available positions
 */

import { getMaxGridColumns, getMaxGridRows } from '../core/constants/desktop-grid'
import type { DesktopItem, DesktopItemPosition, DesktopItemSize } from '../core/desktop-item-types'
import { getItemSize } from '../core/desktop-item-types'

const ICON_SIZE: DesktopItemSize = { width: 1, height: 1 }

/** Whether a box lies wholly on the current grid */
export function isOnGrid(position: DesktopItemPosition, size: DesktopItemSize): boolean {
  return (
    position.x >= 0 &&
    position.y >= 0 &&
    position.x + size.width <= getMaxGridColumns() &&
    position.y + size.height <= getMaxGridRows()
  )
}

/** The closest position to `position` that keeps the box on the grid, if the grid can hold it */
export function clampToGrid(
  position: DesktopItemPosition,
  size: DesktopItemSize
): DesktopItemPosition {
  return {
    x: Math.max(0, Math.min(position.x, getMaxGridColumns() - size.width)),
    y: Math.max(0, Math.min(position.y, getMaxGridRows() - size.height)),
  }
}

/** Items on screen that a box at this position would cover */
export function getBlockingItems(
  items: Map<string, DesktopItem>,
  position: DesktopItemPosition,
  size: DesktopItemSize,
  excludeId?: string
): DesktopItem[] {
  const columns = getMaxGridColumns()
  const rows = getMaxGridRows()

  return Array.from(items.values()).filter(item => {
    // An item that is hidden, or larger than the grid, is not drawn and blocks nothing.
    if (item.id === excludeId || item.hidden) return false
    const itemSize = getItemSize(item)
    if (itemSize.width > columns || itemSize.height > rows) return false

    return (
      position.x < item.position.x + itemSize.width &&
      position.x + size.width > item.position.x &&
      position.y < item.position.y + itemSize.height &&
      position.y + size.height > item.position.y
    )
  })
}

/** Check if a grid position is occupied by any existing item */
export function isPositionOccupied(
  items: Map<string, DesktopItem>,
  position: DesktopItemPosition,
  size: DesktopItemSize = ICON_SIZE,
  excludeId?: string,
  options?: { excludeWidgets?: boolean }
): boolean {
  // On mobile, widgets are in the drawer and don't block grid positions
  return getBlockingItems(items, position, size, excludeId).some(
    item => !(options?.excludeWidgets && item.type === 'widget')
  )
}

/** Find the next available position by scanning the grid column by column */
export function findNextAvailablePosition(
  items: Map<string, DesktopItem>,
  size: DesktopItemSize = ICON_SIZE
): DesktopItemPosition | null {
  // Desktop icons traditionally fill vertically first
  for (let x = 0; x <= getMaxGridColumns() - size.width; x++) {
    for (let y = 0; y <= getMaxGridRows() - size.height; y++) {
      if (!isPositionOccupied(items, { x, y }, size)) {
        return { x, y }
      }
    }
  }

  return null
}

/** Where a new file goes: the first free cell from the top right corner down, as on a Mac */
export function findFileSlot(items: Map<string, DesktopItem>): DesktopItemPosition | null {
  for (let x = getMaxGridColumns() - 1; x >= 0; x--) {
    for (let y = 0; y < getMaxGridRows(); y++) {
      if (!isPositionOccupied(items, { x, y })) return { x, y }
    }
  }

  return null
}

/** Find nearest available position using spiral search from a starting point */
export function findNearestAvailablePosition(
  items: Map<string, DesktopItem>,
  fromPosition: DesktopItemPosition,
  size: DesktopItemSize,
  excludeId?: string
): DesktopItemPosition | null {
  // Far enough to reach every grid cell, even from a start off the grid
  // (a position saved on a wider window).
  const maxDistance = Math.max(
    getMaxGridColumns(),
    getMaxGridRows(),
    Math.abs(fromPosition.x),
    Math.abs(fromPosition.y)
  )

  for (let distance = 0; distance <= maxDistance; distance++) {
    for (let dx = -distance; dx <= distance; dx++) {
      for (let dy = -distance; dy <= distance; dy++) {
        // Only the edge of the ring: the inside was checked at a smaller distance
        if (Math.abs(dx) !== distance && Math.abs(dy) !== distance) continue

        const position = { x: fromPosition.x + dx, y: fromPosition.y + dy }
        if (isOnGrid(position, size) && !isPositionOccupied(items, position, size, excludeId)) {
          return position
        }
      }
    }
  }

  return null
}
