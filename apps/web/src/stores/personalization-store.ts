import { toDsPersonalizationState } from '@/os/apps/settings/appearance/to-ds-personalization'
import {
  getWallpaperById,
  getWallpapersByCategory,
  resolveWallpaperSrc,
  WALLPAPER_CATALOG,
  type IconStyle,
  type WallpaperShuffle,
} from '@atom63/os63/theme-assets'
import {
  getOsTheme,
  inferOsSystemId,
  isOsSystemId,
  type OsSystemId,
  type OsThemeId,
} from '@atom63/os63/windowing'
import {
  applyAutoColorRamp,
  AUTO_FALLBACK_COLOR,
  clearAutoColorRamp,
  extractDominantColor,
  isAutoPrimary,
  type BrandId as PrimaryPalette,
  type SurfaceId as SurfacePalette,
  withColorNames,
} from '@atom63/ui-react/theme'
import { applyPersonalization } from '@atom63/ui-react/theme'
import { create } from 'zustand'
import { createJSONStorage, persist, subscribeWithSelector } from 'zustand/middleware'
import { immer } from 'zustand/middleware/immer'
import { shallow } from 'zustand/shallow'

// Wallpaper Filter Presets
export const WALLPAPER_FILTERS = [
  { id: 'none', name: 'None', css: 'none' },
  { id: 'vivid', name: 'Vivid', css: 'saturate(1.4) contrast(1.05)' },
  { id: 'muted', name: 'Muted', css: 'saturate(0.6) brightness(1.05)' },
  { id: 'warm', name: 'Warm', css: 'sepia(0.2) saturate(1.15) brightness(1.02)' },
  { id: 'cool', name: 'Cool', css: 'saturate(0.9) hue-rotate(10deg) brightness(1.03)' },
  { id: 'mono', name: 'Mono', css: 'grayscale(1)' },
  { id: 'noir', name: 'Noir', css: 'grayscale(1) contrast(1.2) brightness(0.95)' },
  { id: 'fade', name: 'Fade', css: 'saturate(0.5) brightness(1.1) contrast(0.9)' },
] as const

export const SHUFFLE_INTERVAL_OPTIONS = [
  { id: '0.5', name: '30 sec', minutes: 0.5 },
  { id: '5', name: '5 min', minutes: 5 },
  { id: '15', name: '15 min', minutes: 15 },
  { id: '30', name: '30 min', minutes: 30 },
  { id: '60', name: '1 hour', minutes: 60 },
] as const

export type ShuffleIntervalId = (typeof SHUFFLE_INTERVAL_OPTIONS)[number]['id']
export type WallpaperFilter = (typeof WALLPAPER_FILTERS)[number]['id']
export type FontFamily = 'theme' | 'sans' | 'serif' | 'mono' | 'pixel'
export type TypographyScale = 'compact' | 'normal' | 'comfortable' | 'large'
export type WallpaperId = string
export type UITheme = OsThemeId
export type OSSystem = OsSystemId
export type RadiusScale = 'theme' | 'none' | 'subtle' | 'default' | 'round'
export type IconTheme = 'color' | 'neutral' | 'primary' | 'realistic'

interface PersonalizationSettings {
  fontFamily: FontFamily
  /** Which drawings the realistic icon theme shows */
  iconStyle: IconStyle
  iconTheme: IconTheme
  osSystem: OSSystem
  primary: PrimaryPalette
  radiusScale: RadiusScale
  surface: SurfacePalette
  /** 0–100% blend of primary into surface neutrals */
  surfaceTint: number
  typographyScale: TypographyScale
  uiTheme: UITheme
  wallpaper: WallpaperId
  wallpaperFilter: WallpaperFilter
  wallpaperShuffle: WallpaperShuffle
}

interface PersonalizationState extends PersonalizationSettings {
  debugMode: boolean
  // Saved values before theme switch (for restoring on return to Modern)
  preThemeFont: FontFamily | null
  preThemeRadiusScale: RadiusScale | null
  preThemeSurfaceTint: number | null
  // Settings before each change, and the ones undone, latest last
  redoStack: PersonalizationSettings[]
  undoStack: PersonalizationSettings[]
}

interface PersonalizationActions {
  /** Force a re-apply of the current settings (e.g. after a color-mode change,
   *  which the store doesn't observe — it's owned by theme-context). */
  applyNow: () => void
  getCurrentWallpaperSrc: (colorMode?: 'dark' | 'light') => string | null
  redo: () => void
  reset: () => void
  setDebugMode: (enabled: boolean) => void
  setFontFamily: (fontFamily: FontFamily) => void
  setIconStyle: (iconStyle: IconStyle) => void
  setIconTheme: (iconTheme: IconTheme) => void
  setOSSystem: (osSystem: OSSystem) => void
  setPrimary: (primary: PrimaryPalette) => void
  setRadiusScale: (scale: RadiusScale) => void
  setSurface: (surface: SurfacePalette) => void
  setSurfaceTint: (tint: number) => void
  setTypographyScale: (scale: TypographyScale) => void
  setUITheme: (uiTheme: UITheme) => void
  setWallpaper: (wallpaper: WallpaperId) => void
  setWallpaperFilter: (filter: WallpaperFilter) => void
  setWallpaperShuffle: (shuffle: Partial<WallpaperShuffle>) => void
  shuffleWallpaperNow: () => void
  toggleDebugMode: () => void
  undo: () => void
}

type PersonalizationStore = PersonalizationState & PersonalizationActions

const defaultSettings: PersonalizationSettings = {
  primary: 'blue',
  surface: 'gray',
  surfaceTint: 0,
  fontFamily: 'theme',
  typographyScale: 'normal',
  radiusScale: 'theme',
  wallpaper: WALLPAPER_CATALOG[0]?.id ?? 'none',
  wallpaperFilter: 'none',
  wallpaperShuffle: {
    enabled: false,
    mode: 'interval',
    intervalMinutes: 5,
  },
  uiTheme: 'modern',
  osSystem: 'macos',
  iconStyle: 'vivid',
  iconTheme: 'realistic',
}

const defaultState: PersonalizationState = {
  ...defaultSettings,
  debugMode: false,
  preThemeFont: null,
  preThemeRadiusScale: null,
  preThemeSurfaceTint: null,
  undoStack: [],
  redoStack: [],
}

const MAX_UNDO_STEPS = 10

/** What undo, reset and storage cover: every setting, and nothing else in the store. */
function pickSettings(state: PersonalizationState): PersonalizationSettings {
  const keys = Object.keys(defaultSettings) as Array<keyof PersonalizationSettings>
  return Object.fromEntries(
    keys.map(key => [key, state[key]])
  ) as unknown as PersonalizationSettings
}

/** Theme-specific defaults applied when switching UI themes.
 *  Extracted to keep setUITheme's cognitive complexity low. */
function applyThemeDefaults(state: PersonalizationState, uiTheme: UITheme) {
  const theme = getOsTheme(uiTheme)
  // Save pre-theme values when leaving Modern
  if (uiTheme !== 'modern' && state.uiTheme === 'modern') {
    state.preThemeFont = state.fontFamily
    state.preThemeRadiusScale = state.radiusScale
    state.preThemeSurfaceTint = state.surfaceTint
  }

  // Font suggestion per theme
  if (uiTheme === 'modern' && state.preThemeFont) {
    state.fontFamily = state.preThemeFont
    state.preThemeFont = null
  } else {
    state.fontFamily = theme.defaults.fontFamily
  }

  if (uiTheme === 'modern' && state.preThemeRadiusScale) {
    state.radiusScale = state.preThemeRadiusScale
    state.preThemeRadiusScale = null
  } else {
    state.radiusScale = theme.defaults.radiusScale
  }

  state.surfaceTint = Math.max(state.surfaceTint, theme.defaults.minSurfaceTint)
  state.iconTheme = theme.defaults.iconTheme

  // Returning to Modern: restore saved surface tint
  if (uiTheme === 'modern' && state.preThemeSurfaceTint !== null) {
    state.surfaceTint = state.preThemeSurfaceTint
    state.preThemeSurfaceTint = null
  }
}

// CSS Variable Update Function - Direct Abstraction Layer Updates
// Directly updates CSS custom properties at the abstraction layer for reliable theming
const updateCSSVariables = (state: PersonalizationState) => {
  requestAnimationFrame(() => {
    const root = document.documentElement
    // Color mode is owned by theme-context (it toggles the `.dark` class);
    // mirror it into the DS state so applyPersonalization re-asserts the same
    // value + sets [data-a63-mode] and the mode-dependent surfaces resolve.
    const isDark = root.classList.contains('dark')

    // DS-native personalization: sets [data-a63-*] + --a63-surface-tint (the
    // semantic layer every @atom63/ui-react component reads). Never writes
    // inline --primary/--surface-* (that would shadow the --a63-* layer).
    applyPersonalization(toDsPersonalizationState(state, isDark ? 'dark' : 'light'))

    // Material paint is driven by applyPersonalization → [data-a63-theme].
    // OS63-local Tailwind/toast variants use [data-os63-ui-theme] via root-attributes.

    // Add transition class for smooth color changes
    root.classList.add('changing-theme')
    setTimeout(() => {
      root.classList.remove('changing-theme')
    }, 300)
  })
}

function pickRandomWallpaper(currentId: string, shuffle: WallpaperShuffle): string {
  let pool = WALLPAPER_CATALOG
  if (shuffle.filter?.category) {
    pool = getWallpapersByCategory(shuffle.filter.category)
  }
  if (shuffle.filter?.tone) {
    pool = pool.filter(w => w.tone === shuffle.filter!.tone)
  }
  const candidates = pool.filter(w => w.id !== currentId)
  if (candidates.length === 0) return currentId
  return candidates[Math.floor(Math.random() * candidates.length)].id
}

function prefetchWallpaper(wallpaperId: string) {
  const config = getWallpaperById(wallpaperId)
  if (!config) return
  const src = resolveWallpaperSrc(config)
  const img = new Image()
  img.src = src
}

const AUTO_COLOR_STORAGE_KEY = 'personalization-auto-color'

function loadPersistedAutoColor() {
  try {
    const raw = localStorage.getItem(AUTO_COLOR_STORAGE_KEY)
    if (!raw) return AUTO_FALLBACK_COLOR
    const parsed = JSON.parse(raw)
    if (typeof parsed.hue === 'number' && typeof parsed.saturation === 'number') {
      return parsed as { hue: number; saturation: number }
    }
  } catch {
    /* ignore */
  }
  return AUTO_FALLBACK_COLOR
}

function persistAutoColor(color: { hue: number; saturation: number }) {
  try {
    localStorage.setItem(AUTO_COLOR_STORAGE_KEY, JSON.stringify(color))
  } catch {
    /* ignore */
  }
}

let lastAutoColor = loadPersistedAutoColor()
let autoExtractGeneration = 0

function resolveAutoPrimary() {
  const state = usePersonalizationStore.getState()
  const root = document.documentElement
  if (!isAutoPrimary(state.primary)) {
    clearAutoColorRamp(root)
    return
  }
  applyAutoColorRamp(root, lastAutoColor)
  const config = getWallpaperById(state.wallpaper)
  if (!config) return
  const src = resolveWallpaperSrc(config)
  const gen = ++autoExtractGeneration
  // extractDominantColor swallows its own failures and resolves to null.
  void extractDominantColor(src).then(color => {
    if (gen !== autoExtractGeneration) return
    const current = usePersonalizationStore.getState()
    if (!isAutoPrimary(current.primary)) return
    lastAutoColor = color ?? AUTO_FALLBACK_COLOR
    persistAutoColor(lastAutoColor)
    applyAutoColorRamp(root, lastAutoColor)
    updateCSSVariables(usePersonalizationStore.getState())
  })
}

// Create the store with middleware
export const usePersonalizationStore = create<PersonalizationStore>()(
  persist(
    subscribeWithSelector(
      immer((set, get) => {
        /** Change settings as one step that undo takes back. */
        const change = (recipe: (settings: PersonalizationState) => void) =>
          set(state => {
            state.undoStack = [...state.undoStack, pickSettings(get())].slice(-MAX_UNDO_STEPS)
            state.redoStack = []
            recipe(state)
          })

        /** Go back to the settings on top of one stack, leaving the current ones on the other. */
        const step = (from: 'redoStack' | 'undoStack', to: 'redoStack' | 'undoStack') => {
          const state = get()
          const target = state[from].at(-1)
          if (!target) return
          set({
            ...target,
            [from]: state[from].slice(0, -1),
            [to]: [...state[to], pickSettings(state)],
          })
        }

        return {
          ...defaultState,

          setPrimary: primary => change(state => void (state.primary = primary)),
          setSurface: surface => change(state => void (state.surface = surface)),
          setSurfaceTint: tint => change(state => void (state.surfaceTint = tint)),
          setFontFamily: fontFamily => change(state => void (state.fontFamily = fontFamily)),
          setTypographyScale: scale => change(state => void (state.typographyScale = scale)),
          setRadiusScale: scale => change(state => void (state.radiusScale = scale)),
          setOSSystem: osSystem => change(state => void (state.osSystem = osSystem)),
          setIconStyle: iconStyle => change(state => void (state.iconStyle = iconStyle)),
          setIconTheme: iconTheme => change(state => void (state.iconTheme = iconTheme)),
          setWallpaper: wallpaper => change(state => void (state.wallpaper = wallpaper)),
          setWallpaperFilter: filter => change(state => void (state.wallpaperFilter = filter)),
          setWallpaperShuffle: partial =>
            change(state => void Object.assign(state.wallpaperShuffle, partial)),
          setUITheme: uiTheme =>
            change(state => {
              applyThemeDefaults(state, uiTheme)
              state.uiTheme = uiTheme
            }),
          reset: () => change(state => void Object.assign(state, defaultSettings)),

          undo: () => step('undoStack', 'redoStack'),
          redo: () => step('redoStack', 'undoStack'),

          // Not a step to undo: the desktop does this by itself.
          shuffleWallpaperNow: () => {
            const { wallpaper, wallpaperShuffle } = get()
            const next = pickRandomWallpaper(wallpaper, wallpaperShuffle)
            set({ wallpaper: next })
            prefetchWallpaper(pickRandomWallpaper(next, wallpaperShuffle))
          },

          getCurrentWallpaperSrc: colorMode => {
            const config = getWallpaperById(get().wallpaper)
            return config ? resolveWallpaperSrc(config, colorMode) : null
          },

          setDebugMode: enabled => set({ debugMode: enabled }),
          toggleDebugMode: () => set({ debugMode: !get().debugMode }),
          applyNow: () => updateCSSVariables(get()),
        }
      })
    ),
    {
      name: 'personalization-settings',
      version: 9,
      storage: createJSONStorage(() => ({
        getItem: name => globalThis.window.localStorage.getItem(name),
        removeItem: name => globalThis.window.localStorage.removeItem(name),
        setItem: (name, value) => globalThis.window.localStorage.setItem(name, value),
      })),
      // Only persist the settings, not the undo steps
      partialize: state => ({ ...pickSettings(state), debugMode: state.debugMode }),
      migrate: (persisted: unknown, version: number) => {
        const state = persisted as Record<string, unknown>
        if (version === 0 || !version) {
          // Migrate old theme IDs
          const theme = state.uiTheme as string | undefined
          if (theme === 'glass') {
            state.uiTheme = 'modern'
          }
        }
        if (state.uiTheme === 'editorial') {
          state.uiTheme = 'modern'
        }
        if (state.uiTheme === 'windows11') {
          state.osSystem = 'windows'
          state.uiTheme = 'modern'
        }
        // Consolidate legacy product id `y2k` onto canonical DS id `retro`
        if (state.uiTheme === 'y2k') {
          state.uiTheme = 'retro'
        }
        // v5: brand and surface ids b1–b6 / n1–n6 became color names.
        if (version < 5) {
          const { brand, surface } = withColorNames({
            brand: state.primary as PrimaryPalette | undefined,
            surface: state.surface as SurfacePalette | undefined,
          })
          if (brand) state.primary = brand
          if (surface) state.surface = surface
        }
        // v6: `sans` was the default and left each theme its own faces. `theme`
        // now means that, and `sans` sets every theme in Geist.
        if (version < 6 && state.fontFamily === 'sans') {
          state.fontFamily = 'theme'
        }
        // v7: the same change for the radius. Retro and Terminal used to force
        // `none`; they are square on their own now, so that value is not a choice.
        if (version < 7) {
          const forced =
            state.radiusScale === 'none' &&
            (state.uiTheme === 'retro' || state.uiTheme === 'terminal')
          if (state.radiusScale === 'default' || forced) state.radiusScale = 'theme'
        }
        // v8: the Retro wallpapers are gone. Someone who had one gets the default, and a
        // shuffle limited to them covers every category.
        if (version < 8) {
          if (typeof state.wallpaper === 'string' && state.wallpaper.startsWith('retro-')) {
            state.wallpaper = defaultSettings.wallpaper
          }
          const shuffle = state.wallpaperShuffle as { filter?: { category?: string } } | undefined
          if (shuffle?.filter?.category === 'retro') delete shuffle.filter.category
        }
        // v9: the desktop used to open on a photo that changed every 30 seconds, with an accent taken
        // from it. Someone who left it that way gets the new default; picked settings stay.
        if (version < 9) {
          const shuffle = state.wallpaperShuffle as Partial<WallpaperShuffle> | undefined
          const untouched =
            shuffle?.enabled === true &&
            shuffle.mode === 'interval' &&
            shuffle.intervalMinutes === 0.5 &&
            !shuffle.filter
          if (untouched) {
            state.wallpaper = defaultSettings.wallpaper
            state.wallpaperShuffle = { ...defaultSettings.wallpaperShuffle }
            if (state.primary === 'auto') state.primary = defaultSettings.primary
          }
        }
        const system = state.osSystem as string | undefined
        state.osSystem = isOsSystemId(system)
          ? system
          : inferOsSystemId(undefined, state.uiTheme as string | undefined)
        return state
      },
    }
  )
)

// Subscribe only to the fields that actually affect CSS variables. Using the
// full state selector meant every store mutation (undo, history push, wallpaper
// change) triggered updateCSSVariables even when no visual property changed.
usePersonalizationStore.subscribe(
  state => ({
    primary: state.primary,
    surface: state.surface,
    surfaceTint: state.surfaceTint,
    fontFamily: state.fontFamily,
    typographyScale: state.typographyScale,
    radiusScale: state.radiusScale,
    uiTheme: state.uiTheme,
    osSystem: state.osSystem,
    iconTheme: state.iconTheme,
  }),
  () => {
    updateCSSVariables(usePersonalizationStore.getState())
  },
  { equalityFn: shallow }
)

// Extract the auto primary again when the wallpaper changes, or undo brings it back
usePersonalizationStore.subscribe(
  state => ({ primary: state.primary, wallpaper: state.wallpaper }),
  () => resolveAutoPrimary(),
  { equalityFn: shallow }
)

updateCSSVariables(usePersonalizationStore.getState())
resolveAutoPrimary()

let shuffleTimer: ReturnType<typeof setInterval> | undefined

if (
  usePersonalizationStore.getState().wallpaperShuffle.enabled &&
  usePersonalizationStore.getState().wallpaperShuffle.mode === 'on-load'
) {
  usePersonalizationStore.getState().shuffleWallpaperNow()
}

usePersonalizationStore.subscribe(
  state => state.wallpaperShuffle,
  ({ enabled, intervalMinutes, mode }) => {
    clearInterval(shuffleTimer)
    if (enabled && mode === 'interval') {
      shuffleTimer = setInterval(
        () => usePersonalizationStore.getState().shuffleWallpaperNow(),
        intervalMinutes * 60 * 1000
      )
    }
  },
  { equalityFn: shallow, fireImmediately: true }
)
