import type { DesktopItem, WidgetDesktopItem } from '../items/types'

/** Down the rows of the desktop, as it reads on a larger screen. */
const byPlace = (a: DesktopItem, b: DesktopItem) => {
  const from = a.preferredPosition ?? a.position
  const to = b.preferredPosition ?? b.position
  return from.y - to.y || from.x - to.x
}

/**
 * The items of the desktop in the order a phone shows them, widgets apart from icons. An item that has
 * no room on the grid of a larger screen shows too, and a widget that was made smaller for it has its own size.
 */
export function arrangeForPhone(items: Iterable<DesktopItem>): {
  icons: Exclude<DesktopItem, WidgetDesktopItem>[]
  widgets: WidgetDesktopItem[]
} {
  const inOrder = [...items].sort(byPlace)
  return {
    icons: inOrder.filter(item => item.type !== 'widget'),
    widgets: inOrder
      .filter(item => item.type === 'widget')
      .map(widget => ({
        ...widget,
        sizeVariant: widget.originalSizeVariant ?? widget.sizeVariant,
      })),
  }
}
