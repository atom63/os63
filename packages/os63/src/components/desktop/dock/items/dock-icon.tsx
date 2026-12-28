import { type IconName, Icons } from '@atom63/icons/icons'
import { APP_ICON_ASSETS } from '../../../../theme-assets'
import { memo } from 'react'
import { cn } from '../../../../core/cn'
import type { OsLauncherBehavior } from '../../../../windowing/core/os-theme'
import { AppPicture } from '../../items/icons/app-picture'
import { APP_ICON_THEMES } from '../../items/icons/icon-themes'

interface DockIconProps {
  appId?: string
  iconName: IconName
  presentation: OsLauncherBehavior['iconPresentation']
}

function DockIconComponent({ appId = '', iconName, presentation }: DockIconProps) {
  const IconComponent = Icons[iconName]
  const isDrawn = !!APP_ICON_ASSETS[appId]

  return (
    // Keep icons vertically centered (items-center + default object-center).
    // Realistic webp assets have inconsistent internal padding (~73-84% fill),
    // so bottom-anchoring (items-end / object-bottom) made low-fill icons sit
    // low and look uneven in the row. See #194.
    <span
      className={cn(
        'flex min-h-0 min-w-0 shrink-0 items-center justify-center',
        isDrawn ? 'overflow-hidden' : 'overflow-visible'
      )}
      data-launcher-icon-presentation={presentation}
      data-slot="os-launcher-icon"
      style={{
        width: 'var(--os-launcher-icon-size, 100%)',
        height: 'var(--os-launcher-icon-size, 100%)',
      }}
    >
      {presentation === 'glyph' && !isDrawn ? (
        IconComponent ? (
          <IconComponent
            aria-hidden
            className="size-full drop-shadow-[0_1px_1px_rgba(0,0,0,0.18)]"
            style={{ color: APP_ICON_THEMES[appId]?.gradient[1] ?? 'var(--a63-text-primary)' }}
          />
        ) : null
      ) : (
        <AppPicture
          appId={appId}
          iconName={iconName}
          plateClassName="duration-normal origin-bottom transition-colors"
        />
      )}
    </span>
  )
}

export const DockIcon = memo(DockIconComponent)
