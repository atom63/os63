import { useMemo } from 'react'
import { useOs63 } from '../../../../provider'
import { useIsMobile } from '../../../core/hooks/use-mobile'
import { useWindowConstraintArea } from '../../../core/hooks/use-window-constraint-area'
import { toPhoneWindow } from '../../../core/phone-window'
import type { Window } from '../../../core/types'
import { layoutWindowOverview, type OverviewPlacement } from '../../../core/window-overview-layout'

const NO_PLACEMENTS = new Map<string, OverviewPlacement>()

/** Where each window stands in the overview, between the menu bar and the Dock or the taskbar. */
export function useWindowOverviewLayout(
  windows: Window[],
  enabled: boolean
): Map<string, OverviewPlacement> {
  const isMobile = useIsMobile()
  const isMac = useOs63().themeBehavior.launcher.variant === 'dock'
  const area = useWindowConstraintArea()

  return useMemo(() => {
    if (!enabled) return NO_PLACEMENTS
    return layoutWindowOverview(
      isMobile ? windows.map(window => toPhoneWindow(window, area)) : windows,
      area,
      {
        gap: isMobile ? 12 : 32,
        labelHeight: 36,
        labelSide: isMac ? 'bottom' : 'top',
        padding: isMobile ? 16 : 40,
      }
    )
  }, [area, enabled, isMac, isMobile, windows])
}
