import { type IconName, Icons } from '@atom63/icons/icons'
import { APP_ICON_ASSETS } from '../../../theme-assets'
import { cn } from '../../../core/cn'
import type { OsAppCenterBehavior } from '../../../windowing/core/os-theme'
import { AppIconRealistic } from '../items/icons/app-icon-realistic'
import { AppPicture } from '../items/icons/app-picture'

interface AppsIconProps {
  appId?: string
  iconName: IconName
  /** `search` fills the box it is in. */
  variant: OsAppCenterBehavior['variant'] | 'search'
}

export function AppsIcon({ appId, iconName, variant }: AppsIconProps) {
  const IconComponent = Icons[iconName]

  if (variant === 'start-menu') {
    return (
      <span
        className="flex size-7 shrink-0 items-center justify-center"
        data-slot="os-app-center-app-icon"
      >
        {appId && APP_ICON_ASSETS[appId] ? (
          <AppIconRealistic appId={appId} className="size-full" />
        ) : IconComponent ? (
          <IconComponent aria-hidden className="size-5" />
        ) : null}
      </span>
    )
  }

  return (
    <span
      className={cn('block shrink-0', variant === 'search' ? 'size-full' : 'size-14 sm:size-16')}
      data-slot="os-app-center-app-icon"
    >
      <AppPicture appId={appId} iconName={iconName} plateClassName="overflow-clip" />
    </span>
  )
}
