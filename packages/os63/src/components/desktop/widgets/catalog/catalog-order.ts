/** Move `movingId` to just before `targetId` in `order`. Returns `order` unchanged if either id is absent. */
export function moveBefore(order: string[], movingId: string, targetId: string): string[] {
  if (movingId === targetId) {
    return order
  }
  const without = order.filter(id => id !== movingId)
  const index = without.indexOf(targetId)
  if (index === -1) {
    return order
  }
  return [...without.slice(0, index), movingId, ...without.slice(index)]
}

/** Droppable id for a catalog entry. */
export function catalogDropId(widgetId: string): string {
  return `catalog-drop-${widgetId}`
}

/** Returns the widget id if `id` is a catalog droppable id, else null. */
export function parseCatalogDropId(id: string): string | null {
  return id.startsWith('catalog-drop-') ? id.slice('catalog-drop-'.length) : null
}
