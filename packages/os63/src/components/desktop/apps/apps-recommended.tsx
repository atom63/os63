import type { OsAppCenterBehavior } from '../../../windowing/core/os-theme'
import type { AppDefinition, RecentDocumentEntry } from '../../../windowing/core/types'
import { AppsIcon } from './apps-icon'
import { appCenterListItemClass } from './styles'
import { resolveAppIconName } from './utils'

interface AppsRecommendedProps {
  apps: AppDefinition[]
  behavior: OsAppCenterBehavior
  documents: RecentDocumentEntry[]
  onLaunchApp: (app: AppDefinition, event: React.MouseEvent<HTMLButtonElement>) => void
  onLaunchDocument: (appId: string) => void
}

export function AppsRecommended({
  apps,
  behavior,
  documents,
  onLaunchApp,
  onLaunchDocument,
}: AppsRecommendedProps) {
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
          onClick={event => onLaunchApp(app, event)}
          type="button"
        >
          <AppsIcon
            appId={app.id}
            iconName={resolveAppIconName(app.icon)}
            variant={behavior.variant}
          />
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
          <AppsIcon appId={document.appId} iconName="appDocument" variant={behavior.variant} />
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
