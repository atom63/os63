// Widget Registry for Agent Chat
// Defines available widgets that can be injected into conversations

import { type WidgetDefinition } from '@atom63/os63/widgets'
import { widgetCatalog } from '@os63/widgets'

/** Default taskbar catalog order and preview sizes (via each entry's defaultSize). */
export const defaultWidgetCatalogOrder = [
  'local-time',
  'weather',
  'location',
  'sticky-note',
] as const

// Widget registry - add your widgets here
export const widgetRegistry: WidgetDefinition[] = [
  // Taskbar catalog (order matches defaultWidgetCatalogOrder)
  {
    ...widgetCatalog['local-time'],
    component: () => import('@/os/widgets/local-time-widget').then(m => m.LocalTimeWidget),
    desktopWidget: true,
  },
  {
    ...widgetCatalog.weather,
    component: () => import('@/os/widgets/weather-widget').then(m => m.WeatherWidget),
    desktopWidget: true,
  },
  {
    ...widgetCatalog.location,
    component: () => import('@/os/widgets/location-widget').then(m => m.LocationWidget),
    desktopWidget: true,
  },
  {
    ...widgetCatalog['sticky-note'],
    component: () => import('@/os/widgets/sticky-note-widget').then(m => m.StickyNoteWidget),
    desktopWidget: true,
  },
]
