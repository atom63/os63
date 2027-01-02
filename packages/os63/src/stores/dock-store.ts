import { create } from 'zustand'
import { createOs63Storage } from '../core/storage'

export type MinimizeEffect = 'genie' | 'scale'

export interface DockSettings {
  /** Icons jump once when their app opens. */
  animatesOpening: boolean
  /** The Dock slides away until the pointer reaches the edge of the screen. */
  autoHides: boolean
  /** How much bigger than `size` an icon under the pointer gets, in px. 0 turns it off. */
  magnification: number
  /** How a window gets into the Dock: poured through a neck, or shrunk. */
  minimizeEffect: MinimizeEffect
  /** Minimized windows go into the icon of their app, not into places of their own. */
  minimizesIntoAppIcon: boolean
  showsIndicators: boolean
  /** Icon size at rest, in px. */
  size: number
}

export const DOCK_SIZE_RANGE = { max: 80, min: 32 } as const
export const DOCK_MAGNIFICATION_RANGE = { max: 64, min: 0 } as const

const DEFAULT_SETTINGS: DockSettings = {
  animatesOpening: true,
  autoHides: false,
  magnification: 24,
  minimizeEffect: 'genie',
  minimizesIntoAppIcon: false,
  showsIndicators: true,
  size: 48,
}

const storage = createOs63Storage<Partial<DockSettings>>('dock', { version: 1 })

const clamp = (value: unknown, { max, min }: { max: number; min: number }, otherwise: number) =>
  typeof value === 'number' && Number.isFinite(value)
    ? Math.min(max, Math.max(min, Math.round(value)))
    : otherwise

/** What is saved may be from another version, or damaged. */
function readSettings(): DockSettings {
  const saved: Partial<DockSettings> = storage.read() ?? {}
  const pick = (
    key: 'animatesOpening' | 'autoHides' | 'minimizesIntoAppIcon' | 'showsIndicators'
  ) => (typeof saved[key] === 'boolean' ? saved[key] : DEFAULT_SETTINGS[key])
  return {
    animatesOpening: pick('animatesOpening'),
    autoHides: pick('autoHides'),
    magnification: clamp(
      saved.magnification,
      DOCK_MAGNIFICATION_RANGE,
      DEFAULT_SETTINGS.magnification
    ),
    minimizeEffect: saved.minimizeEffect === 'scale' ? 'scale' : DEFAULT_SETTINGS.minimizeEffect,
    minimizesIntoAppIcon: pick('minimizesIntoAppIcon'),
    showsIndicators: pick('showsIndicators'),
    size: clamp(saved.size, DOCK_SIZE_RANGE, DEFAULT_SETTINGS.size),
  }
}

/** How the Dock looks and behaves, as people set it. The taskbar has no part in it. */
export const useDockSettings = create<DockSettings>()(readSettings)

export function changeDockSettings(change: Partial<DockSettings>): void {
  useDockSettings.setState(change)
  storage.write(useDockSettings.getState())
}

export const clearDockSettings = () => storage.remove()
