import { type IconName, Icons } from '@atom63/icons/icons'
import { APP_ICON_ASSETS } from '../../../../theme-assets'
import { memo } from 'react'
import { cn } from '../../../../core/cn'
import type { OsLauncherBehavior } from '../../../../windowing/core/os-theme'
import { AppIconPlate } from '../../items/icons/app-icon-plate'
import { AppIconRealistic } from '../../items/icons/app-icon-realistic'

interface DockIconProps {
  appId?: string
  gradient?: [string, string]
  iconColor?: string
  iconName: IconName
  isRealistic?: boolean
  presentation: OsLauncherBehavior['iconPresentation']
}

function DockIconComponent({
  appId,
  iconName,
  gradient,
  iconColor,
  isRealistic,
  presentation,
}: DockIconProps) {
  const IconComponent = Icons[iconName]
  const iconTint =
    presentation === 'glyph' ? (gradient?.[1] ?? 'var(--a63-text-primary)') : iconColor
  const hasRealisticAsset = isRealistic && !!appId && !!APP_ICON_ASSETS[appId]

  return (
    // Keep icons vertically centered (items-center + default object-center).
    // Realistic webp assets have inconsistent internal padding (~73-84% fill),
    // so bottom-anchoring (items-end / object-bottom) made low-fill icons sit
    // low and look uneven in the row. See #194.
    <span
      className={cn(
        'flex min-h-0 min-w-0 shrink-0 items-center justify-center',
        hasRealisticAsset ? 'overflow-hidden' : 'overflow-visible'
      )}
      data-launcher-icon-presentation={presentation}
      data-slot="os-launcher-icon"
      style={{
        width: 'var(--os-launcher-icon-size, 100%)',
        height: 'var(--os-launcher-icon-size, 100%)',
      }}
    >
      {hasRealisticAsset && appId ? (
        <AppIconRealistic appId={appId} className="size-full min-h-0 min-w-0 origin-center" />
      ) : presentation === 'glyph' ? (
        IconComponent ? (
          <IconComponent
            aria-hidden
            className="size-full drop-shadow-[0_1px_1px_rgba(0,0,0,0.18)]"
            style={{ color: iconTint }}
          />
        ) : null
      ) : (
        <AppIconPlate
          className="duration-normal size-full origin-bottom transition-colors"
          gradient={gradient}
          iconColor={iconColor}
          iconName={iconName}
        />
      )}
    </span>
  )
}

export const DockIcon = memo(DockIconComponent)
