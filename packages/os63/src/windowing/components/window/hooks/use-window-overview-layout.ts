import { useMemo } from 'react'
import { useOs63 } from '../../../../provider'
import { useIsMobile } from '../../../core/hooks/use-mobile'
import { useWindowConstraintArea } from '../../../core/hooks/use-window-constraint-area'
import {
  layoutWindowOverview,
  type OverviewPlacement,
  type OverviewWindow,
} from '../../../core/window-overview-layout'

const NO_PLACEMENTS = new Map<string, OverviewPlacement>()

/** Where each window stands in the overview, between the menu bar and the Dock or the taskbar. */
export function useWindowOverviewLayout(
  windows: OverviewWindow[],
  enabled: boolean
): Map<string, OverviewPlacement> {
  const isMobile = useIsMobile()
  const isMac = useOs63().themeBehavior.launcher.variant === 'dock'
  const { height, width } = useWindowConstraintArea()

  return useMemo(() => {
    if (!enabled) return NO_PLACEMENTS
    return layoutWindowOverview(
      windows,
      { height, width },
      {
        gap: isMobile ? 12 : 32,
        labelHeight: 32,
        labelSide: isMac ? 'bottom' : 'top',
        padding: isMobile ? 16 : 40,
      }
    )
  }, [enabled, height, isMac, isMobile, width, windows])
}
