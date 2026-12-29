import {
  resolveWallpaperSrc,
  resolveWallpaperThumbnail,
  WALLPAPER_CATALOG,
} from '@atom63/os63/theme-assets'
import { expect, it } from 'vitest'

const shipped = Object.keys(import.meta.glob('/public/wallpaper/**/*.webp'))

it('ships every wallpaper and its thumbnail, light and dark, and no other file', () => {
  const files = WALLPAPER_CATALOG.flatMap(wallpaper => [
    `/public${resolveWallpaperSrc(wallpaper, 'light')}`,
    `/public${resolveWallpaperSrc(wallpaper, 'dark')}`,
    `/public${resolveWallpaperThumbnail(wallpaper, 'light')}`,
    `/public${resolveWallpaperThumbnail(wallpaper, 'dark')}`,
  ])
  expect(new Set(files)).toEqual(new Set(shipped))
})
