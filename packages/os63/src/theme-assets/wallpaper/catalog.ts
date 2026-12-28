import type { WallpaperConfig } from './types'

/** Our own drawings, made by scripts/wallpapers. The first one is the default. */
export const WALLPAPER_CATALOG: readonly WallpaperConfig[] = [
  {
    id: 'abstract-daybreak',
    name: 'Daybreak',
    src: 'atom63-daybreak-light.webp',
    darkSrc: 'atom63-daybreak-dark.webp',
  },
  {
    id: 'abstract-ridgeline',
    name: 'Ridgeline',
    src: 'atom63-ridgeline-light.webp',
    darkSrc: 'atom63-ridgeline-dark.webp',
  },
  {
    id: 'abstract-pleats',
    name: 'Pleats',
    src: 'atom63-pleats-light.webp',
    darkSrc: 'atom63-pleats-dark.webp',
  },
]

export function resolveWallpaperSrc(
  { darkSrc, src }: WallpaperConfig,
  colorMode: 'dark' | 'light' = 'light'
): string {
  return `/wallpaper/abstract/${colorMode === 'dark' ? darkSrc : src}`
}

export function getWallpaperById(id: string): WallpaperConfig | undefined {
  return WALLPAPER_CATALOG.find(w => w.id === id)
}
