import fc from 'fast-check'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import type { DesktopItem, WidgetSize } from '../core/desktop-item-types'
import { getItemSize } from '../core/desktop-item-types'
import { registerWidgets } from '../widgets/registry'
import { findNextAvailablePosition, getBlockingItems, isOnGrid } from './desktop-grid-collision'
import { fitItemsToGrid, resizeWidgetInLayout } from './desktop-layout'

const grid = { cols: 12, rows: 7 }

vi.mock('../core/constants/desktop-grid', () => ({
  getMaxGridColumns: () => grid.cols,
  getMaxGridRows: () => grid.rows,
}))

const sizeArb = fc.constantFrom<WidgetSize>('small', 'medium', 'large')
const gridArb = fc.record({
  cols: fc.integer({ min: 2, max: 16 }),
  rows: fc.integer({ min: 2, max: 9 }),
})

// A desktop packed the way the store packs one, on the 12 × 7 grid.
const itemsArb = fc
  .array(fc.oneof(sizeArb, fc.constant('app' as const)), { minLength: 1, maxLength: 14 })
  .map(kinds => {
    Object.assign(grid, { cols: 12, rows: 7 })
    const items = new Map<string, DesktopItem>()
    for (const [index, kind] of kinds.entries()) {
      const id = `item-${index}`
      const origin = { x: 0, y: 0 }
      const item: DesktopItem =
        kind === 'app'
          ? { id, type: 'app', appId: id, position: origin }
          : { id, type: 'widget', widgetId: 'test-widget', sizeVariant: kind, position: origin }
      const position = findNextAvailablePosition(items, getItemSize(item))
      if (position) items.set(id, { ...item, position })
    }
    return items
  })

function expectTidy(items: Map<string, DesktopItem>) {
  for (const item of items.values()) {
    if (item.hidden) continue
    const size = getItemSize(item)
    expect(isOnGrid(item.position, size)).toBe(true)
    expect(getBlockingItems(items, item.position, size, item.id)).toEqual([])
  }
}

beforeAll(() => {
  registerWidgets([
    {
      id: 'test-widget',
      name: 'Test Widget',
      description: '',
      keywords: [],
      component: () => Promise.resolve(() => null),
      defaultSize: 'small',
      supportedSizes: ['small', 'medium', 'large'],
    },
  ])
})
afterAll(() => registerWidgets([]))

// The earlier layout code broke this: two widgets that regrew in one pass could
// land on each other, and a resize at the edge of a full desktop left the widget
// partly off screen.
it('keeps every item on the desktop and clear of the others through resizes', () => {
  fc.assert(
    fc.property(
      itemsArb,
      fc.array(fc.oneof(gridArb, fc.record({ item: fc.nat(13), size: sizeArb })), {
        minLength: 1,
        maxLength: 6,
      }),
      (start, steps) => {
        let items = start
        for (const step of steps) {
          if ('cols' in step) {
            Object.assign(grid, step)
            items = fitItemsToGrid(items)
          } else {
            const target = items.get(`item-${step.item}`)
            if (!target || target.hidden) continue
            items = resizeWidgetInLayout(items, target.id, step.size) ?? items
          }
          expect(items.size).toBe(start.size)
          expectTidy(items)
        }
      }
    ),
    { numRuns: 500 }
  )
})

it('leaves a desktop that already fits alone', () => {
  fc.assert(
    fc.property(itemsArb, items => {
      expect(fitItemsToGrid(items)).toBe(items)
    })
  )
})

it('brings an item back to its place and size when the room returns', () => {
  Object.assign(grid, { cols: 12, rows: 7 })
  const items = new Map<string, DesktopItem>([
    [
      'widget',
      {
        id: 'widget',
        type: 'widget',
        widgetId: 'test-widget',
        sizeVariant: 'large',
        position: { x: 6, y: 1 },
      },
    ],
  ])

  Object.assign(grid, { cols: 3, rows: 7 })
  const narrow = fitItemsToGrid(items)
  expect(narrow.get('widget')).toMatchObject({ sizeVariant: 'small' })

  Object.assign(grid, { cols: 12, rows: 7 })
  const wide = fitItemsToGrid(fitItemsToGrid(narrow))
  expect(wide.get('widget')).toMatchObject({ sizeVariant: 'large', position: { x: 6, y: 1 } })
})
