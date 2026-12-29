import type { IconName } from '@atom63/icons/icons'

export type SettingsSectionId =
  'about' | 'appearance' | 'atom63' | 'dock' | 'location' | 'wallpaper'

export interface SettingsSectionInfo {
  /** The colour of the tile behind the icon. */
  className: string
  icon: IconName
  id: SettingsSectionId
  /** What is on the page, for the search. */
  keywords: string
  label: string
}

export const SETTINGS_SECTIONS: readonly SettingsSectionInfo[] = [
  {
    className: 'bg-category-blue',
    icon: 'sun',
    id: 'appearance',
    keywords: 'mode light dark auto accent color text size icons icon style vivid graphite',
    label: 'Appearance',
  },
  {
    className: 'bg-category-neutral',
    icon: 'appWindow',
    id: 'dock',
    keywords: 'dock size magnification hide minimize animate indicators taskbar',
    label: 'Desktop & Dock',
  },
  {
    className: 'bg-category-cyan',
    icon: 'image',
    id: 'wallpaper',
    keywords: 'background picture desktop',
    label: 'Wallpaper',
  },
  {
    className: 'bg-category-green',
    icon: 'location',
    id: 'location',
    keywords: 'city time zone weather',
    label: 'Location',
  },
  {
    className: 'bg-category-violet',
    icon: 'palette',
    id: 'atom63',
    keywords:
      'design system theme macos windows modern aqua retro terminal surface tint radius font reset',
    label: 'Atom63',
  },
  {
    className: 'bg-category-gray',
    icon: 'info',
    id: 'about',
    keywords: 'version source code credits',
    label: 'About',
  },
]
