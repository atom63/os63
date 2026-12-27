import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { loadCatalogOrder, saveCatalogOrder } from './catalog-order-storage'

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

beforeEach(() => {
  vi.stubGlobal('localStorage', createLocalStorageMock())
})

afterEach(() => {
  try {
    localStorage.clear()
  } catch {}
  vi.unstubAllGlobals()
})

describe('catalog order storage', () => {
  it('returns an empty array when nothing is stored', () => {
    expect(loadCatalogOrder()).toEqual([])
  })

  it('round-trips a saved order', () => {
    saveCatalogOrder(['weather', 'clock', 'notes'])
    expect(loadCatalogOrder()).toEqual(['weather', 'clock', 'notes'])
  })
})
