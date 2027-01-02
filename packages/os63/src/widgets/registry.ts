/**
 * Widget Registry
 * Provides both a factory function (for Os63Provider) and global singleton
 * functions used internally by desktop-items-store, desktop-widget, etc.
 */

import type { WidgetDefinition } from './types'

/** Global widget registry — populated at runtime by the host app */
let _registry: WidgetDefinition[] = []
/** Widgets made on this desktop, by id. Each is its own definition, and none is in the gallery. */
const _made = new Map<string, WidgetDefinition>()

export function registerWidgets(definitions: WidgetDefinition[]): void {
  _registry = definitions
}

/** Adds a widget that was made here. The host does so before the desktop is drawn, as it keeps them. */
export function registerMadeWidget(definition: WidgetDefinition): void {
  _made.set(definition.id, definition)
}

export function getWidgetById(widgetId: string): WidgetDefinition | undefined {
  return _registry.find(w => w.id === widgetId) ?? _made.get(widgetId)
}

export function getAllWidgets(): WidgetDefinition[] {
  return _registry
}

export function isDesktopWidget(definition: WidgetDefinition): boolean {
  return definition.desktopWidget === true
}
