import '@testing-library/jest-dom/vitest'
import { vi } from 'vitest'

// Iconify resolves uncached icons asynchronously and can update React after
// jsdom teardown. Package tests exercise OS chrome, not Iconify's network loader.
vi.mock('@iconify/react', () => ({ Icon: () => null }))

// jsdom lacks ResizeObserver, which the window constraint-area store observes.
if (typeof globalThis.ResizeObserver === 'undefined') {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
}

// jsdom has no Web Animations, and a ScrollArea asks for them in a timer.
Element.prototype.getAnimations ??= () => []
