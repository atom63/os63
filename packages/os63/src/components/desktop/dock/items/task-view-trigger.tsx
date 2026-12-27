import type { IconName } from '@atom63/icons/icons'
import type { MotionValue, SpringOptions } from 'motion/react'
import { useOs63 } from '../../../../provider'
import { useWindowManager } from '../../../../windowing'
import type { OsLauncherBehavior } from '../../../../windowing/core/os-theme'
import { getAppIconTheme } from '../../items/icons/icon-themes'
import { useAnyDockMenuOpen } from '../context-menu'
import { LauncherItemButton } from './launcher-item-button'
import { LauncherItemIconStack } from './launcher-item-icon-stack'
import { useLauncherItemMotion } from './use-launcher-item-motion'

const TASK_VIEW_APP_ID = 'task-view'
const TASK_VIEW_ICON = 'appTaskview' as IconName

interface TaskViewTriggerProps {
  baseItemSize: number
  distance: number
  isFixedSize: boolean
  isMobile: boolean
  itemSize: number
  launcherBehavior: OsLauncherBehavior
  magnification: number
  mouseX: MotionValue<number>
  spring: SpringOptions
}

export function TaskViewTrigger({
  baseItemSize,
  distance,
  isFixedSize,
  isMobile,
  itemSize,
  launcherBehavior,
  magnification,
  mouseX,
  spring,
}: TaskViewTriggerProps) {
  const { iconTheme = 'color' } = useOs63()
  const theme = getAppIconTheme(TASK_VIEW_APP_ID, iconTheme)
  const toggleOverview = useWindowManager(state => state.toggleOverview)
  const isOverviewOpen = useWindowManager(state => state.isOverviewOpen)
  const anyMenuOpen = useAnyDockMenuOpen()
  const motion = useLauncherItemMotion({
    baseItemSize,
    distance,
    isFixedSize,
    itemSize,
    magnification,
    mouseX,
    spring,
  })

  const handleToggleOverview = () => {
    toggleOverview()
    motion.resetMagnification()
  }

  return (
    <LauncherItemButton
      aria-label="Task View"
      aria-pressed={isOverviewOpen}
      buttonRef={motion.ref}
      data-active={isOverviewOpen ? '' : undefined}
      data-launcher-item-grouping="system"
      data-launcher-variant={launcherBehavior.variant}
      data-slot="os-launcher-task-view"
      disableMotion={motion.disableMotion}
      fixedSize={motion.restingSize}
      isHoveredMotion={motion.isHoveredMotion}
      motionSize={motion.size}
      onClick={handleToggleOverview}
    >
      <LauncherItemIconStack
        appId={TASK_VIEW_APP_ID}
        gradient={theme?.gradient}
        iconColor={theme?.iconColor}
        iconName={TASK_VIEW_ICON}
        isHoveredMotion={motion.isHoveredMotion}
        isMobile={isMobile}
        isRealistic={iconTheme === 'realistic'}
        label="Task View"
        launcherBehavior={launcherBehavior}
        presentation={launcherBehavior.iconPresentation}
        suppressTooltip={anyMenuOpen}
      />
    </LauncherItemButton>
  )
}
