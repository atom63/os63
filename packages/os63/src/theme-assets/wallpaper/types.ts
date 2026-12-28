export interface WallpaperConfig {
  id: string
  name: string
  /** File name, under `/wallpaper/abstract` of the app. */
  src: string
  /** The version for dark mode. */
  darkSrc: string
}
