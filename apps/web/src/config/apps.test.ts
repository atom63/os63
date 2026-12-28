import { describe, expect, it } from 'vitest'
import { appComponents } from './app-components'
import { apps } from './apps'
import { appIds, isAppPutAway } from './apps.metadata'

describe('apps on the desktop', () => {
  it('lists the four apps of the first version, in Dock order', () => {
    const listed = apps.filter(app => !app.isHelper)
    expect(listed.map(app => app.id)).toEqual(['finder', 'preview', 'notes', 'settings'])
    expect(listed.every(app => app.isPinned)).toBe(true)
  })

  it('keeps the helpers other parts open, but never pins them', () => {
    const helpers = apps.filter(app => app.isHelper)
    expect(helpers.map(app => app.id)).toEqual(['about-system', 'mdx-viewer', 'document'])
    expect(helpers.some(app => app.isPinned)).toBe(false)
  })

  it('keeps the code of every app that is put away', () => {
    const putAway = appIds.filter(isAppPutAway)
    expect(putAway).toEqual(['agent-chat', 'slides', 'halftone', 'calculator'])
    for (const id of putAway) expect(appComponents[id]).toBeTypeOf('function')
  })
})
