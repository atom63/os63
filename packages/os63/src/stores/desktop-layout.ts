/**
 * Desktop Layout
 * Pure functions that rearrange the desktop: a widget takes a new size, or the
 * grid itself changes. Each takes the items and returns a new map, or the same
 * map when nothing moves.
 */

import type { DesktopItem, WidgetDesktopItem, WidgetSize } from '../core/desktop-item-types'
import { getItemSize, getWidgetGridSize } from '../core/desktop-item-types'
import { getWidgetById } from '../widgets/registry'
import {
  clampToGrid,
  findNearestAvailablePosition,
  getBlockingItems,
  isOnGrid,
  isPositionOccupied,
} from './desktop-grid-collision'

type Items = Map<string, DesktopItem>

const SIZES_LARGEST_FIRST: WidgetSize[] = ['large', 'medium', 'small']

/** Give a widget a new size, making room for it if needed. Null when there is no room. */
export function resizeWidgetInLayout(
  items: Items,
  itemId: string,
  sizeVariant: WidgetSize
): Items | null {
  const widget = items.get(itemId)
  if (widget?.type !== 'widget') return null

  const size = getWidgetGridSize(sizeVariant)
  // The person chose this size, so where it lands is where they want it.
  const placeWidget = (position: DesktopItem['position']) =>
    new Map(items).set(itemId, {
      ...widget,
      sizeVariant,
      position,
      preferredPosition: { ...position },
    })

  // In place, else the nearest free spot
  const freePosition = findNearestAvailablePosition(items, widget.position, size, itemId)
  if (freePosition) return placeWidget(freePosition)

  // Else keep the widget where it is and move what it covers out of the way
  const position = clampToGrid(widget.position, size)
  if (!isOnGrid(position, size)) return null

  const next = placeWidget(position)
  for (const blocker of getBlockingItems(items, position, size, itemId)) {
    const blockerPosition = findNearestAvailablePosition(
      next,
      blocker.position,
      getItemSize(blocker),
      blocker.id
    )
    if (!blockerPosition) return null
    next.set(blocker.id, {
      ...blocker,
      position: blockerPosition,
      preferredPosition: blocker.preferredPosition ?? blocker.position,
    })
  }
  return next
}

/**
 * Fit the desktop to the current grid. Items that fell off move to the nearest
 * free spot, else widgets shrink, else the item hides; once there is room again
 * items come back, regrow and return to where the person put them.
 */
export function fitItemsToGrid(current: Items): Items {
  const items = new Map(current)
  const moved = new Set<string>()

  const update = <T extends DesktopItem>(item: T, changes: Partial<T>) => {
    items.set(item.id, {
      ...item,
      preferredPosition: item.preferredPosition ?? item.position,
      ...changes,
    })
    moved.add(item.id)
  }
  const isFree = (item: DesktopItem, position: DesktopItem['position'], size = getItemSize(item)) =>
    isOnGrid(position, size) && !isPositionOccupied(items, position, size, item.id)
  const findNearest = (
    item: DesktopItem,
    from: DesktopItem['position'],
    size = getItemSize(item)
  ) => findNearestAvailablePosition(items, clampToGrid(from, size), size, item.id)

  /** Items off the grid, smallest first and then from the top left */
  const getStranded = () => {
    const area = (item: DesktopItem) => getItemSize(item).width * getItemSize(item).height
    const order = (item: DesktopItem) => item.position.y * 100 + item.position.x
    return Array.from(items.values())
      .filter(item => !item.hidden && !isOnGrid(item.position, getItemSize(item)))
      .sort((a, b) => area(a) - area(b) || order(a) - order(b))
  }

  for (const item of getStranded()) {
    const position = findNearest(item, item.position)
    if (position) update(item, { position })
  }

  for (const item of getStranded()) {
    if (item.type === 'widget') shrinkToFit(item)
  }

  for (const item of getStranded()) {
    update(item, { hidden: true })
  }

  for (const item of Array.from(items.values())) {
    if (!item.hidden || moved.has(item.id)) continue
    const preferred = item.preferredPosition ?? item.position
    const position = isFree(item, preferred) ? preferred : findNearest(item, { x: 0, y: 0 })
    if (position) update(item, { hidden: false, position })
  }

  for (const item of Array.from(items.values())) {
    if (item.type !== 'widget' || !item.originalSizeVariant || item.hidden) continue
    const size = getWidgetGridSize(item.originalSizeVariant)
    const position = findNearest(item, item.position, size)
    if (position) {
      update(item, {
        sizeVariant: item.originalSizeVariant,
        originalSizeVariant: undefined,
        position,
      })
    }
  }

  for (const item of Array.from(items.values())) {
    const preferred = item.preferredPosition
    if (item.hidden || moved.has(item.id) || !preferred) continue
    const isHome = item.position.x === preferred.x && item.position.y === preferred.y
    if (!isHome && isFree(item, preferred)) update(item, { position: preferred })
  }

  return moved.size > 0 ? items : current

  function shrinkToFit(widget: WidgetDesktopItem) {
    const supported = getWidgetById(widget.widgetId)?.supportedSizes ?? []
    const smallerSizes = SIZES_LARGEST_FIRST.slice(
      SIZES_LARGEST_FIRST.indexOf(widget.sizeVariant) + 1
    )
    for (const sizeVariant of smallerSizes) {
      if (!supported.includes(sizeVariant)) continue
      const position = findNearest(widget, widget.position, getWidgetGridSize(sizeVariant))
      if (position) {
        update(widget, {
          sizeVariant,
          originalSizeVariant: widget.originalSizeVariant ?? widget.sizeVariant,
          position,
        })
        return
      }
    }
  }
}
