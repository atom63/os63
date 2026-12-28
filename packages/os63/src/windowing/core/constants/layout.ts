/**
 * Layout constants for the OS framework
 * Single source of truth for window positioning and sizing
 */

import type { Position } from '../types'

/**
 * Responsive breakpoints (aligned with Tailwind CSS)
 * Use these for consistent breakpoint behavior across the app
 */
export const BREAKPOINTS = {
  /** Small devices: 640px */
  SM: 640,
  /** Medium devices: 768px */
  MD: 768,
  /** Large devices: 1024px */
  LG: 1024,
  /** Extra large devices: 1280px */
  XL: 1280,
  /** 2X large devices: 1536px */
  '2XL': 1536,
} as const

/**
 * Sidebar responsive breakpoint
 * Below this width: sidebar uses overlay mode (hidden by default)
 * Above this width: sidebar uses inline mode (visible by default)
 */
export const SIDEBAR_OVERLAY_BREAKPOINT = BREAKPOINTS.MD // 768px

/**
 * Height of the title bar / menu bar in pixels
 */
export const TITLE_BAR_HEIGHT = 30

/**
 * Height of the dock in pixels
 */
export const DOCK_HEIGHT = 72

/**
 * Windows-style taskbar height in pixels.
 */
export const TASKBAR_HEIGHT = 48

/**
 * Padding around the windows container in pixels (p-1 = 4px)
 */
export const WINDOWS_PADDING = 4

const DESKTOP_WINDOW_STAGE_SELECTOR = '[data-slot="desktop-window-stage"]'
const OS_LAUNCHER_CONTAINER_SELECTOR = '[data-slot="os-launcher-container"]'

/**
 * Edge padding applied to normal windows on mobile viewports.
 */
export const MOBILE_EDGE_PADDING = 16

interface ViewportSize {
  height: number
  width: number
}

export interface WindowBehaviorInsets {
  bottomInset: number
  dockHeight: number
  safeAreaBottom: number
  taskbarHeight: number
  titleBarHeight: number
  topInset: number
}

export interface WindowBehaviorBounds {
  height: number
  insets: WindowBehaviorInsets
  width: number
  x: number
  y: number
}

/** Window stage constraint rectangle — canonical source for window geometry. */
export interface WindowConstraintArea {
  height: number
  insets: WindowBehaviorInsets
  width: number
}

/** Mobile layout breakpoint (alias of Tailwind `md`). */
export const MOBILE_BREAKPOINT = BREAKPOINTS.MD

/**
 * Viewport size used by OS behavior calculations.
 * visualViewport keeps mobile keyboard / browser chrome changes honest.
 */
const getViewportSize = (): ViewportSize => {
  return {
    width: globalThis.window.innerWidth,
    height: globalThis.window.visualViewport?.height ?? globalThis.window.innerHeight,
  }
}

/** Space kept clear of the home indicator on a phone, in pixels. */
const getSafeAreaBottomInset = (): number =>
  globalThis.window.innerWidth < BREAKPOINTS.MD ? 20 : 0

function getActiveOsSystem(): 'macos' | 'windows' {
  if (typeof document === 'undefined') {
    return 'macos'
  }

  const root = document.querySelector<HTMLElement>('[data-slot="desktop-root"]')
  return root?.dataset.osSystem === 'windows' ? 'windows' : 'macos'
}

function getRenderedChromeHeight(selector: string, fallback: number): number {
  if (typeof document === 'undefined') {
    return fallback
  }

  const element = document.querySelector<HTMLElement>(selector)
  const height = element?.getBoundingClientRect().height

  return height && Number.isFinite(height) ? height : fallback
}

function readInlinePixelSize(value: string | undefined): number | null {
  if (!value) {
    return null
  }

  const parsed = Number.parseFloat(value)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null
}

function getRenderedElementSize(selector: string): ViewportSize | null {
  if (typeof document === 'undefined') {
    return null
  }

  const element = document.querySelector<HTMLElement>(selector)
  if (!element) {
    return null
  }

  const rect = element.getBoundingClientRect()
  const width =
    element.clientWidth ||
    element.offsetWidth ||
    rect.width ||
    readInlinePixelSize(element.style.width)
  const height =
    element.clientHeight ||
    element.offsetHeight ||
    rect.height ||
    readInlinePixelSize(element.style.height)
  if (
    width === null ||
    height === null ||
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    width <= 0 ||
    height <= 0
  ) {
    return null
  }

  return { width, height }
}

/**
 * Measured flex area where window frames are positioned.
 * Prefer this over viewport-minus-chrome math — it reflects the real layout box.
 */
function getWindowStageSize(): ViewportSize | null {
  return getRenderedElementSize(DESKTOP_WINDOW_STAGE_SELECTOR)
}

/**
 * Convert viewport pointer coordinates to the window stage coordinate space.
 */
export function viewportPointToStagePoint(point: Position): Position {
  if (typeof document === 'undefined') {
    return point
  }

  const stage = document.querySelector<HTMLElement>(DESKTOP_WINDOW_STAGE_SELECTOR)
  if (!stage) {
    const insets = getWindowBehaviorInsets()
    return { x: point.x, y: point.y - insets.topInset }
  }

  const rect = stage.getBoundingClientRect()
  return {
    x: point.x - rect.left,
    y: point.y - rect.top,
  }
}

/**
 * Theme-ready OS chrome insets for window positioning and sizing.
 * This is intentionally metric-only for now; future themes can replace these
 * constants without changing drag/resize/window manager call sites.
 */
export const getWindowBehaviorInsets = (): WindowBehaviorInsets => {
  const safeAreaBottom = getSafeAreaBottomInset()
  const osSystem = getActiveOsSystem()
  const hasMenuBar = osSystem === 'macos'
  const titleBarHeight = hasMenuBar
    ? getRenderedChromeHeight('[data-slot="desktop-menu-bar"]', TITLE_BAR_HEIGHT)
    : 0
  const launcherFootprint = getRenderedChromeHeight(
    OS_LAUNCHER_CONTAINER_SELECTOR,
    osSystem === 'macos' ? DOCK_HEIGHT : TASKBAR_HEIGHT
  )
  const dockHeight = osSystem === 'macos' ? launcherFootprint : 0
  const taskbarHeight = osSystem === 'windows' ? launcherFootprint : 0

  return {
    titleBarHeight,
    dockHeight,
    taskbarHeight,
    safeAreaBottom,
    topInset: titleBarHeight,
    bottomInset: dockHeight + taskbarHeight + safeAreaBottom,
  }
}

/**
 * Canonical window constraint rectangle.
 * All window drag, resize, snap, and maximize geometry should derive from this.
 */
export function readWindowConstraintArea(): WindowConstraintArea {
  const insets = getWindowBehaviorInsets()
  const stage = getWindowStageSize()
  if (stage) {
    return {
      width: stage.width,
      height: stage.height,
      insets,
    }
  }

  const viewport = getViewportSize()
  return {
    width: viewport.width,
    height: viewport.height - insets.topInset - insets.bottomInset,
    insets,
  }
}

export function isMobileViewport(): boolean {
  if (typeof globalThis.window === 'undefined') {
    return false
  }

  return globalThis.window.innerWidth < MOBILE_BREAKPOINT
}

/**
 * Available desktop height within the window stage.
 */
export const getDesktopHeight = (): number => readWindowConstraintArea().height

/**
 * Window movement bounds in viewport coordinates.
 */
export const getWindowBehaviorBounds = (): WindowBehaviorBounds => {
  const area = readWindowConstraintArea()

  return {
    x: 0,
    y: area.insets.topInset,
    width: area.width,
    height: area.height,
    insets: area.insets,
  }
}
