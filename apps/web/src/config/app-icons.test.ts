import { APP_ICON_ASSETS, resolveIconSrc } from '@atom63/os63/theme-assets'
import { describe, expect, it } from 'vitest'

const files = new Set(
  Object.keys(import.meta.glob('../../public/icons/**/*.webp', { query: '?url' }))
)

describe('app icon sets', () => {
  it.each(['vivid', 'graphite'] as const)('has a file for every app in the %s style', style => {
    const missing = Object.values(APP_ICON_ASSETS)
      .flatMap(asset =>
        asset ? [128, 256].map(size => resolveIconSrc(asset, { size, style })) : []
      )
      .filter(src => !files.has(`../../public${src}`))

    expect(missing).toEqual([])
  })
})
