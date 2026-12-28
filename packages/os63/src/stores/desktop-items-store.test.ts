import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getMaxGridColumns, getMaxGridRows } from '../core/constants/desktop-grid'
import { registerWidgets } from '../widgets/registry'
import type { WidgetDefinition } from '../widgets/types'
import { loadCatalogOrder } from './catalog-order-storage'
import { getFileItemId, useDesktopItemsStore } from './desktop-items-store'

// jsdom provides globalThis.localStorage as a stub object without setItem/getItem.
// Replace it with an in-memory implementation so storage helpers work in tests.
const createLocalStorageMock = () => {
  const store: Record<string, string> = {}
  return {
    getItem: (key: string) => store[key] ?? null,
    setItem: (key: string, value: string) => {
      store[key] = value
    },
    removeItem: (key: string) => {
      delete store[key]
    },
    clear: () => {
      for (const key of Object.keys(store)) {
        delete store[key]
      }
    },
    get length() {
      return Object.keys(store).length
    },
    key: (index: number) => Object.keys(store)[index] ?? null,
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

beforeEach(() => {
  vi.stubGlobal('localStorage', createLocalStorageMock())
  registerWidgets([testWidget])
  clearItems()
})

afterEach(() => {
  registerWidgets([])
  clearItems()
  try {
    localStorage.clear()
  } catch {}
  vi.unstubAllGlobals()
})

describe('addWidgetInstance', () => {
  it('creates a widget instance using the widget default size when no size is given', () => {
    const created = useDesktopItemsStore.getState().addWidgetInstance('test-widget')

    expect(created).not.toBeNull()
    expect(created?.type).toBe('widget')
    expect(created?.widgetId).toBe('test-widget')
    expect(created?.sizeVariant).toBe('medium')

    const items = useDesktopItemsStore.getState().getAllItems()
    expect(items).toHaveLength(1)
    expect(items[0]).toMatchObject({ widgetId: 'test-widget', sizeVariant: 'medium' })
  })

  it('honours an explicit size variant', () => {
    const created = useDesktopItemsStore.getState().addWidgetInstance('test-widget', 'small')
    expect(created?.sizeVariant).toBe('small')
  })

  it('places the instance at a requested free position', () => {
    const created = useDesktopItemsStore
      .getState()
      .addWidgetInstance('test-widget', 'small', { x: 0, y: 0 })
    expect(created?.position).toEqual({ x: 0, y: 0 })
    expect(created?.preferredPosition).toEqual({ x: 0, y: 0 })
  })

  it('returns null and adds nothing when no widget definition is registered', () => {
    registerWidgets([])
    const created = useDesktopItemsStore.getState().addWidgetInstance('missing-widget')
    expect(created).toBeNull()
    expect(useDesktopItemsStore.getState().getAllItems()).toHaveLength(0)
  })

  it('ignores a requested position whose footprint exceeds the grid bounds', () => {
    // A high x/y far beyond any plausible jsdom viewport-derived grid extent.
    const outOfBounds = { x: 500, y: 500 }
    const created = useDesktopItemsStore
      .getState()
      .addWidgetInstance('test-widget', 'large', outOfBounds)

    expect(created).not.toBeNull()
    expect(created?.position).not.toEqual(outOfBounds)
    // Relocated to a valid in-bounds cell, not placed out of bounds.
    expect(created?.position.x).toBeGreaterThanOrEqual(0)
    expect(created?.position.y).toBeGreaterThanOrEqual(0)
  })

  it('ignores a requested position with negative coordinates', () => {
    const negative = { x: -3, y: -2 }
    const created = useDesktopItemsStore
      .getState()
      .addWidgetInstance('test-widget', 'small', negative)

    expect(created).not.toBeNull()
    expect(created?.position).not.toEqual(negative)
    expect(created?.position.x).toBeGreaterThanOrEqual(0)
    expect(created?.position.y).toBeGreaterThanOrEqual(0)
  })

  it('falls back to an available position when the requested position is occupied', () => {
    const first = useDesktopItemsStore
      .getState()
      .addWidgetInstance('test-widget', 'small', { x: 0, y: 0 })
    expect(first?.position).toEqual({ x: 0, y: 0 })

    const second = useDesktopItemsStore
      .getState()
      .addWidgetInstance('test-widget', 'small', { x: 0, y: 0 })
    expect(second).not.toBeNull()
    expect(second?.position).not.toEqual({ x: 0, y: 0 })
  })
})

describe('addWidgetInstance placement', () => {
  it('returns null when the grid is full and placement is required (default)', () => {
    const original = window.innerWidth
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 40 })
    try {
      const created = useDesktopItemsStore.getState().addWidgetInstance('test-widget', 'small')
      expect(created).toBeNull()
    } finally {
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: original })
    }
  })

  it('still creates the instance at a fallback position when requirePlacement is false', () => {
    const original = window.innerWidth
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 40 })
    try {
      const created = useDesktopItemsStore
        .getState()
        .addWidgetInstance('test-widget', 'small', undefined, { requirePlacement: false })
      expect(created).not.toBeNull()
      expect(created?.widgetId).toBe('test-widget')
      expect(
        useDesktopItemsStore
          .getState()
          .getAllItems()
          .some(i => i.id === created?.id)
      ).toBe(true)
    } finally {
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: original })
    }
  })
})

describe('catalog order', () => {
  const defs: WidgetDefinition[] = [
    {
      id: 'w-a',
      name: 'A',
      description: '',
      keywords: [],
      component: () => Promise.resolve(() => null),
      defaultSize: 'small',
      desktopWidget: true,
      supportedSizes: ['small'],
    },
    {
      id: 'w-b',
      name: 'B',
      description: '',
      keywords: [],
      component: () => Promise.resolve(() => null),
      defaultSize: 'small',
      desktopWidget: true,
      supportedSizes: ['small'],
    },
    {
      id: 'w-c',
      name: 'C',
      description: '',
      keywords: [],
      component: () => Promise.resolve(() => null),
      defaultSize: 'small',
      desktopWidget: true,
      supportedSizes: ['small'],
    },
    {
      id: 'w-content',
      name: 'Content',
      description: '',
      keywords: [],
      component: () => Promise.resolve(() => null),
      defaultSize: 'small',
      kind: 'content',
      supportedSizes: ['small'],
    },
  ]

  it('defaults to registry order when nothing is saved', () => {
    registerWidgets(defs)
    useDesktopItemsStore.setState(state => {
      state.widgetCatalogOrder = []
      return state
    })
    expect(useDesktopItemsStore.getState().getOrderedCatalogIds()).toEqual(['w-a', 'w-b', 'w-c'])
  })

  it('applies the saved order and appends new registry ids at the end', () => {
    registerWidgets(defs)
    useDesktopItemsStore.getState().reorderCatalog(['w-c', 'w-a'])
    expect(useDesktopItemsStore.getState().getOrderedCatalogIds()).toEqual(['w-c', 'w-a', 'w-b'])
  })

  it('ignores ids that are not registered', () => {
    registerWidgets(defs)
    useDesktopItemsStore.getState().reorderCatalog(['w-b', 'ghost', 'w-a'])
    expect(useDesktopItemsStore.getState().getOrderedCatalogIds()).toEqual(['w-b', 'w-a', 'w-c'])
  })

  it('ignores registered widgets that are not desktop widgets', () => {
    registerWidgets(defs)
    useDesktopItemsStore.getState().reorderCatalog(['w-content', 'w-b', 'w-a'])
    expect(useDesktopItemsStore.getState().getOrderedCatalogIds()).toEqual(['w-b', 'w-a', 'w-c'])
    expect(loadCatalogOrder()).toEqual(['w-b', 'w-a'])
  })

  it('de-duplicates repeated ids in the requested order', () => {
    registerWidgets(defs)
    useDesktopItemsStore.getState().reorderCatalog(['w-c', 'w-c', 'w-a'])
    expect(useDesktopItemsStore.getState().getOrderedCatalogIds()).toEqual(['w-c', 'w-a', 'w-b'])
  })

  it('persists the catalog order', () => {
    registerWidgets(defs)
    useDesktopItemsStore.getState().reorderCatalog(['w-b', 'w-a'])
    expect(loadCatalogOrder()).toEqual(['w-b', 'w-a'])
  })
})

describe('removeUnregisteredWidgets', () => {
  it('drops saved widgets the host no longer registers and keeps the rest', () => {
    const { addWidgetInstance, initializeDefaults, removeUnregisteredWidgets } =
      useDesktopItemsStore.getState()
    initializeDefaults([
      {
        id: 'widget-gone',
        type: 'widget',
        widgetId: 'gone',
        sizeVariant: 'small',
        position: { x: 4, y: 0 },
      },
      { id: 'desktop-notes', type: 'app', appId: 'notes', position: { x: 8, y: 0 } },
    ])
    const kept = addWidgetInstance('test-widget', 'small', { x: 0, y: 0 })

    removeUnregisteredWidgets()

    expect([...useDesktopItemsStore.getState().items.keys()]).toEqual(['desktop-notes', kept?.id])
  })
})

describe('files on the desktop', () => {
  const place = (fileId: string) =>
    useDesktopItemsStore.getState().items.get(getFileItemId(fileId))?.position

  it('gives new files places from the top right down, and forgets files that are gone', () => {
    const { syncFiles } = useDesktopItemsStore.getState()
    syncFiles(['a', 'b'])
    const first = place('a')
    expect(first?.y).toBe(0)
    expect(place('b')).toEqual({ x: first?.x, y: 1 })
    syncFiles(['b'])
    expect(place('a')).toBeUndefined()
    expect(place('b')).toEqual({ x: first?.x, y: 1 })
  })

  it('puts a file back where it was when it returns', () => {
    const { placeFile, syncFiles } = useDesktopItemsStore.getState()
    syncFiles(['c'])
    placeFile('c', { x: 1, y: 2 })
    expect(place('c')).toEqual({ x: 1, y: 2 })
    syncFiles([])
    syncFiles(['c'])
    expect(place('c')).toEqual({ x: 1, y: 2 })
  })

  it('still sets up a first desktop that already has files', () => {
    const { initializeDefaults, syncFiles } = useDesktopItemsStore.getState()
    syncFiles(['d'])
    initializeDefaults([{ appId: 'finder', id: 'app', position: { x: 0, y: 0 }, type: 'app' }])
    expect(useDesktopItemsStore.getState().items.has('app')).toBe(true)
    expect(place('d')).toBeDefined()
    initializeDefaults([{ appId: 'notes', id: 'later', position: { x: 0, y: 1 }, type: 'app' }])
    expect(useDesktopItemsStore.getState().items.has('later')).toBe(false)
  })

  it('shows a file that had no room as soon as there is some', () => {
    const { syncFiles } = useDesktopItemsStore.getState()
    const cells = getMaxGridColumns() * getMaxGridRows()
    const ids = Array.from({ length: cells + 1 }, (_, index) => `full-${index}`)
    const isHidden = () =>
      useDesktopItemsStore.getState().items.get(getFileItemId(`full-${cells}`))?.hidden
    syncFiles(ids)
    expect(isHidden()).toBe(true)
    syncFiles(ids.slice(1))
    expect(isHidden()).toBe(false)
  })
})
