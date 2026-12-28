/**
 * Desktop Item Types
 * Defines the data model for desktop icons, stacks, and widgets
 */

import { WIDGET_UNIT_SPAN, type WidgetSize } from '@atom63/ui-react/widgets'

export type { WidgetSize }

/** Types of desktop items */
export type DesktopItemType = 'app' | 'file' | 'stack' | 'widget'

/** Grid position (0-based column and row) */
export interface DesktopItemPosition {
  x: number // Grid column (0-based)
  y: number // Grid row (0-based)
}

/** Size in grid units */
export interface DesktopItemSize {
  height: number // Grid rows
  width: number // Grid columns
}

/** The os63 desktop grid counts in half-units: one widget unit spans two cells. */
export const DESKTOP_CELLS_PER_WIDGET_UNIT = 2

function toDesktopSize(size: WidgetSize): DesktopItemSize {
  const { cols, rows } = WIDGET_UNIT_SPAN[size]
  return {
    width: cols * DESKTOP_CELLS_PER_WIDGET_UNIT,
    height: rows * DESKTOP_CELLS_PER_WIDGET_UNIT,
  }
}

/** Map widget size variant to grid dimensions, derived from WIDGET_UNIT_SPAN. */
export const WIDGET_SIZE_MAP: Record<WidgetSize, DesktopItemSize> = {
  small: toDesktopSize('small'),
  medium: toDesktopSize('medium'),
  large: toDesktopSize('large'),
}

/** Get grid size from widget size variant */
export function getWidgetGridSize(sizeVariant: WidgetSize): DesktopItemSize {
  return WIDGET_SIZE_MAP[sizeVariant] ?? WIDGET_SIZE_MAP.large
}

/** Base interface for all desktop items */
interface DesktopItemBase {
  /** Whether the item is temporarily hidden due to lack of space */
  hidden?: boolean
  id: string
  position: DesktopItemPosition
  /** Preferred position - where item should be when space is available */
  preferredPosition?: DesktopItemPosition
}

/**
 * App icon - simple launcher for system apps
 * Examples: Settings, Library
 */
export interface AppDesktopItem extends DesktopItemBase {
  appId: string
  type: 'app'
}

/**
 * Stack icon - thumbnail stack for content-rich apps
 * Shows 2-3 preview images stacked with visual depth
 * Examples: a photo app with recent pictures
 */
export interface StackDesktopItem extends DesktopItemBase {
  appId: string
  label: string
  thumbnails: string[] // 2-3 preview images
  type: 'stack'
}

/**
 * Widget - interactive component on desktop
 * Uses size variants instead of raw dimensions
 * Examples: Clock, Weather, Quick Notes
 */
export interface WidgetDesktopItem extends DesktopItemBase {
  /** Original size before auto-downsize due to space constraints */
  originalSizeVariant?: WidgetSize
  sizeVariant: WidgetSize
  type: 'widget'
  widgetId: string // References widget-registry
}

/**
 * Where a file of the host is on the desktop. The file itself, its name included, stays with the
 * host (`DesktopFilesConfig`).
 */
export interface FileDesktopItem extends DesktopItemBase {
  fileId: string
  type: 'file'
}

/** Union type for all desktop items */
export type DesktopItem = AppDesktopItem | FileDesktopItem | StackDesktopItem | WidgetDesktopItem

/** Get the grid size for any desktop item */
export function getItemSize(item: DesktopItem): DesktopItemSize {
  if (item.type === 'widget') {
    return getWidgetGridSize(item.sizeVariant)
  }
  // Icons and stacks are always 1x1
  return { width: 1, height: 1 }
}

/** Type guard for app items */
export function isAppItem(item: DesktopItem): item is AppDesktopItem {
  return item.type === 'app'
}

/** Type guard for files */
export function isFileItem(item: DesktopItem): item is FileDesktopItem {
  return item.type === 'file'
}

/** Type guard for stack items */
export function isStackItem(item: DesktopItem): item is StackDesktopItem {
  return item.type === 'stack'
}

/** Type guard for widget items */
export function isWidgetItem(item: DesktopItem): item is WidgetDesktopItem {
  return item.type === 'widget'
}
