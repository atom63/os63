import { Icons } from '@/lib/icons'
import { describe, expect, it } from 'vitest'
import { APP_ICON_THEMES } from '../../../../packages/os63/src/components/desktop/items/icons/icon-themes'
import { appComponents } from './app-components'
import {
  appIds,
  appMetadata,
  appNames,
  getAppMetadata,
  isAppId,
  resolveAppId,
} from './apps.metadata'

describe('OS63 app registry metadata', () => {
  it('keeps app ids unique and resolvable', () => {
    const uniqueAppIds = new Set(appIds)

    expect(uniqueAppIds.size).toBe(appIds.length)

    for (const appId of appIds) {
      expect(isAppId(appId)).toBe(true)
      expect(resolveAppId(appId)).toBe(appId)
      expect(getAppMetadata(appId)?.id).toBe(appId)
    }
  })

  it('exposes lightweight app names without loading registry consumers', () => {
    for (const app of appMetadata) {
      expect(appNames[app.id]).toBe(app.name)
    }
  })

  it('has a component binding for every app id', () => {
    for (const appId of appIds) {
      expect(appComponents[appId]).toBeTypeOf('function')
    }
  })

  it('uses available UI icons and color icon themes for every app', () => {
    for (const app of appMetadata) {
      if (typeof app.icon !== 'string') {
        continue
      }

      expect(Icons[app.icon], `${app.id} icon ${app.icon}`).toBeTruthy()
      expect(app.icon, `${app.id} app icon family`).toMatch(/^app[A-Z]/)
      expect(APP_ICON_THEMES[app.id], `${app.id} icon theme`).toBeDefined()
    }
  })

  it('includes the core daily-use OS applications', () => {
    expect(appIds).toEqual(expect.arrayContaining(['finder', 'settings', 'calculator', 'notes']))
  })

  it('keeps common apps launchable and pinned appropriately', () => {
    expect(getAppMetadata('calculator')).toMatchObject({
      name: 'Calculator',
      category: 'tool',
      isSingleton: true,
      isPinned: true,
    })
    expect(getAppMetadata('notes')).toMatchObject({
      name: 'Notes',
      category: 'tool',
      isSingleton: true,
      isPinned: true,
    })
    expect(getAppMetadata('slides')).toMatchObject({
      name: 'Slides',
      category: 'tool',
      isSingleton: false,
      isPinned: false,
    })
  })

  it('includes first-party creative app categories', () => {
    expect(getAppMetadata('halftone')).toMatchObject({
      name: 'Halftone Studio',
      category: 'creative',
      isSingleton: true,
    })
  })

  it('declares capabilities for apps that touch files', () => {
    expect(getAppMetadata('halftone')?.permissions).toEqual(
      expect.arrayContaining(['files.read', 'files.write', 'files.export'])
    )
  })

  it('derives content preview labels from serializable launch props', () => {
    expect(
      getAppMetadata('preview')?.preview?.getTitle?.({
        src: '/resume.pdf',
        title: 'Resume',
      })
    ).toBe('Resume')
    expect(
      getAppMetadata('preview')?.preview?.getTitle?.({
        src: '/documents/portfolio.pdf',
      })
    ).toBe('portfolio.pdf')
    expect(
      getAppMetadata('preview')?.preview?.getThumbnail?.({
        images: ['/wallpaper/horizon.webp'],
      })
    ).toBe('/wallpaper/horizon.webp')
    expect(
      getAppMetadata('mdx-viewer')?.preview?.getSubtitle?.({
        markdownUrl: '/finder/documents/hello-world.md',
      })
    ).toBe('Markdown document')
  })
})
