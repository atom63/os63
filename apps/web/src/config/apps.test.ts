import { describe, expect, it } from 'vitest'
import { appComponents } from './app-components'
import { getApps } from './apps'
import { appIds, isAppPutAway } from './apps.metadata'

const apps = getApps('macos')

describe('apps on the desktop', () => {
  it('lists the four apps of the first version, in Dock order', () => {
    const listed = apps.filter(app => !app.isHelper)
    expect(listed.map(app => app.id)).toEqual(['finder', 'preview', 'notes', 'settings'])
    expect(listed.every(app => app.isPinned)).toBe(true)
  })

  it('keeps the helpers other parts open, but never pins them', () => {
    const helpers = apps.filter(app => app.isHelper)
    expect(helpers.map(app => app.id)).toEqual(['about-system'])
    expect(helpers.some(app => app.isPinned)).toBe(false)
  })

  it('keeps the code of every app that is put away', () => {
    const putAway = appIds.filter(isAppPutAway)
    expect(putAway).toEqual(['agent-chat', 'slides', 'halftone', 'calculator'])
    for (const id of putAway) expect(appComponents[id]).toBeTypeOf('function')
  })

  it('names the file manager as each system does', () => {
    const getName = (system: 'macos' | 'windows') =>
      getApps(system).find(app => app.id === 'finder')?.name
    expect(getName('macos')).toBe('Finder')
    expect(getName('windows')).toBe('File Explorer')
  })
})
