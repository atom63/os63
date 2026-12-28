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
import { isMobileViewport } from '../windowing/core/constants/layout'
import {
  findFileSlot,
  findNearestAvailablePosition,
  findNextAvailablePosition,
  isOnGrid,
  isPositionOccupied,
} from './desktop-grid-collision'
import { loadFromStorage, saveToStorage } from './desktop-items-defaults'
import { fitItemsToGrid, resizeWidgetInLayout } from './desktop-layout'

/** Monotonic counter to guarantee unique widget instance IDs within a session */
let _widgetInstanceCounter = 0

interface DesktopItemsStore {
  items: Map<string, DesktopItem>
  /** The file whose name is being edited. */
  renamingFileId: string | null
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
  /** Moves a file to the free cell nearest to a position */
  placeFile: (fileId: string, near: DesktopItemPosition) => void
  removeItem: (itemId: string) => void
  /** Drop saved widgets the host no longer registers */
  removeUnregisteredWidgets: () => void
  reorderCatalog: (orderedWidgetIds: string[]) => void
  /** Rearrange the desktop after the grid changed */
  repositionOutOfBoundsItems: () => void
  /** False when there is no room for the new size */
  resizeWidget: (itemId: string, sizeVariant: WidgetSize) => boolean
  selectItem: (itemId: string | null) => void
  setRenamingFile: (fileId: string | null) => void
  /** Gives each file of the host a place, near `near` for new ones, and drops the places of others */
  syncFiles: (fileIds: readonly string[], near?: DesktopItemPosition | null) => void
  updateItemPosition: (itemId: string, position: DesktopItemPosition) => void
}

/** Where files were before they left the desktop, so that Undo brings them back in place. */
const lastFilePlaces = new Map<string, DesktopItemPosition>()

export const getFileItemId = (fileId: string) => `desktop-file-${fileId}`

/** A free cell for a file, near a place or where new files go. Null when the desktop is full. */
function findFilePlace(items: Map<string, DesktopItem>, near?: DesktopItemPosition | null) {
  // On a phone the widgets are in their drawer, so the cells they are saved on are free.
  const drawn = isMobileViewport()
    ? new Map([...items].filter(([, item]) => item.type !== 'widget'))
    : items
  return near
    ? findNearestAvailablePosition(drawn, near, { width: 1, height: 1 })
    : findFileSlot(drawn)
}

/** Brings back files that had no room, as far as there is room now. True when any came back. */
function showHiddenFiles(items: Map<string, DesktopItem>): boolean {
  let hasChanged = false
  for (const item of [...items.values()]) {
    if (item.type !== 'file' || !item.hidden) continue
    const position = findFilePlace(items)
    if (!position) break
    items.set(item.id, { ...item, hidden: false, position, preferredPosition: position })
    hasChanged = true
  }
  return hasChanged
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
    renamingFileId: null,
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
      showHiddenFiles(items)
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

    initializeDefaults: defaults => {
      // Files come from the host, so a desktop with only files on it has no saved layout either.
      const files = Array.from(get().items.values()).filter(item => item.type === 'file')
      if (files.length < get().items.size || defaults.length === 0) return
      const items = new Map<string, DesktopItem>(defaults.map(item => [item.id, item]))
      // A file under a default is left out, and gets a new place when the files are read.
      for (const file of files) {
        if (!isPositionOccupied(items, file.position)) items.set(file.id, file)
      }
      setItems(items)
    },

    syncFiles: (fileIds, near) => {
      const items = new Map(get().items)
      const wanted = new Set(fileIds)
      let hasChanged = false
      for (const item of get().items.values()) {
        if (item.type !== 'file' || wanted.has(item.fileId)) continue
        lastFilePlaces.set(item.fileId, item.position)
        items.delete(item.id)
        hasChanged = true
      }
      if (showHiddenFiles(items)) hasChanged = true
      for (const fileId of fileIds) {
        const id = getFileItemId(fileId)
        if (items.has(id)) continue
        const position = findFilePlace(items, near ?? lastFilePlaces.get(fileId))
        const place = position ?? { x: 0, y: 0 }
        // With no room left the file waits, hidden, for a free cell. Finder still shows it.
        items.set(id, {
          fileId,
          hidden: position === null,
          id,
          position: place,
          preferredPosition: place,
          type: 'file',
        })
        hasChanged = true
      }
      if (!hasChanged) return
      setItems(items)
      if (!items.has(get().selectedItemId ?? '')) set({ selectedItemId: null })
    },

    placeFile: (fileId, near) => {
      const { items } = get()
      const id = getFileItemId(fileId)
      const position = findNearestAvailablePosition(items, near, { width: 1, height: 1 }, id)
      if (position) get().updateItemPosition(id, position)
    },

    setRenamingFile: fileId => set({ renamingFileId: fileId }),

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
