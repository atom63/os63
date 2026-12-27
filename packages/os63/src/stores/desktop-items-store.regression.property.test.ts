import fc from 'fast-check'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { getMaxGridColumns, getMaxGridRows } from '../core/constants/desktop-grid'
import { getItemSize } from '../core/desktop-item-types'
import type { WidgetSize } from '../core/desktop-item-types'
import { registerWidgets } from '../widgets/registry'
import type { WidgetDefinition } from '../widgets/types'
import { useDesktopItemsStore } from './desktop-items-store'

function memoryStorage() {
  const store = new Map<string, string>()
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, value),
    removeItem: (key: string) => void store.delete(key),
    clear: () => store.clear(),
    get length() {
      return store.size
    },
    key: (index: number) => [...store.keys()][index] ?? null,
  }
}

const testWidget: WidgetDefinition = {
  id: 'test-widget',
  name: 'Test Widget',
  description: 'A widget for tests',
  keywords: [],
  component: () => Promise.resolve(() => null),
  defaultSize: 'medium',
  supportedSizes: ['small', 'medium', 'large'],
}

function clearItems() {
  useDesktopItemsStore.setState(state => {
    state.items.clear()
    state.selectedItemId = null
    return state
  })
}

const originalWidth = window.innerWidth

beforeEach(() => {
  vi.stubGlobal('localStorage', memoryStorage())
  registerWidgets([testWidget])
  clearItems()
})

afterEach(() => {
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: originalWidth })
  registerWidgets([])
  clearItems()
  vi.unstubAllGlobals()
})

const addCommand = fc.record({
  size: fc.constantFrom<WidgetSize>('small', 'medium', 'large'),
  position: fc.option(
    fc.record({ x: fc.integer({ min: -3, max: 24 }), y: fc.integer({ min: -3, max: 14 }) }),
    { nil: undefined }
  ),
})

// d692ad69: addWidgetInstance checked only the requested top-left cell, so a
// widget whose footprint ran past the grid edge was placed half off-screen, and
// the placed position aliased the caller's object. Whatever the viewport and
// whatever positions are asked for, every placed widget must sit wholly inside
// the grid, overlap nothing, and own its position.
it('d692ad69 placed widgets stay inside the desktop and never overlap', () => {
  fc.assert(
    fc.property(
      fc.integer({ min: 200, max: 2000 }),
      fc.array(addCommand, { minLength: 1, maxLength: 20 }),
      (width, commands) => {
        clearItems()
        Object.defineProperty(window, 'innerWidth', { configurable: true, value: width })
        const columns = getMaxGridColumns()
        const rows = getMaxGridRows()

        for (const { size, position } of commands) {
          const requested = position ? { ...position } : undefined
          const created = useDesktopItemsStore
            .getState()
            .addWidgetInstance('test-widget', size, requested)
          if (!created) continue

          // The store keeps its own copy: moving the caller's object moves nothing.
          const placed = { ...created.position }
          if (requested) requested.x += 100
          expect(useDesktopItemsStore.getState().items.get(created.id)?.position).toEqual(placed)
        }

        const items = useDesktopItemsStore.getState().getAllItems()
        for (const item of items) {
          const { width: w, height: h } = getItemSize(item)
          expect(item.position.x).toBeGreaterThanOrEqual(0)
          expect(item.position.y).toBeGreaterThanOrEqual(0)
          expect(item.position.x + w).toBeLessThanOrEqual(columns)
          expect(item.position.y + h).toBeLessThanOrEqual(rows)
        }
        for (let i = 0; i < items.length; i++) {
          for (let j = i + 1; j < items.length; j++) {
            const a = items[i]
            const b = items[j]
            if (!a || !b) continue
            const sa = getItemSize(a)
            const sb = getItemSize(b)
            const overlap =
              a.position.x < b.position.x + sb.width &&
              b.position.x < a.position.x + sa.width &&
              a.position.y < b.position.y + sb.height &&
              b.position.y < a.position.y + sa.height
            expect(overlap).toBe(false)
          }
        }
      }
    ),
    { numRuns: 120 }
  )
})

// 6b8e7d31: the mobile catalog adds widgets without a grid, and a full (or
// zero-width) grid made the add silently do nothing. With placement not
// required, an add for a registered widget always lands.
it('6b8e7d31 an add that does not require placement always creates the widget', () => {
  fc.assert(
    fc.property(
      fc.integer({ min: 0, max: 2000 }),
      fc.array(addCommand, { minLength: 1, maxLength: 20 }),
      (width, commands) => {
        clearItems()
        Object.defineProperty(window, 'innerWidth', { configurable: true, value: width })
        for (const { size, position } of commands) {
          const created = useDesktopItemsStore
            .getState()
            .addWidgetInstance('test-widget', size, position, { requirePlacement: false })
          expect(created).not.toBeNull()
        }
        expect(useDesktopItemsStore.getState().getAllItems()).toHaveLength(commands.length)
      }
    ),
    { numRuns: 60 }
  )
})
