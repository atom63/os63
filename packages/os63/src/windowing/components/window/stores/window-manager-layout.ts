/**
 * Window Manager Layout Utilities
 * Default sizes, cascade/center positioning, mobile viewport helpers
 */

import { isMobileViewport, readWindowConstraintArea } from '../../../core/constants/layout'
import type { Position, Size } from '../../../core/types'

// Default window sizes
export const DEFAULT_WINDOW_SIZE: Size = { width: 800, height: 600 }
export const DEFAULT_MIN_SIZE: Size = { width: 384, height: 300 } // 384px = container-sm (Tailwind)
export const DEFAULT_MAX_SIZE: Size = { width: 1920, height: 1080 }

// Calculate cascade position
let cascadeOffset = 0
const CASCADE_STEP = 40

export const getCascadePosition = (): Position => {
  const pos = {
    x: 50 + cascadeOffset,
    y: 50 + cascadeOffset,
  }
  cascadeOffset = (cascadeOffset + CASCADE_STEP) % 200 // Reset after 5 cascades
  return pos
}

// Calculate center position based on window size
export const getCenterPosition = (size: Size): Position => {
  const area = readWindowConstraintArea()
  return {
    x: Math.max(0, (area.width - size.width) / 2),
    y: Math.max(0, (area.height - size.height) / 2),
  }
}

export { isMobileViewport }
