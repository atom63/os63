import { describe, expect, it } from 'vitest'
import { widgetCatalog } from './widget-catalog'

describe('widgetCatalog', () => {
  it('provides metadata for every shipped component widget', () => {
    const ids = Object.keys(widgetCatalog)
    expect(ids).toEqual(['local-time', 'location', 'weather', 'sticky-note'])
  })

  it('keys each entry by its own id and carries searchable text', () => {
    for (const [id, entry] of Object.entries(widgetCatalog)) {
      expect(entry.id).toBe(id)
      expect(entry.name.length).toBeGreaterThan(0)
      expect(entry.description.length).toBeGreaterThan(0)
      expect(entry.keywords.length).toBeGreaterThan(0)
      expect(entry.supportedSizes).toContain(entry.defaultSize)
    }
  })

  it('gives every widget all three grid sizes', () => {
    // 1×1 is the smallest legible tile, so every widget answers for it, and 2×1 and 2×2 add room.
    for (const entry of Object.values(widgetCatalog)) {
      expect(entry.supportedSizes, entry.id).toEqual(['small', 'medium', 'large'])
    }
  })
})
