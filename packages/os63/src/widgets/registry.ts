/**
 * Widget Registry
 * Provides both a factory function (for Os63Provider) and global singleton
 * functions used internally by desktop-items-store, desktop-widget, etc.
 */

import type { WidgetDefinition } from './types'

/** Global widget registry — populated at runtime by the host app */
let _registry: WidgetDefinition[] = []

export function registerWidgets(definitions: WidgetDefinition[]): void {
  _registry = definitions
}

export function getWidgetById(widgetId: string): WidgetDefinition | undefined {
  return _registry.find(w => w.id === widgetId)
}

export function getAllWidgets(): WidgetDefinition[] {
  return _registry
}

export function isDesktopWidget(definition: WidgetDefinition): boolean {
  return definition.desktopWidget === true
}
