import { describe, expect, it } from 'vitest'
import { getSettingsSections } from './settings-sections'

describe('getSettingsSections', () => {
  it('sends a search for icons to the page that has the icon setting', () => {
    const pages = getSettingsSections('macos').filter(section => section.keywords.includes('icons'))
    expect(pages.map(page => page.id)).toEqual(['appearance'])
  })

  it('has the same pages on Windows, under the names people know there', () => {
    const mac = getSettingsSections('macos')
    const windows = getSettingsSections('windows')
    expect(windows.map(page => page.id)).toEqual(mac.map(page => page.id))
    expect(windows.map(page => page.label)).toEqual([
      'Personalization',
      'Taskbar',
      'Background',
      'Location',
      'Atom63',
      'About',
    ])
  })
})
