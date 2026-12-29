import type { WallpaperId } from '@/stores/personalization-store'
import {
  inferOsSystemId,
  isOsThemeId,
  type OsSystemId,
  type OsThemeId,
} from '@atom63/os63/windowing'
import { useEffect } from 'react'

export interface Os63RootAttributeState {
  colorScheme: 'light' | 'dark'
  osSystem: OsSystemId | string
  uiTheme: OsThemeId | string
  wallpaper: WallpaperId | string
}

export function applyOs63RootAttributes(state: Os63RootAttributeState) {
  document.documentElement.dataset.os63System = inferOsSystemId(state.osSystem, state.uiTheme)
  document.documentElement.dataset.os63UiTheme = isOsThemeId(state.uiTheme)
    ? state.uiTheme
    : 'macos'
  document.documentElement.dataset.os63ColorScheme = state.colorScheme
  document.documentElement.dataset.os63Wallpaper = state.wallpaper === 'none' ? 'none' : 'image'
}

function useOs63RootAttributes(state: Os63RootAttributeState) {
  useEffect(() => {
    applyOs63RootAttributes(state)
  }, [state.colorScheme, state.osSystem, state.uiTheme, state.wallpaper])
}

export default useOs63RootAttributes
