export type WallpaperCategory =
  'os63' | 'nature' | 'space' | 'abstract' | 'floral' | 'minimal' | 'texture'

export interface WallpaperConfig {
  id: string
  name: string
  category: WallpaperCategory
  /** File name; `resolveWallpaperSrc` gives the full path. */
  src: string
  /** The version for dark mode, when it has one. */
  darkSrc?: string
  /** Who took it, and its id on Unsplash. */
  photo?: { by: string; id: string }
}
