import { useMemo } from 'react'
import type { WindowBehaviorInsets } from '../../../core/constants/layout'
import { useIsMobile } from '../../../core/hooks/use-mobile'
import { useWindowConstraintArea } from '../../../core/hooks/use-window-constraint-area'
import type { Size } from '../../../core/types'
import {
  calculateWindowOverviewGrid,
  type WindowOverviewGrid,
} from '../../../core/window-overview-layout'

export interface WindowOverviewLayout {
  grid: WindowOverviewGrid
  insets: WindowBehaviorInsets
  isMobile: boolean
  viewportSize: Size
}

/**
 * Computes overview grid geometry once per constraint-area / window-count change.
 * Uses the window constraint area (the stage between the menu bar and the
 * dock/taskbar) rather than the raw viewport, so the grid adapts to the
 * differing chrome heights of macOS (dock) and Windows (taskbar).
 * Share the result across all overview windows and labels.
 */
export function useWindowOverviewLayout(
  windowCount: number,
  enabled: boolean
): WindowOverviewLayout | null {
  const isMobile = useIsMobile()
  const area = useWindowConstraintArea()

  return useMemo(() => {
    if (!enabled || windowCount <= 0) {
      return null
    }

    return {
      grid: calculateWindowOverviewGrid(windowCount, area.width, area.height, isMobile),
      insets: area.insets,
      isMobile,
      viewportSize: { width: area.width, height: area.height },
    }
  }, [area, enabled, isMobile, windowCount])
}
