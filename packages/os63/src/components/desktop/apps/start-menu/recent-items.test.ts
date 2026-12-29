import { describe, expect, it } from 'vitest'
import type { AppDefinition, RecentDocumentEntry } from '../../../../windowing/core/types'
import { describeTimeSince, getRecentItems } from './recent-items'

const at = (minutes: number) => new Date(2027, 0, 5, 12, minutes)
const app = (id: string): AppDefinition => ({
  component: () => null,
  description: '',
  icon: 'apps',
  id,
  name: id,
})
const photo: RecentDocumentEntry = {
  appId: 'preview',
  id: 'preview:/lake.webp',
  kind: 'image',
  lastOpenedAt: at(10),
  title: 'Lake',
  url: '/lake.webp',
}
const recentApp = (appId: string, minutes: number) => ({
  appId,
  icon: 'apps' as const,
  lastOpenedAt: at(minutes),
  name: appId,
})

describe('Recommended in the Start menu', () => {
  it('lists the last opened first, and a document in place of its app', () => {
    const items = getRecentItems(
      [app('preview'), app('notes'), app('settings')],
      [recentApp('settings', 5), recentApp('preview', 10), recentApp('notes', 20)],
      [photo]
    )
    expect(items.map(item => item.title)).toEqual(['notes', 'Lake', 'settings'])
  })

  it('leaves out what belongs to an app that is gone', () => {
    expect(getRecentItems([], [recentApp('notes', 1)], [photo])).toEqual([])
  })

  it('says how long ago', () => {
    expect(describeTimeSince(at(10), at(10))).toBe('Just now')
    expect(describeTimeSince(at(10), at(15))).toBe('5m ago')
    expect(describeTimeSince(at(0), at(125))).toBe('2h ago')
    expect(describeTimeSince(new Date(2026, 11, 28), at(0))).toBe('Dec 28')
  })
})
