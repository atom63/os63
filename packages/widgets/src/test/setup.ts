import { cleanup } from '@testing-library/react'
import { afterEach, beforeEach } from 'vitest'
import '@testing-library/jest-dom/vitest'

// jsdom ships no IntersectionObserver, and @atom63/ui-react/media's lazy Image
// constructs one during mount — an unstubbed render throws before it paints.
// Same noop the ui-react and agent suites install.
class NoopObserver {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
  takeRecords(): [] {
    return []
  }
}
globalThis.IntersectionObserver ??= NoopObserver as unknown as typeof IntersectionObserver

// jsdom ships no ResizeObserver either, and motion-player's dot marquee
// measures its viewport with one on mount. Same noop: these tests assert
// structure and copy, never a measured layout.
globalThis.ResizeObserver ??= NoopObserver as unknown as typeof ResizeObserver

// jsdom ships no matchMedia, and any widget reaching @atom63/ui-react/media
// pulls in useIsMobile, which calls it during mount. Desktop is the honest
// default: every widget size in this suite is a desktop footprint.
if (!window.matchMedia) {
  window.matchMedia = (query: string) =>
    ({
      addEventListener: () => undefined,
      addListener: () => undefined,
      dispatchEvent: () => false,
      matches: false,
      media: query,
      onchange: null,
      removeEventListener: () => undefined,
      removeListener: () => undefined,
    }) as MediaQueryList
}

// The files of a worker share one jsdom (`isolate: false`), so what one file stored would reach the next.
beforeEach(() => {
  localStorage.clear()
})

afterEach(() => {
  cleanup()
})
