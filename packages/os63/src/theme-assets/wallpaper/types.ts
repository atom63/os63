export type WallpaperCategory =
  'abstract' | 'nature' | 'space' | 'minimal' | 'texture' | 'floral' | 'archived'

type WallpaperTone = 'warm' | 'cool' | 'neutral' | 'vibrant' | 'monochrome'

export interface WallpaperConfig {
  id: string
  name: string
  src: string
  /** The version for dark mode, when the wallpaper has one. */
  darkSrc?: string
  category: WallpaperCategory
  tone: WallpaperTone
  accentHints?: string[]
}

export interface WallpaperCategoryMeta {
  id: WallpaperCategory
  name: string
  description: string
}

type WallpaperShuffleMode = 'on-load' | 'interval'

interface WallpaperShuffleFilter {
  category?: WallpaperCategory
  tone?: WallpaperTone
}

export interface WallpaperShuffle {
  enabled: boolean
  mode: WallpaperShuffleMode
  intervalMinutes: number
  filter?: WallpaperShuffleFilter
}
