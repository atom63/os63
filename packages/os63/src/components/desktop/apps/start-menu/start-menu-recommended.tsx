import { useState } from 'react'
import { getElementLaunchOrigin } from '../../../../windowing'
import type { LaunchOriginRect } from '../../../../windowing/core/types'
import { AppsIcon } from '../apps-icon'
import { resolveAppIconName } from '../utils'
import { describeTimeSince, type RecentItem } from './recent-items'
import { appCenterListItemClass } from './styles'

interface StartMenuRecommendedProps {
  items: RecentItem[]
  onLaunch: (item: RecentItem, launchOrigin?: LaunchOriginRect) => void
}

/** The picture itself, or the icon of its app when the picture is gone. */
function RecentItemIcon({ app, document }: RecentItem) {
  const [isGone, setIsGone] = useState(false)
  if (document?.kind === 'image' && !isGone) {
    return (
      <img
        alt=""
        className="size-8 shrink-0 rounded-sm object-cover"
        data-slot="os-app-center-app-icon"
        onError={() => setIsGone(true)}
        src={document.url}
      />
    )
  }
  return <AppsIcon appId={app.id} iconName={resolveAppIconName(app.icon)} variant="start-menu" />
}

/** Each row's box stands past its icon, so that the icons and not the boxes are on the heading's edge. */
export function StartMenuRecommended({ items, onLaunch }: StartMenuRecommendedProps) {
  const now = new Date()
  return (
    <div
      className="-mx-2 grid grid-cols-1 gap-x-2 gap-y-1 min-[480px]:grid-cols-2"
      data-slot="os-app-center-recommended-grid"
    >
      {items.map(item => (
        <button
          className={appCenterListItemClass}
          data-launch-origin-app-id={item.app.id}
          data-launch-origin-source="app-center"
          data-slot="os-app-center-recommended-item"
          key={item.id}
          onClick={event =>
            onLaunch(item, getElementLaunchOrigin(event.currentTarget, 'app-center'))
          }
          type="button"
        >
          <RecentItemIcon {...item} />
          <span className="min-w-0 flex-1">
            <span
              className="block truncate text-xs font-medium"
              data-slot="os-app-center-recommended-title"
            >
              {item.title}
            </span>
            <span
              className="text-muted-foreground block truncate text-xs"
              data-slot="os-app-center-recommended-description"
            >
              {describeTimeSince(item.lastOpenedAt, now)}
            </span>
          </span>
        </button>
      ))}
    </div>
  )
}
