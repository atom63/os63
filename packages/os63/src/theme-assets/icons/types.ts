type IconPlatform = 'macos' | 'windows'

export interface IconAsset {
  appId: string
  src: string
  platform: IconPlatform
}
