/**
 * Catalog Order Persistence
 * Persists the user's ordering of the widget catalog (by widget type id).
 */
import { createOs63Storage } from '../core/storage'

const storage = createOs63Storage<string[]>('widget-catalog-order', { version: 2 })

export const saveCatalogOrder = storage.write

export function loadCatalogOrder(): string[] {
  const order: unknown = storage.read()
  if (!Array.isArray(order)) return []
  return Array.from(new Set(order.filter(id => typeof id === 'string')))
}
