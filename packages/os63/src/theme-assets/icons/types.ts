/** Every icon is drawn once for each system: on a plate for the Mac, with its own outline for Windows. */
export type IconSystem = 'macos' | 'windows'

/** Each style is a full set of drawings: `vivid` in colour, `graphite` in black, white and one red. */
export type IconStyle = 'graphite' | 'vivid'

export interface IconAsset {
  appId: string
  src: string
}
