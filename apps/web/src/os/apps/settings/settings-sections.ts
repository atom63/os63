import type { IconName } from '@atom63/icons/icons'
import type { OsSystemId } from '@atom63/os63/windowing'
import { usePersonalizationStore } from '@/stores/personalization-store'

export type SettingsSectionId =
  'about' | 'appearance' | 'atom63' | 'dock' | 'location' | 'wallpaper'

export interface SettingsSectionInfo {
  /** The colour of the tile behind the icon. */
  className: string
  icon: IconName
  /** The colour of the icon on Windows, which has no tile behind it. */
  iconClassName: string
  id: SettingsSectionId
  /** What is on the page, for the search. */
  keywords: string
  label: string
}

const SECTIONS: readonly SettingsSectionInfo[] = [
  {
    className: 'bg-category-blue',
    icon: 'sun',
    iconClassName: 'text-category-blue',
    id: 'appearance',
    keywords: 'mode light dark auto accent color text size icons icon style vivid graphite',
    label: 'Appearance',
  },
  {
    className: 'bg-category-neutral',
    icon: 'appWindow',
    iconClassName: 'text-category-neutral',
    id: 'dock',
    keywords: 'dock size magnification hide minimize animate indicators',
    label: 'Desktop & Dock',
  },
  {
    className: 'bg-category-cyan',
    icon: 'image',
    iconClassName: 'text-category-cyan',
    id: 'wallpaper',
    keywords: 'background picture desktop',
    label: 'Wallpaper',
  },
  {
    className: 'bg-category-green',
    icon: 'location',
    iconClassName: 'text-category-green',
    id: 'location',
    keywords: 'city time zone weather',
    label: 'Location',
  },
  {
    className: 'bg-category-violet',
    icon: 'palette',
    iconClassName: 'text-category-violet',
    id: 'atom63',
    keywords:
      'design system theme macos windows modern aqua retro terminal surface tint radius font reset',
    label: 'Atom63',
  },
  {
    className: 'bg-category-gray',
    icon: 'info',
    iconClassName: 'text-category-gray',
    id: 'about',
    keywords: 'version source code credits',
    label: 'About',
  },
]

/** What Windows calls the same pages. */
const WINDOWS_PAGES: Partial<Record<SettingsSectionId, Partial<SettingsSectionInfo>>> = {
  appearance: { label: 'Personalization' },
  dock: { keywords: 'search task view widgets hide', label: 'Taskbar' },
  wallpaper: { keywords: 'wallpaper picture desktop', label: 'Background' },
}

const WINDOWS_SECTIONS = SECTIONS.map(info => ({ ...info, ...WINDOWS_PAGES[info.id] }))

/** The pages of Settings, as the system calls them. */
export const getSettingsSections = (
  system: OsSystemId = usePersonalizationStore.getState().osSystem
): readonly SettingsSectionInfo[] => (system === 'windows' ? WINDOWS_SECTIONS : SECTIONS)

export const useSettingsSections = () =>
  getSettingsSections(usePersonalizationStore(state => state.osSystem))
