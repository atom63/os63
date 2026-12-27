import { describe, expect, it } from 'vitest'
import { type CatalogDragData, isCatalogDragData, isInstanceDragData } from './payload'

describe('widget dnd payload', () => {
  it('identifies catalog drag data', () => {
    const data: CatalogDragData = { kind: 'catalog', widgetId: 'clock', size: 'small' }
    expect(isCatalogDragData(data)).toBe(true)
    expect(isInstanceDragData(data)).toBe(false)
  })

  it('identifies instance drag data', () => {
    const data = {
      kind: 'instance' as const,
      item: {
        id: 'w1',
        type: 'widget' as const,
        widgetId: 'clock',
        position: { x: 0, y: 0 },
        sizeVariant: 'small' as const,
      },
    }
    expect(isInstanceDragData(data)).toBe(true)
    expect(isCatalogDragData(data)).toBe(false)
  })

  it('treats unknown data as neither', () => {
    expect(isCatalogDragData(undefined)).toBe(false)
    expect(isInstanceDragData({ foo: 'bar' })).toBe(false)
  })
})
