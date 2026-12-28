import { getElementLaunchOrigin } from '../../../../windowing'
import type {
  AppDefinition,
  LaunchOriginRect,
  RecentDocumentEntry,
} from '../../../../windowing/core/types'
import { AppsIcon } from '../apps-icon'
import { appCenterListItemClass } from './styles'
import { resolveAppIconName } from '../utils'

interface StartMenuRecommendedProps {
  apps: AppDefinition[]
  documents: RecentDocumentEntry[]
  onLaunchApp: (app: AppDefinition, launchOrigin?: LaunchOriginRect) => void
  onLaunchDocument: (appId: string) => void
}

export function StartMenuRecommended({
  apps,
  documents,
  onLaunchApp,
  onLaunchDocument,
}: StartMenuRecommendedProps) {
  return (
    <div
      className="grid grid-cols-1 gap-2 sm:grid-cols-2"
      data-slot="os-app-center-recommended-grid"
    >
      {apps.map(app => (
        <button
          className={appCenterListItemClass}
          data-launch-origin-app-id={app.id}
          data-launch-origin-source="app-center"
          data-slot="os-app-center-recommended-item"
          key={`recent-app-${app.id}`}
          onClick={event =>
            onLaunchApp(app, getElementLaunchOrigin(event.currentTarget, 'app-center'))
          }
          type="button"
        >
          <AppsIcon appId={app.id} iconName={resolveAppIconName(app.icon)} variant="start-menu" />
          <span className="min-w-0 flex-1">
            <span
              className="block truncate text-[0.8125rem] leading-5 font-medium"
              data-slot="os-app-center-recommended-title"
            >
              {app.name}
            </span>
            <span
              className="text-muted-foreground block truncate text-xs leading-4"
              data-slot="os-app-center-recommended-description"
            >
              {app.description}
            </span>
          </span>
        </button>
      ))}
      {documents.map(document => (
        <button
          className={appCenterListItemClass}
          data-slot="os-app-center-recommended-item"
          key={`recent-document-${document.id}`}
          onClick={() => onLaunchDocument(document.appId)}
          type="button"
        >
          <AppsIcon appId={document.appId} iconName="appDocument" variant="start-menu" />
          <span className="min-w-0 flex-1">
            <span
              className="block truncate text-[0.8125rem] leading-5 font-medium"
              data-slot="os-app-center-recommended-title"
            >
              {document.title}
            </span>
            <span
              className="text-muted-foreground block truncate text-xs leading-4"
              data-slot="os-app-center-recommended-description"
            >
              Recent {document.kind}
            </span>
          </span>
        </button>
      ))}
    </div>
  )
}
