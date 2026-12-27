import type { DesktopItem } from '@atom63/os63/desktop/types'

export const defaultDesktopItems: DesktopItem[] = [
  {
    id: 'widget-local-time',
    type: 'widget',
    widgetId: 'local-time',
    sizeVariant: 'medium',
    position: { x: 0, y: 0 },
    preferredPosition: { x: 0, y: 0 },
  },
  {
    id: 'widget-weather',
    type: 'widget',
    widgetId: 'weather',
    sizeVariant: 'medium',
    position: { x: 0, y: 2 },
    preferredPosition: { x: 0, y: 2 },
  },
  {
    id: 'widget-sticky-note',
    type: 'widget',
    widgetId: 'sticky-note',
    sizeVariant: 'medium',
    position: { x: 0, y: 4 },
    preferredPosition: { x: 0, y: 4 },
  },
]
