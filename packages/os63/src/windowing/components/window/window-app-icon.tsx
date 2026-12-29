import { type IconName, Icons } from '@atom63/icons/icons'
import { AppIconRealistic } from '../../../components/desktop/items/icons/app-icon-realistic'
import { APP_ICON_ASSETS } from '../../../theme-assets'
import type { AppPreviewMetadata } from '../../core/types'

interface WindowAppIconProps {
  appId: string
  /** The size of the plain icon. The drawn one fills its box. */
  className?: string
  icon: AppPreviewMetadata['icon']
}

/** The icon the app has in the Dock, or the plain one of an app without a picture. */
export function WindowAppIcon({ appId, className, icon }: WindowAppIconProps) {
  if (APP_ICON_ASSETS[appId]) return <AppIconRealistic appId={appId} />
  if (icon && typeof icon !== 'string') return icon
  const Icon = typeof icon === 'string' && icon in Icons ? Icons[icon as IconName] : Icons.appWindow
  return <Icon className={className} />
}
