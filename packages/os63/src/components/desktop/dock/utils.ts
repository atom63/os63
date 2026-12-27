import type { Window } from '../../../windowing/core/types'

export function getTopAppWindowEntry(entries: Array<[string, Window]>, appId: string) {
  return entries
    .filter(([, window]) => window.appId === appId)
    .sort(([, a], [, b]) => b.zIndex - a.zIndex)[0]
}
