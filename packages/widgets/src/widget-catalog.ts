import type { WidgetSize } from '@atom63/ui-react/widgets'

export interface WidgetCatalogEntry {
  defaultSize: WidgetSize
  description: string
  id: string
  keywords: string[]
  name: string
  supportedSizes: WidgetSize[]
}

/** The one source of each widget's metadata. The app binds its component by id. */
export const widgetCatalog = {
  'local-time': {
    id: 'local-time',
    name: 'Local Time',
    description: 'The current time',
    keywords: ['time', 'timezone', 'location', 'clock', 'date'],
    supportedSizes: ['small', 'medium', 'large'],
    defaultSize: 'medium',
  },
  location: {
    id: 'location',
    name: 'Location',
    description: 'A place at a glance — its current conditions and its local time',
    keywords: ['location', 'place', 'city', 'where', 'timezone', 'world clock'],
    supportedSizes: ['small', 'medium', 'large'],
    defaultSize: 'small',
  },
  weather: {
    id: 'weather',
    name: 'Weather',
    description: 'Current conditions and forecast for your city',
    keywords: ['weather', 'temperature', 'forecast', 'sun', 'rain', 'cloud'],
    supportedSizes: ['small', 'medium', 'large'],
    defaultSize: 'small',
  },
  'sticky-note': {
    id: 'sticky-note',
    name: 'Sticky Note',
    description: 'A simple editable note for quick reminders',
    keywords: ['note', 'sticky', 'memo', 'reminder', 'text', 'write'],
    supportedSizes: ['small', 'medium', 'large'],
    defaultSize: 'small',
  },
} satisfies Record<string, WidgetCatalogEntry>

export type WidgetId = keyof typeof widgetCatalog
