import { useWindowManager } from '../../../../windowing'
import { LauncherItemButton } from './launcher-item-button'
import { LauncherItemIconStack } from './launcher-item-icon-stack'

export function TaskViewTrigger() {
  const toggleOverview = useWindowManager(state => state.toggleOverview)
  const isOverviewOpen = useWindowManager(state => state.isOverviewOpen)

  return (
    <LauncherItemButton
      aria-label="Task View"
      aria-pressed={isOverviewOpen}
      data-active={isOverviewOpen ? '' : undefined}
      data-launcher-item-grouping="system"
      data-slot="os-launcher-task-view"
      onClick={toggleOverview}
    >
      <LauncherItemIconStack appId="task-view" iconName="appTaskview" label="Task View" />
    </LauncherItemButton>
  )
}
