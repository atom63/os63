import { describe, expect, it } from 'vitest'
import { SETTINGS_SECTIONS } from './settings-sections'

describe('SETTINGS_SECTIONS', () => {
  it('sends a search for icons to the page that has the icon setting', () => {
    const pages = SETTINGS_SECTIONS.filter(section => section.keywords.includes('icons'))
    expect(pages.map(page => page.id)).toEqual(['appearance'])
  })
})
