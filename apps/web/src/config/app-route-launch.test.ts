import { getAppMetadata } from './apps.metadata'
import { useWindowManager } from '@atom63/os63/windowing/components'
import { describe, expect, it } from 'vitest'
import { openRouteLaunch, resolveAppRouteLaunch } from './app-route-launch'

describe('OS63 app route launch resolver', () => {
  it('resolves direct app paths through the app registry', () => {
    expect(resolveAppRouteLaunch('/settings')).toEqual({
      appId: 'settings',
      props: {},
    })
    expect(resolveAppRouteLaunch('/finder/')).toEqual({
      appId: 'finder',
      props: {},
    })
    expect(resolveAppRouteLaunch('/slides')).toEqual({
      appId: 'slides',
      props: {},
    })
  })

  it('ignores unknown and nested paths', () => {
    expect(resolveAppRouteLaunch('/work/case-study')).toBeNull()
    expect(resolveAppRouteLaunch('/unknown')).toBeNull()
    expect(resolveAppRouteLaunch('/settings/profile')).toBeNull()
    expect(resolveAppRouteLaunch('/')).toBeNull()
  })

  it('opens a link to the old document viewer in Preview', () => {
    expect(resolveAppRouteLaunch('/document', '?src=/resume.pdf&title=Resume')).toEqual({
      appId: 'preview',
      props: {
        src: '/resume.pdf',
        title: 'Resume',
      },
    })
  })

  it('requires a file for Preview', () => {
    expect(resolveAppRouteLaunch('/document', '?title=Missing')).toBeNull()
  })

  it('opens a link to the old Markdown viewer in Preview', () => {
    expect(
      resolveAppRouteLaunch('/mdx-viewer', {
        markdownUrl: '/content/work/case-study.mdx',
        title: 'Case Study',
        contentType: 'work',
        contentSlug: 'case-study',
        ignored: 'nope',
      })
    ).toEqual({
      appId: 'preview',
      props: {
        markdownUrl: '/content/work/case-study.mdx',
        title: 'Case Study',
      },
    })
  })

  it('resolves preview images from repeated search params', () => {
    const params = new URLSearchParams()
    params.append('images', '/wallpaper/a.webp')
    params.append('images', '/wallpaper/b.webp')
    params.set('initialIndex', '1')
    params.set('title', 'Wallpaper')

    expect(resolveAppRouteLaunch('/preview', params)).toEqual({
      appId: 'preview',
      props: {
        images: ['/wallpaper/a.webp', '/wallpaper/b.webp'],
        initialIndex: 1,
        title: 'Wallpaper',
      },
    })
  })

  it('ignores invalid preview indices', () => {
    expect(resolveAppRouteLaunch('/preview', '?image=/wallpaper/a.webp&initialIndex=-1')).toEqual({
      appId: 'preview',
      props: {
        images: ['/wallpaper/a.webp'],
      },
    })
  })

  it('opens a document by its short address', () => {
    expect(resolveAppRouteLaunch('/docs/hello-world')).toEqual({
      appId: 'preview',
      props: {
        markdownUrl: '/finder/documents/hello-world.md',
        title: 'Hello World',
      },
    })
  })

  it('rejects unsafe alias slugs', () => {
    expect(resolveAppRouteLaunch('/docs/../secret')).toBeNull()
    expect(resolveAppRouteLaunch('/docs/HelloWorld')).toBeNull()
  })

  it('passes slides slug search params through as launch props', () => {
    expect(resolveAppRouteLaunch('/slides', '?slug=team-review&title=Team%20Review')).toEqual({
      appId: 'slides',
      props: {
        slug: 'team-review',
        title: 'Team Review',
      },
    })
  })

  it('accepts deck as a slides slug alias', () => {
    expect(resolveAppRouteLaunch('/slides', '?deck=team-review')).toEqual({
      appId: 'slides',
      props: { slug: 'team-review' },
    })
  })
})

describe('openRouteLaunch', () => {
  // Any open window of the app used to take the link, so its file never opened.
  it('opens a file beside another one, and only once', () => {
    const { launchApp, registerApp } = useWindowManager.getState()
    registerApp({ ...getAppMetadata('preview'), component: () => null } as never)
    launchApp('preview', { images: ['/a.webp'], initialIndex: 0, title: 'A' })
    const request = resolveAppRouteLaunch('/docs/hello-world')
    if (!request) throw new Error('No request')
    openRouteLaunch(request)
    openRouteLaunch(request)
    const files = [...useWindowManager.getState().windows.values()].map(
      window => (window.metadata.appProps as Record<string, unknown>).markdownUrl
    )
    expect(files).toEqual([undefined, '/finder/documents/hello-world.md'])
  })
})
