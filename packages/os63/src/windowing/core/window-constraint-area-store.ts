import { readWindowConstraintArea, type WindowConstraintArea } from './constants/layout'

export { readWindowConstraintArea } from './constants/layout'
export type { WindowConstraintArea } from './constants/layout'

const listeners = new Set<() => void>()
let cleanupConstraintListeners: (() => void) | null = null
let constraintAreaSnapshot = readWindowConstraintArea()

function constraintAreasEqual(current: WindowConstraintArea, next: WindowConstraintArea): boolean {
  return (
    current.width === next.width &&
    current.height === next.height &&
    current.insets.topInset === next.insets.topInset &&
    current.insets.bottomInset === next.insets.bottomInset &&
    current.insets.titleBarHeight === next.insets.titleBarHeight &&
    current.insets.dockHeight === next.insets.dockHeight &&
    current.insets.taskbarHeight === next.insets.taskbarHeight &&
    current.insets.safeAreaBottom === next.insets.safeAreaBottom
  )
}

function publishConstraintArea(): void {
  const nextConstraintArea = readWindowConstraintArea()
  if (constraintAreasEqual(constraintAreaSnapshot, nextConstraintArea)) {
    return
  }

  constraintAreaSnapshot = nextConstraintArea
  for (const listener of listeners) {
    listener()
  }
}

function observeChromeElements(
  resizeObserver: ResizeObserver,
  observedElements: Set<Element>
): void {
  for (const selector of [
    '[data-slot="desktop-window-stage"]',
    '[data-slot="desktop-menu-bar"]',
    '[data-slot="os-launcher-container"]',
  ] as const) {
    const element = document.querySelector(selector)
    if (!element || observedElements.has(element)) {
      continue
    }

    resizeObserver.observe(element)
    observedElements.add(element)
  }
}

function attachConstraintListeners(): void {
  if (cleanupConstraintListeners || typeof globalThis.window === 'undefined') {
    return
  }

  constraintAreaSnapshot = readWindowConstraintArea()
  const observedElements = new Set<Element>()
  const resizeObserver = new ResizeObserver(() => {
    publishConstraintArea()
  })

  const refreshChromeObservers = () => {
    observeChromeElements(resizeObserver, observedElements)
    publishConstraintArea()
  }

  refreshChromeObservers()

  const desktopRoot = document.querySelector('[data-slot="desktop-root"]')
  const mutationObserver = new MutationObserver(refreshChromeObservers)
  if (desktopRoot) {
    // Not the subtree: the menu bar and the launcher come and go as children of the root, and
    // measuring on every change inside an app makes the browser lay out the page each time.
    mutationObserver.observe(desktopRoot, {
      attributes: true,
      attributeFilter: ['data-os-system', 'data-os63-system'],
      childList: true,
    })
  }

  globalThis.window.addEventListener('resize', publishConstraintArea)
  globalThis.window.visualViewport?.addEventListener('resize', publishConstraintArea)

  cleanupConstraintListeners = () => {
    resizeObserver.disconnect()
    mutationObserver.disconnect()
    globalThis.window.removeEventListener('resize', publishConstraintArea)
    globalThis.window.visualViewport?.removeEventListener('resize', publishConstraintArea)
  }
}

export function subscribeWindowConstraintArea(listener: () => void): () => void {
  listeners.add(listener)
  attachConstraintListeners()

  return () => {
    listeners.delete(listener)
    if (listeners.size === 0 && cleanupConstraintListeners) {
      cleanupConstraintListeners()
      cleanupConstraintListeners = null
    }
  }
}

export function getWindowConstraintAreaSnapshot(): WindowConstraintArea {
  return constraintAreaSnapshot
}
