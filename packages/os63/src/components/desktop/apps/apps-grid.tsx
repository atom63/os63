import { cn } from '../../../core/cn'
import type { OsAppCenterBehavior } from '../../../windowing/core/os-theme'
import type { AppDefinition } from '../../../windowing/core/types'
import { AppsAppTile } from './apps-app-tile'

interface AppsGridProps {
  apps: AppDefinition[]
  behavior: OsAppCenterBehavior
  onLaunch: (app: AppDefinition, event: React.MouseEvent<HTMLButtonElement>) => void
}

export function AppsGrid({ apps, behavior, onLaunch }: AppsGridProps) {
  const isStartMenu = behavior.variant === 'start-menu'

  return (
    <div
      className={cn(
        behavior.defaultView === 'list'
          ? 'grid grid-cols-1 gap-1'
          : isStartMenu
            ? 'grid grid-cols-3 gap-x-1.5 gap-y-2 min-[480px]:grid-cols-4 sm:grid-cols-6 sm:gap-x-2 sm:gap-y-3'
            : 'grid grid-cols-3 gap-x-2 gap-y-4 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-7'
      )}
      data-slot="os-app-center-grid"
    >
      {apps.map(app => (
        <AppsAppTile
          app={app}
          behavior={behavior}
          key={app.id}
          onLaunch={event => onLaunch(app, event)}
        />
      ))}
    </div>
  )
}
