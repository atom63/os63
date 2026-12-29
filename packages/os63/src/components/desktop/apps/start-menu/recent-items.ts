import type {
  AppDefinition,
  RecentAppEntry,
  RecentDocumentEntry,
} from '../../../../windowing/core/types'

const MAX_ITEMS = 6
const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

const dateFormatter = new Intl.DateTimeFormat('en-US', { day: 'numeric', month: 'short' })

interface RecentItemBase {
  app: AppDefinition
  id: string
  lastOpenedAt: Date
  title: string
}

export type RecentItem =
  (RecentItemBase & { document: RecentDocumentEntry }) | (RecentItemBase & { document?: undefined })

/** What was open last, documents and apps in one list. A document stands for the app that showed it. */
export function getRecentItems(
  apps: readonly AppDefinition[],
  recentApps: readonly RecentAppEntry[],
  recentDocuments: readonly RecentDocumentEntry[]
): RecentItem[] {
  const byId = new Map(apps.map(app => [app.id, app]))
  const documents = recentDocuments.flatMap((document): RecentItem[] => {
    const app = byId.get(document.appId)
    if (!app) return []
    const { id, lastOpenedAt, title } = document
    return [{ app, document, id, lastOpenedAt, title }]
  })
  const shown = new Set(documents.map(({ app }) => app.id))
  const others = recentApps.flatMap(({ appId, lastOpenedAt }): RecentItem[] => {
    const app = byId.get(appId)
    return app && !shown.has(appId) ? [{ app, id: appId, lastOpenedAt, title: app.name }] : []
  })
  return [...documents, ...others]
    .sort((a, b) => b.lastOpenedAt.getTime() - a.lastOpenedAt.getTime())
    .slice(0, MAX_ITEMS)
}

/** "5m ago" while it is today's news, then a date. */
export function describeTimeSince(then: Date, now: Date): string {
  const elapsed = now.getTime() - then.getTime()
  if (elapsed < MINUTE) return 'Just now'
  if (elapsed < HOUR) return `${Math.floor(elapsed / MINUTE)}m ago`
  if (elapsed < DAY) return `${Math.floor(elapsed / HOUR)}h ago`
  return dateFormatter.format(then)
}
