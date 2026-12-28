import type { OsAppCenterBehavior } from '../../../windowing/core/os-theme'
import type {
  AppDefinition,
  LaunchOriginRect,
  RecentAppEntry,
  RecentDocumentEntry,
} from '../../../windowing/core/types'
import { AppsPanel } from './apps-panel'
import { StartMenu } from './start-menu/start-menu'

export interface AppsLauncherProps {
  apps: AppDefinition[]
  isOpen: boolean
  onClose: () => void
  onLaunchApp: (appId: string, launchOrigin?: LaunchOriginRect) => void
  recentApps?: RecentAppEntry[]
  recentDocuments?: RecentDocumentEntry[]
}

/** Every app in one place: the Apps panel on a Mac, the Start menu on Windows. */
export function AppsLauncher({
  variant,
  ...props
}: AppsLauncherProps & Pick<OsAppCenterBehavior, 'variant'>) {
  return variant === 'start-menu' ? <StartMenu {...props} /> : <AppsPanel {...props} />
}
