import type { DesktopItem, WidgetSize } from '../../items/types'

export interface CatalogDragData {
  kind: 'catalog'
  widgetId: string
  size: WidgetSize
}

export interface InstanceDragData {
  kind: 'instance'
  item: DesktopItem
}

export function isCatalogDragData(data: unknown): data is CatalogDragData {
  return (
    typeof data === 'object' && data !== null && (data as { kind?: unknown }).kind === 'catalog'
  )
}

export function isInstanceDragData(data: unknown): data is InstanceDragData {
  return (
    typeof data === 'object' && data !== null && (data as { kind?: unknown }).kind === 'instance'
  )
}
