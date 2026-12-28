import { useOs63 } from '../../../../provider'
import { LauncherItemButton } from './launcher-item-button'
import { LauncherItemIconStack } from './launcher-item-icon-stack'
import { useOverviewLauncherAction } from './use-overview-launcher-action'

interface AppsTriggerProps {
  isActive: boolean
  onToggle: () => void
}

export function AppsTrigger({ isActive, onToggle }: AppsTriggerProps) {
  const { variant } = useOs63().themeBehavior.appCenter
  const isStartMenu = variant === 'start-menu'
  const label = isStartMenu ? 'Start menu' : 'Apps'
  const handleToggle = useOverviewLauncherAction(onToggle)

  return (
    <LauncherItemButton
      aria-label={`Open ${label}`}
      aria-pressed={isActive}
      data-active={isActive ? '' : undefined}
      data-app-center-variant={variant}
      data-launch-origin-app-id={isStartMenu ? undefined : 'apps'}
      data-launch-origin-source={isStartMenu ? undefined : 'dock'}
      data-launcher-item-grouping="system"
      data-slot="os-app-center-trigger"
      onClick={handleToggle}
    >
      <LauncherItemIconStack
        appId={isStartMenu ? 'start-menu' : 'apps'}
        iconName="appStartMenu"
        label={isStartMenu ? undefined : label}
      />
    </LauncherItemButton>
  )
}
