import type { IconName } from '@atom63/icons/icons'
import { cn } from '../../../../core/cn'
import { APP_ICON_ASSETS } from '../../../../theme-assets'
import { AppIconPlate } from './app-icon-plate'
import { AppIconRealistic } from './app-icon-realistic'
import { APP_ICON_THEMES } from './icon-themes'

interface AppPictureProps {
  appId?: string
  iconName: IconName
  /** For the plate alone. */
  plateClassName?: string
}

/** An app's drawn icon, or its glyph on a coloured plate while it has none. Fills the box it is in. */
export function AppPicture({ appId = '', iconName, plateClassName }: AppPictureProps) {
  if (APP_ICON_ASSETS[appId]) return <AppIconRealistic appId={appId} className="size-full" />
  const plate = APP_ICON_THEMES[appId]
  return (
    <AppIconPlate
      className={cn('size-full', plateClassName)}
      gradient={plate?.gradient}
      iconColor={plate?.iconColor}
      iconName={iconName}
    />
  )
}
