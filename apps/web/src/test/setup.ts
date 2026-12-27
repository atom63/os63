import '@testing-library/jest-dom/vitest'
import { vi } from 'vitest'

// Iconify resolves uncached icons asynchronously and can update React after jsdom teardown.
vi.mock('@iconify/react', () => ({ Icon: () => null }))

const storage = new Map<string, string>()
const localStorageMock = {
  clear: () => storage.clear(),
  getItem: (key: string) => storage.get(key) ?? null,
  key: (index: number) => Array.from(storage.keys())[index] ?? null,
  removeItem: (key: string) => storage.delete(key),
  setItem: (key: string, value: string) => storage.set(key, value),
  get length() {
    return storage.size
  },
}

Object.defineProperty(window, 'localStorage', {
  configurable: true,
  value: localStorageMock,
})

Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: localStorageMock,
})
