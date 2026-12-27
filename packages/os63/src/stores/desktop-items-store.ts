/**
 * Desktop Items Store
 * Manages desktop icons, stacks, and widgets with localStorage persistence
 */

import { create } from 'zustand'
import { isValidGridPosition } from '../core/constants/desktop-grid'
import type {
  DesktopItem,
  DesktopItemPosition,
  DesktopItemSize,
  WidgetDesktopItem,
  WidgetSize,
} from '../core/desktop-item-types'
import { getWidgetGridSize } from '../core/desktop-item-types'
import { getAllWidgets, getWidgetById, isDesktopWidget } from '../widgets/registry'
import { loadCatalogOrder, saveCatalogOrder } from './catalog-order-storage'
import { findNextAvailablePosition, isOnGrid, isPositionOccupied } from './desktop-grid-collision'
import { loadFromStorage, saveToStorage } from './desktop-items-defaults'
import { fitItemsToGrid, resizeWidgetInLayout } from './desktop-layout'

/** Monotonic counter to guarantee unique widget instance IDs within a session */
let _widgetInstanceCounter = 0

interface DesktopItemsStore {
  items: Map<string, DesktopItem>
  selectedItemId: string | null
  widgetCatalogOrder: string[]

  addWidgetInstance: (
    widgetId: string,
    size?: WidgetSize,
    position?: DesktopItemPosition,
    options?: { requirePlacement?: boolean }
  ) => WidgetDesktopItem | null
  clearSelection: () => void
  getAllItems: () => DesktopItem[]
  getOrderedCatalogIds: () => string[]
  /** Fill an empty desktop with the provider's defaults */
  initializeDefaults: (items: DesktopItem[]) => void
  isPositionOccupied: (
    position: DesktopItemPosition,
    size?: DesktopItemSize,
    excludeId?: string,
    options?: { excludeWidgets?: boolean }
  ) => boolean
  removeItem: (itemId: string) => void
  /** Drop saved widgets the host no longer registers */
  removeUnregisteredWidgets: () => void
  reorderCatalog: (orderedWidgetIds: string[]) => void
  /** Rearrange the desktop after the grid changed */
  repositionOutOfBoundsItems: () => void
  /** False when there is no room for the new size */
  resizeWidget: (itemId: string, sizeVariant: WidgetSize) => boolean
  selectItem: (itemId: string | null) => void
  updateItemPosition: (itemId: string, position: DesktopItemPosition) => void
}

const getCatalogIds = () =>
  getAllWidgets()
    .filter(isDesktopWidget)
    .map(widget => widget.id)

export const useDesktopItemsStore = create<DesktopItemsStore>()((set, get) => {
  const setItems = (items: Map<string, DesktopItem>) => {
    if (items === get().items) return
    set({ items })
    saveToStorage(items)
  }

  return {
    items: loadFromStorage() ?? new Map(),
    selectedItemId: null,
    widgetCatalogOrder: loadCatalogOrder(),

    addWidgetInstance: (widgetId, size, position, options) => {
      const definition = getWidgetById(widgetId)
      if (!definition) return null

      const { items } = get()
      const sizeVariant = size ?? definition.defaultSize
      const gridSize = getWidgetGridSize(sizeVariant)
      const isRequestedFree =
        position != null &&
        isOnGrid(position, gridSize) &&
        !isPositionOccupied(items, position, gridSize)
      let placed = isRequestedFree ? position : findNextAvailablePosition(items, gridSize)

      if (!placed) {
        if (options?.requirePlacement !== false) return null
        // Best-effort add (catalog "Add to desktop"): on a full grid the instance
        // is still created, at the origin.
        placed = { x: 0, y: 0 }
      }

      const instance: WidgetDesktopItem = {
        id: `desktop-widget-${widgetId}-${Date.now()}-${++_widgetInstanceCounter}`,
        type: 'widget',
        widgetId,
        position: { ...placed },
        preferredPosition: { ...placed },
        sizeVariant,
      }
      setItems(new Map(items).set(instance.id, instance))
      return instance
    },

    removeItem: itemId => {
      const items = new Map(get().items)
      if (!items.delete(itemId)) return
      setItems(items)
      if (get().selectedItemId === itemId) set({ selectedItemId: null })
    },

    removeUnregisteredWidgets: () => {
      const items = new Map(get().items)
      for (const item of get().items.values()) {
        if (item.type === 'widget' && !getWidgetById(item.widgetId)) items.delete(item.id)
      }
      if (items.size < get().items.size) setItems(items)
    },

    updateItemPosition: (itemId, position) => {
      const { items } = get()
      const item = items.get(itemId)
      if (!item || !isValidGridPosition(position.x, position.y)) return
      // The person moved it there, so that is also where it returns to.
      setItems(new Map(items).set(itemId, { ...item, position, preferredPosition: position }))
    },

    resizeWidget: (itemId, sizeVariant) => {
      const items = resizeWidgetInLayout(get().items, itemId, sizeVariant)
      if (items) setItems(items)
      return items !== null
    },

    repositionOutOfBoundsItems: () => setItems(fitItemsToGrid(get().items)),

    initializeDefaults: items => {
      if (get().items.size === 0 && items.length > 0) {
        setItems(new Map(items.map(item => [item.id, item])))
      }
    },

    getAllItems: () => Array.from(get().items.values()),

    isPositionOccupied: (position, size, excludeId, options) =>
      isPositionOccupied(get().items, position, size, excludeId, options),

    selectItem: itemId => set({ selectedItemId: itemId }),
    clearSelection: () => set({ selectedItemId: null }),

    reorderCatalog: orderedWidgetIds => {
      const registered = new Set(getCatalogIds())
      const widgetCatalogOrder = Array.from(new Set(orderedWidgetIds)).filter(id =>
        registered.has(id)
      )
      set({ widgetCatalogOrder })
      saveCatalogOrder(widgetCatalogOrder)
    },

    // NOTE: returns a fresh array each call — do NOT call inside a React selector
    // (useStore(s => s.getOrderedCatalogIds())) or it will loop. Subscribe to
    // widgetCatalogOrder and useMemo instead.
    getOrderedCatalogIds: () => {
      const registered = getCatalogIds()
      const saved = get().widgetCatalogOrder.filter(id => registered.includes(id))
      return Array.from(new Set([...saved, ...registered]))
    },
  }
})
