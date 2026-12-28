import { cn } from '../../../core/cn'
import { getElementLaunchOrigin } from '../../../windowing'
import type { OsAppCenterBehavior } from '../../../windowing/core/os-theme'
import type { AppDefinition, LaunchOriginRect } from '../../../windowing/core/types'
import { AppsIcon } from './apps-icon'
import { resolveAppIconName } from './utils'

const SIZES: Record<OsAppCenterBehavior['variant'], string> = {
  apps: 'gap-item rounded-2xl px-1 py-3',
  'start-menu': 'min-h-18 gap-1 rounded-sm px-1 pt-2 pb-1.5 sm:min-h-19 sm:gap-1.5',
}

interface AppTileProps {
  app: AppDefinition
  /** Enter in the search field opens it. */
  isChosen?: boolean
  onLaunch: (app: AppDefinition, launchOrigin?: LaunchOriginRect) => void
  variant: OsAppCenterBehavior['variant']
}

export function AppTile({ app, isChosen = false, onLaunch, variant }: AppTileProps) {
  return (
    <button
      className={cn(
        'duration-fast hover:bg-secondary/60 active:bg-secondary focus-visible:outline-ring flex w-full min-w-0 cursor-default flex-col items-center text-center transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 motion-reduce:transition-none',
        SIZES[variant],
        isChosen && 'bg-secondary'
      )}
      data-launch-origin-app-id={app.id}
      data-launch-origin-source="app-center"
      data-slot="os-app-center-app"
      onClick={event => onLaunch(app, getElementLaunchOrigin(event.currentTarget, 'app-center'))}
      onFocus={app.prefetch}
      onMouseEnter={app.prefetch}
      type="button"
    >
      <AppsIcon appId={app.id} iconName={resolveAppIconName(app.icon)} variant={variant} />
      <span className="line-clamp-2 max-w-full text-xs font-medium">{app.name}</span>
    </button>
  )
}
