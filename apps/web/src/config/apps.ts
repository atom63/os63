import type { AppDefinition } from '@atom63/os63/windowing/types'
import { appComponents, prefetchAppComponent } from './app-components'
import type { OsSystemId } from '@atom63/os63/windowing'
import { appMetadata, getAppName, isAppPutAway } from './apps.metadata'

export const getApps = (system: OsSystemId): AppDefinition[] =>
  appMetadata
    .filter(app => !isAppPutAway(app.id))
    .map(app => ({
      ...app,
      component: appComponents[app.id],
      name: getAppName(app, system),
      prefetch: () => prefetchAppComponent(app.id),
    }))
