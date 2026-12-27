import '@testing-library/jest-dom/vitest'

// jsdom lacks these observers, which the transcript's auto-scroll and the
// scroll-area primitive attach in effects.
class NoopObserver {
  disconnect(): void {}
  observe(): void {}
  takeRecords(): [] {
    return []
  }
  unobserve(): void {}
}
globalThis.ResizeObserver ??= NoopObserver as unknown as typeof ResizeObserver
globalThis.IntersectionObserver ??= NoopObserver as unknown as typeof IntersectionObserver

// jsdom lacks the Web Animations API the scroll-area viewport polls on a timer.
if (typeof Element !== 'undefined' && typeof Element.prototype.getAnimations !== 'function') {
  Element.prototype.getAnimations = () => []
}
