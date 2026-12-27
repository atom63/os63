import type { OsAppCenterBehavior } from '../../../windowing/core/os-theme'
import type {
  AppDefinition,
  LaunchOriginRect,
  RecentAppEntry,
  RecentDocumentEntry,
} from '../../../windowing/core/types'
import type { FlyoutPanelLayerMode } from '../flyout-panel/flyout-panel'
import { AppsContent } from './apps-content'
import { AppsShell } from './apps-shell'
import { useAppsLauncherState } from './use-apps-launcher-state'

export interface AppsLauncherProps {
  apps: AppDefinition[]
  behavior: OsAppCenterBehavior
  isOpen: boolean
  layerMode?: FlyoutPanelLayerMode
  onClose: () => void
  onLaunchApp: (appId: string, launchOrigin?: LaunchOriginRect) => void
  recentApps?: RecentAppEntry[]
  recentDocuments?: RecentDocumentEntry[]
}

export function AppsLauncher({
  apps,
  behavior,
  isOpen,
  layerMode = 'fixed',
  onClose,
  onLaunchApp,
  recentApps = [],
  recentDocuments = [],
}: AppsLauncherProps) {
  const state = useAppsLauncherState({
    apps,
    behavior,
    isOpen,
    onClose,
    onLaunchApp,
    recentApps,
    recentDocuments,
  })

  return (
    <AppsShell behavior={behavior} isOpen={isOpen} layerMode={layerMode} onClose={onClose}>
      <AppsContent behavior={behavior} state={state} />
    </AppsShell>
  )
}
