import { PHOTO_WALLPAPERS } from './photos'
import type { WallpaperCategory, WallpaperConfig } from './types'

/** Our own drawings, made by scripts/wallpapers, then the photos. The first one is the default. */
export const WALLPAPER_CATALOG: readonly WallpaperConfig[] = [
  {
    id: 'abstract-daybreak',
    name: 'Daybreak',
    category: 'os63',
    src: 'atom63-daybreak-light.webp',
    darkSrc: 'atom63-daybreak-dark.webp',
  },
  {
    id: 'abstract-ridgeline',
    name: 'Ridgeline',
    category: 'os63',
    src: 'atom63-ridgeline-light.webp',
    darkSrc: 'atom63-ridgeline-dark.webp',
  },
  {
    id: 'abstract-pleats',
    name: 'Pleats',
    category: 'os63',
    src: 'atom63-pleats-light.webp',
    darkSrc: 'atom63-pleats-dark.webp',
  },
  ...PHOTO_WALLPAPERS,
]

/** The groups a picker shows, in order. */
export const WALLPAPER_CATEGORIES: ReadonlyArray<{ id: WallpaperCategory; name: string }> = [
  { id: 'os63', name: 'OS63' },
  { id: 'nature', name: 'Nature' },
  { id: 'space', name: 'Space' },
  { id: 'abstract', name: 'Abstract' },
  { id: 'floral', name: 'Floral' },
  { id: 'minimal', name: 'Minimal' },
  { id: 'texture', name: 'Texture' },
]

type ColorScheme = 'dark' | 'light'

const getFile = ({ darkSrc, src }: WallpaperConfig, colorMode: ColorScheme) =>
  colorMode === 'dark' ? (darkSrc ?? src) : src

export function resolveWallpaperSrc(
  config: WallpaperConfig,
  colorMode: ColorScheme = 'light'
): string {
  // Copies of our drawings in people's own files point at this folder.
  const folder = config.category === 'os63' ? 'abstract' : config.category
  return `/wallpaper/${folder}/${getFile(config, colorMode)}`
}

/** A small copy, for pickers and for reading its colours. */
export function resolveWallpaperThumbnail(
  config: WallpaperConfig,
  colorMode: ColorScheme = 'light'
): string {
  return `/wallpaper/thumbnails/${getFile(config, colorMode)}`
}

export function getWallpaperById(id: string): WallpaperConfig | undefined {
  return WALLPAPER_CATALOG.find(w => w.id === id)
}
