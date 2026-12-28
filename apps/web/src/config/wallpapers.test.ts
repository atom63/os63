import { resolveWallpaperSrc, WALLPAPER_CATALOG } from '@atom63/os63/theme-assets'
import { expect, it } from 'vitest'

const shipped = Object.keys(import.meta.glob('/public/wallpaper/**/*.webp'))

it('ships a light and a dark file for every wallpaper, and no others', () => {
  const files = WALLPAPER_CATALOG.flatMap(wallpaper => [
    `/public${resolveWallpaperSrc(wallpaper, 'light')}`,
    `/public${resolveWallpaperSrc(wallpaper, 'dark')}`,
  ])
  expect(new Set(files)).toEqual(new Set(shipped))
})
