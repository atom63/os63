import { useWindowManager } from '@atom63/os63/windowing/components'
import { create } from 'zustand'
import type { SettingsSectionId } from './settings-sections'

/** The page Settings has yet to go to. */
export const useRequestedSection = create<{ section: SettingsSectionId | null }>()(() => ({
  section: null,
}))

/** Opens Settings at one of its pages, in the window it has or in a new one. */
export function openSettings(section: SettingsSectionId): void {
  useRequestedSection.setState({ section })
  useWindowManager.getState().launchApp('settings')
}
