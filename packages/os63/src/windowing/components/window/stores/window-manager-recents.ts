import { createOs63Storage } from '../../../../core/storage'
import type { RecentDocumentEntry } from '../../../core/types'
import { getCurrentAppId } from './renamed-apps'

export interface RecentAppSnapshot {
  appId: string
  lastOpenedAt: Date
}

type Stored<T> = Omit<T, 'lastOpenedAt'> & { lastOpenedAt: string }

const recentsStorage = createOs63Storage<{
  apps?: Array<Stored<RecentAppSnapshot>>
  documents?: Array<Stored<RecentDocumentEntry>>
}>('window-recents', { version: 1, legacyKeys: ['os63-window-recents-v1'] })

const pinsStorage = createOs63Storage<string[]>('dock-pins', {
  version: 1,
  legacyKeys: ['os63-dock-pins-v1'],
})

const toStored = <T extends { lastOpenedAt: Date }>(entry: T) => ({
  ...entry,
  lastOpenedAt: entry.lastOpenedAt.toISOString(),
})

const fromStored = <T extends { appId: string; lastOpenedAt: string }>(entry: T) => ({
  ...entry,
  appId: getCurrentAppId(entry.appId),
  lastOpenedAt: new Date(entry.lastOpenedAt),
})

export function loadRecents(): { apps: RecentAppSnapshot[]; documents: RecentDocumentEntry[] } {
  const stored = recentsStorage.read()
  return {
    // An app and the one it took over are now the same, and the later use counts.
    apps: (stored?.apps ?? [])
      .map(fromStored)
      .filter(({ appId }, index, all) => all.findIndex(app => app.appId === appId) === index),
    documents: (stored?.documents ?? []).map(entry => {
      const { appId } = fromStored(entry)
      return { ...fromStored(entry), id: `${appId}:${entry.url}` }
    }),
  }
}

export function saveRecents(apps: RecentAppSnapshot[], documents: RecentDocumentEntry[]): void {
  recentsStorage.write({ apps: apps.map(toStored), documents: documents.map(toStored) })
}

export function loadPinnedAppIds(): string[] | null {
  const ids: unknown = pinsStorage.read()
  return Array.isArray(ids) ? ids.filter(id => typeof id === 'string') : null
}

export const savePinnedAppIds = pinsStorage.write
export const clearPinnedAppIds = pinsStorage.remove
export const clearRecents = recentsStorage.remove
