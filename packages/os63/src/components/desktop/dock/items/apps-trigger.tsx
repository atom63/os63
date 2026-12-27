import type { IconName } from '@atom63/icons/icons'
import type { MotionValue, SpringOptions } from 'motion/react'
import { useOs63 } from '../../../../provider'
import type { OsLauncherBehavior } from '../../../../windowing/core/os-theme'
import { getAppIconTheme } from '../../items/icons/icon-themes'
import { useAnyDockMenuOpen } from '../context-menu'
import { LauncherItemButton } from './launcher-item-button'
import { LauncherItemIconStack } from './launcher-item-icon-stack'
import { useLauncherItemMotion } from './use-launcher-item-motion'
import { useOverviewLauncherAction } from './use-overview-launcher-action'

const START_MENU_ICON = 'appStartMenu' as IconName

interface AppsTriggerProps {
  launcherVariant: 'apps' | 'start-menu'
  baseItemSize: number
  distance: number
  isFixedSize: boolean
  isActive: boolean
  isMobile: boolean
  itemSize: number
  launcherBehavior: OsLauncherBehavior
  magnification: number
  mouseX: MotionValue<number>
  onToggle: () => void
  spring: SpringOptions
}

export function AppsTrigger({
  launcherVariant,
  baseItemSize,
  distance,
  isFixedSize,
  isActive,
  isMobile,
  itemSize,
  launcherBehavior,
  magnification,
  mouseX,
  onToggle,
  spring,
}: AppsTriggerProps) {
  const isStartMenu = launcherVariant === 'start-menu'
  const { iconTheme = 'color' } = useOs63()
  const appId = isStartMenu ? 'start-menu' : 'apps'
  const theme = getAppIconTheme(appId, iconTheme)
  const label = isStartMenu ? 'Start menu' : 'Apps'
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

  const handleToggle = useOverviewLauncherAction(() => {
    onToggle()
    motion.resetMagnification()
  })

  return (
    <LauncherItemButton
      aria-label={`Open ${label}`}
      aria-pressed={isActive}
      buttonRef={motion.ref}
      data-active={isActive ? '' : undefined}
      data-app-center-variant={launcherVariant}
      data-launch-origin-app-id={isStartMenu ? undefined : 'apps'}
      data-launch-origin-source={isStartMenu ? undefined : 'dock'}
      data-launcher-item-grouping="system"
      data-launcher-variant={launcherBehavior.variant}
      data-slot="os-app-center-trigger"
      disableMotion={motion.disableMotion}
      fixedSize={motion.restingSize}
      isHoveredMotion={motion.isHoveredMotion}
      motionSize={motion.size}
      onClick={handleToggle}
    >
      <LauncherItemIconStack
        appId={appId}
        gradient={theme?.gradient}
        iconColor={theme?.iconColor}
        iconName={START_MENU_ICON}
        isHoveredMotion={motion.isHoveredMotion}
        isMobile={isMobile}
        isRealistic={iconTheme === 'realistic'}
        label={label}
        launcherBehavior={launcherBehavior}
        presentation={launcherBehavior.iconPresentation}
        showLabel={!isStartMenu}
        suppressTooltip={anyMenuOpen}
      />
    </LauncherItemButton>
  )
}
