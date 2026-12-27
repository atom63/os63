import type { IconName } from '@atom63/icons/icons'
import type { MotionValue } from 'motion/react'
import type { ReactNode } from 'react'
import type { OsLauncherBehavior } from '../../../../windowing/core/os-theme'
import { DockIcon } from './dock-icon'
import { DockLabel } from './dock-label'

interface LauncherItemIconStackProps {
  appId?: string
  gradient?: [string, string]
  iconColor?: string
  iconName: IconName
  indicator?: ReactNode
  isHoveredMotion: MotionValue<number>
  isMobile: boolean
  isRealistic: boolean
  label?: string
  launcherBehavior: OsLauncherBehavior
  presentation: OsLauncherBehavior['iconPresentation']
  showLabel?: boolean
  suppressTooltip?: boolean
}

export function LauncherItemIconStack({
  appId,
  gradient,
  iconColor,
  iconName,
  indicator,
  isHoveredMotion,
  isMobile,
  isRealistic,
  label,
  launcherBehavior,
  presentation,
  showLabel = true,
  suppressTooltip = false,
}: LauncherItemIconStackProps) {
  return (
    <>
      <DockIcon
        appId={appId}
        gradient={gradient}
        iconColor={iconColor}
        iconName={iconName}
        isRealistic={isRealistic}
        presentation={presentation}
      />
      {showLabel && label ? (
        <DockLabel
          isHovered={isHoveredMotion}
          isMobile={isMobile}
          showLabels={launcherBehavior.showLabels}
          suppressTooltip={suppressTooltip}
        >
          {label}
        </DockLabel>
      ) : null}
      {indicator}
    </>
  )
}
