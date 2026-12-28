import { describe, expect, it } from 'vitest'
import { resolveAppRouteLaunch } from './app-route-launch'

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

  it('resolves markdown viewer launch props from known params', () => {
    expect(
      resolveAppRouteLaunch('/mdx-viewer', {
        markdownUrl: '/content/work/case-study.mdx',
        title: 'Case Study',
        contentType: 'work',
        contentSlug: 'case-study',
        ignored: 'nope',
      })
    ).toEqual({
      appId: 'mdx-viewer',
      props: {
        markdownUrl: '/content/work/case-study.mdx',
        title: 'Case Study',
        contentType: 'work',
        contentSlug: 'case-study',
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

  it('resolves docs aliases to markdown viewer launch props', () => {
    expect(resolveAppRouteLaunch('/docs/hello-world')).toEqual({
      appId: 'mdx-viewer',
      props: {
        markdownUrl: '/finder/documents/hello-world.md',
        title: 'Hello World',
        contentType: 'docs',
        contentSlug: 'hello-world',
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
