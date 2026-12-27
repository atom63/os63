import { cn } from '../../../core/cn'
import type { OsAppCenterBehavior } from '../../../windowing/core/os-theme'
import type { AppDefinition } from '../../../windowing/core/types'
import { AppsIcon } from './apps-icon'
import { resolveAppIconName } from './utils'

interface AppsAppTileProps {
  app: AppDefinition
  behavior: OsAppCenterBehavior
  onLaunch: (event: React.MouseEvent<HTMLButtonElement>) => void
}

export function AppsAppTile({ app, behavior, onLaunch }: AppsAppTileProps) {
  const isStartMenu = behavior.variant === 'start-menu'
  const isListView = behavior.defaultView === 'list'

  return (
    <button
      className={cn(
        'group duration-fast min-w-0 rounded-xl text-start transition-[background,transform] motion-reduce:transition-none',
        'hover:bg-muted/70 active:scale-[0.98]',
        'focus-visible:outline-primary/35 focus-visible:outline-2 focus-visible:outline-solid',
        isListView
          ? 'flex items-center gap-3 px-2 py-2'
          : isStartMenu
            ? 'hover:bg-foreground/5 flex min-h-18 flex-col items-center gap-1 rounded-sm px-1 pt-2 pb-1.5 text-center sm:min-h-[4.75rem] sm:gap-1.5 sm:px-1.5'
            : 'flex flex-col items-center gap-2 px-2 py-3 text-center'
      )}
      data-app-category={app.category ?? 'utility'}
      data-launch-origin-app-id={app.id}
      data-launch-origin-source="app-center"
      data-slot="os-app-center-app"
      onClick={onLaunch}
      onMouseEnter={app.prefetch}
      type="button"
    >
      <AppsIcon appId={app.id} iconName={resolveAppIconName(app.icon)} variant={behavior.variant} />
      <span className="max-w-full min-w-0">
        <span
          className={cn(
            'block font-medium',
            isStartMenu
              ? '[display:-webkit-box] overflow-hidden text-[0.8125rem] leading-4 [-webkit-box-orient:vertical] [-webkit-line-clamp:2]'
              : 'truncate text-sm leading-5'
          )}
          data-slot="os-app-center-app-label"
        >
          {app.name}
        </span>
        {isListView ? (
          <span
            className="text-muted-foreground block truncate text-xs"
            data-slot="os-app-center-app-description"
          >
            {app.description}
          </span>
        ) : null}
      </span>
    </button>
  )
}
