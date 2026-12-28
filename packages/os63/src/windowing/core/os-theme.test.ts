import { describe, expect, it } from 'vitest'
import {
  getOsSystem,
  getOsSystemBehavior,
  getOsTheme,
  getOsThemeBehavior,
  inferOsSystemId,
  OS_SYSTEM_IDS,
  OS_SYSTEM_REGISTRY,
  OS_THEME_IDS,
  OS_THEME_REGISTRY,
} from './os-theme'

describe('OS system registry', () => {
  it('defines the supported production OS systems in order', () => {
    expect(OS_SYSTEM_IDS).toEqual(['macos', 'windows'])
  })

  it('keeps cosmetic theme ids in order', () => {
    expect(OS_THEME_IDS).toEqual(['macos', 'modern', 'aqua', 'retro', 'terminal'])
  })

  it('falls back unknown system and theme ids to the default macOS system and theme', () => {
    expect(getOsSystem('unknown').id).toBe('macos')
    expect(getOsSystemBehavior('unknown')).toEqual(OS_SYSTEM_REGISTRY.macos.behavior)
    expect(getOsTheme('unknown').id).toBe('macos')
    expect(getOsThemeBehavior('unknown')).toEqual(OS_SYSTEM_REGISTRY.macos.behavior)
  })

  it('keeps cosmetic themes from selecting architecture, except legacy Windows 11 migration', () => {
    expect(inferOsSystemId(undefined, 'aqua')).toBe('macos')
    expect(inferOsSystemId(undefined, 'retro')).toBe('macos')
    expect(inferOsSystemId(undefined, 'terminal')).toBe('macos')
    expect(inferOsSystemId(undefined, 'windows11')).toBe('windows')
    expect(inferOsSystemId('windows', 'aqua')).toBe('windows')
    expect(OS_THEME_REGISTRY.aqua.defaults.minSurfaceTint).toBe(12)
    expect(OS_THEME_REGISTRY.aqua.defaults.radiusScale).toBe('theme')
    expect(OS_THEME_REGISTRY.retro.defaults.radiusScale).toBe('theme')
    expect(OS_THEME_REGISTRY.terminal.defaults.fontFamily).toBe('mono')
    expect(OS_THEME_REGISTRY.terminal.defaults.radiusScale).toBe('theme')
  })

  it('keeps Windows system behavior distinct from macOS system behavior', () => {
    expect(OS_SYSTEM_REGISTRY.windows.behavior.controlSide).toBe('right')
    expect(OS_SYSTEM_REGISTRY.windows.behavior.dockPresence).toBe('taskbar')
    expect(OS_SYSTEM_REGISTRY.windows.behavior.appCenter.variant).toBe('start-menu')
    expect(OS_SYSTEM_REGISTRY.windows.behavior.appCenter.triggerPlacement).toBe('taskbar-start')
    expect(OS_SYSTEM_REGISTRY.windows.behavior.appCenter.showRecommended).toBe(true)
    expect(OS_SYSTEM_REGISTRY.windows.behavior.launcher.variant).toBe('taskbar')
    expect(OS_SYSTEM_REGISTRY.windows.behavior.launcher.iconPresentation).toBe('glyph')
    expect(OS_SYSTEM_REGISTRY.windows.behavior.launcher.showMagnification).toBe(false)
    expect(OS_SYSTEM_REGISTRY.windows.behavior.launcher.showSystemTray).toBe(true)
    expect(OS_SYSTEM_REGISTRY.macos.behavior.controlSide).toBe('left')
    expect(OS_SYSTEM_REGISTRY.macos.behavior.dockPresence).toBe('floating')
    expect(OS_SYSTEM_REGISTRY.macos.behavior.appCenter.variant).toBe('apps')
    expect(OS_SYSTEM_REGISTRY.macos.behavior.appCenter.triggerPlacement).toBe('dock')
    expect(OS_SYSTEM_REGISTRY.macos.behavior.appCenter.defaultView).toBe('category')
    expect(OS_SYSTEM_REGISTRY.macos.behavior.launcher.variant).toBe('dock')
    expect(OS_SYSTEM_REGISTRY.macos.behavior.launcher.clickRunningApp).toBe('focus-window')
    expect(OS_SYSTEM_REGISTRY.macos.behavior.launcher.iconPresentation).toBe('plate')
    expect(OS_SYSTEM_REGISTRY.macos.behavior.launcher.showMagnification).toBe(true)
  })
})
