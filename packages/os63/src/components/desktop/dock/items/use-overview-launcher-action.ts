import { useCallback } from 'react'
import { useWindowManager } from '../../../../windowing'

/**
 * Dock/taskbar actions during window overview:
 * - Task View: toggles overview (no dismiss wrapper).
 * - Other launcher items: exit overview, then run the action (macOS/Windows Task View pattern).
 */
export function useOverviewLauncherAction<Args extends unknown[]>(
  action: (...args: Args) => void,
  { dismissOverview = true }: { dismissOverview?: boolean } = {}
) {
  const isOverviewOpen = useWindowManager(state => state.isOverviewOpen)
  const closeOverview = useWindowManager(state => state.closeOverview)

  return useCallback(
    (...args: Args) => {
      if (dismissOverview && isOverviewOpen) {
        closeOverview()
      }
      action(...args)
    },
    [action, closeOverview, dismissOverview, isOverviewOpen]
  )
}
