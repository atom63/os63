import { APP_ICON_ASSETS, resolveIconSrc } from '@atom63/os63/theme-assets'
import { describe, expect, it } from 'vitest'

const files = new Set(
  Object.keys(import.meta.glob('../../public/icons/**/*.webp', { query: '?url' }))
)

const sets = (['macos', 'windows'] as const).flatMap(system =>
  (['vivid', 'graphite'] as const).map(style => ({ system, style }))
)

describe('app icon sets', () => {
  it.each(sets)('has a file for every app on $system in the $style style', options => {
    const missing = Object.values(APP_ICON_ASSETS)
      .flatMap(asset =>
        asset ? [128, 256].map(size => resolveIconSrc(asset, { size, ...options })) : []
      )
      .filter(src => !files.has(`../../public${src}`))

    expect(missing).toEqual([])
  })

  it('draws an app differently on each system', () => {
    const finder = APP_ICON_ASSETS.finder
    if (!finder) throw new Error('Finder has no icon')
    const srcs = sets.map(options => resolveIconSrc(finder, options))

    expect(new Set(srcs).size).toBe(sets.length)
  })
})
