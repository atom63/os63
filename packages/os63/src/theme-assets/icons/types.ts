type IconPlatform = 'macos' | 'windows'

/** Each style is a full set of drawings: `vivid` in colour, `graphite` in black, white and one red. */
export type IconStyle = 'graphite' | 'vivid'

export interface IconAsset {
  appId: string
  src: string
  platform: IconPlatform
}
