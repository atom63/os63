import type { AppDefinition } from '@atom63/os63/windowing/types'
import { appComponents, prefetchAppComponent } from './app-components'
import { appMetadata } from './apps.metadata'

export const apps: AppDefinition[] = appMetadata.map(app => ({
  ...app,
  component: appComponents[app.id],
  prefetch: () => prefetchAppComponent(app.id),
}))
