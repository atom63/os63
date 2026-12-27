/**
 * Desktop Items Persistence
 * localStorage save/load helpers
 */

import { isValidGridPosition } from '../core/constants/desktop-grid'
import type { DesktopItem, WidgetDesktopItem } from '../core/desktop-item-types'
import { createOs63Storage } from '../core/storage'

/** Before widgets had size variants, a widget carried its size in cells. */
type LegacyWidgetItem = Omit<WidgetDesktopItem, 'sizeVariant'> & {
  size?: { height: number; width: number }
  sizeVariant?: undefined
}
type StoredItem = DesktopItem | LegacyWidgetItem

const storage = createOs63Storage<StoredItem[]>('desktop-items', {
  version: 1,
  legacyKeys: ['os63-desktop-items'],
})

export function saveToStorage(items: Map<string, DesktopItem>): void {
  storage.write(Array.from(items.values()))
}

export const clearDesktopItemsStorage = storage.remove

function migrateItem(item: StoredItem): DesktopItem {
  if (item.type !== 'widget' || item.sizeVariant) return item
  const { size, ...widget } = item
  const isWide = size !== undefined && size.width >= 4
  return { ...widget, sizeVariant: !isWide ? 'small' : size.height >= 4 ? 'large' : 'medium' }
}

/** The saved items that are still on the grid, or null when there are none. */
export function loadFromStorage(): Map<string, DesktopItem> | null {
  const stored = storage.read()
  if (!Array.isArray(stored)) return null

  const items = new Map<string, DesktopItem>()
  for (const item of stored) {
    if (item?.position && isValidGridPosition(item.position.x, item.position.y)) {
      items.set(item.id, migrateItem(item))
    }
  }
  return items.size > 0 ? items : null
}
