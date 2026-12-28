import { type IconName, Icons } from '@atom63/icons/icons'
import { APP_ICON_ASSETS } from '../../../theme-assets'
import { cn } from '../../../core/cn'
import { useOs63 } from '../../../provider'
import type { OsAppCenterBehavior } from '../../../windowing/core/os-theme'
import { AppIconPlate } from '../items/icons/app-icon-plate'
import { AppIconRealistic } from '../items/icons/app-icon-realistic'
import { getAppIconTheme } from '../items/icons/icon-themes'

interface AppsIconProps {
  appId?: string
  iconName: IconName
  /** `search` fills the box it is in. */
  variant: OsAppCenterBehavior['variant'] | 'search'
}

export function AppsIcon({ appId, iconName, variant }: AppsIconProps) {
  const IconComponent = Icons[iconName]
  const { iconTheme = 'color' } = useOs63()
  const isRealistic = iconTheme === 'realistic'
  const hasRealisticAsset = isRealistic && !!appId && !!APP_ICON_ASSETS[appId]
  const effectiveMode = isRealistic && !hasRealisticAsset ? 'color' : iconTheme
  const appIconTheme = !hasRealisticAsset ? getAppIconTheme(appId, effectiveMode) : undefined

  if (variant === 'start-menu') {
    return (
      <span
        className="flex size-7 shrink-0 items-center justify-center"
        data-slot="os-app-center-app-icon"
      >
        {hasRealisticAsset && appId ? (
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
      {hasRealisticAsset && appId ? (
        <AppIconRealistic appId={appId} className="size-full" />
      ) : (
        <AppIconPlate
          className="size-full overflow-clip"
          gradient={appIconTheme?.gradient}
          iconColor={appIconTheme?.iconColor}
          iconName={iconName}
        />
      )}
    </span>
  )
}
