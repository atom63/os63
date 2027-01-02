import { toDsPersonalizationState } from '@/os/apps/settings/appearance/to-ds-personalization'
import {
  getWallpaperById,
  resolveWallpaperSrc,
  resolveWallpaperThumbnail,
  WALLPAPER_CATALOG,
  type IconStyle,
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
  AUTO_PRIMARY_ID,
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

export type FontFamily = 'theme' | 'sans' | 'serif' | 'mono' | 'pixel'
export type TypographyScale = 'compact' | 'normal' | 'comfortable' | 'large'
export type WallpaperId = string
export type UITheme = OsThemeId
export type OSSystem = OsSystemId
export type RadiusScale = 'theme' | 'none' | 'subtle' | 'default' | 'round'

interface PersonalizationSettings {
  fontFamily: FontFamily
  /** Which set of drawings the apps have */
  iconStyle: IconStyle
  osSystem: OSSystem
  /** The accent to go back to when it stops matching the wallpaper */
  pickedAccent: PrimaryPalette
  primary: PrimaryPalette
  radiusScale: RadiusScale
  surface: SurfacePalette
  /** 0–100% blend of primary into surface neutrals */
  surfaceTint: number
  typographyScale: TypographyScale
  /** What the desktop is drawn in. A system's own look follows the system; every other theme stays. */
  uiTheme: UITheme
  wallpaper: WallpaperId
}

interface PersonalizationState extends PersonalizationSettings {
  debugMode: boolean
  // Saved values before theme switch (for restoring on return to a plain theme)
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
  setFontFamily: (fontFamily: FontFamily) => void
  setIconStyle: (iconStyle: IconStyle) => void
  /** Take the accent colour from the wallpaper, or stop. */
  setMatchesWallpaper: (matches: boolean) => void
  setOSSystem: (osSystem: OSSystem) => void
  setPrimary: (primary: PrimaryPalette) => void
  setRadiusScale: (scale: RadiusScale) => void
  setSurface: (surface: SurfacePalette) => void
  setSurfaceTint: (tint: number) => void
  setTypographyScale: (scale: TypographyScale) => void
  setUITheme: (uiTheme: UITheme) => void
  setWallpaper: (wallpaper: WallpaperId) => void
  toggleDebugMode: () => void
  undo: () => void
}

type PersonalizationStore = PersonalizationState & PersonalizationActions

/** A visitor starts on the system of their own computer. Phones and everything else get the Mac. */
const ownSystem: OSSystem = /\bWindows NT\b/.test(globalThis.navigator?.userAgent ?? '')
  ? 'windows'
  : 'macos'

const defaultSettings: PersonalizationSettings = {
  pickedAccent: 'blue',
  primary: AUTO_PRIMARY_ID,
  surface: 'gray',
  surfaceTint: 0,
  fontFamily: 'theme',
  typographyScale: 'normal',
  radiusScale: 'theme',
  wallpaper: WALLPAPER_CATALOG[0]?.id ?? 'none',
  uiTheme: ownSystem,
  osSystem: ownSystem,
  iconStyle: 'vivid',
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
export function pickSettings(state: PersonalizationState): PersonalizationSettings {
  const keys = Object.keys(defaultSettings) as Array<keyof PersonalizationSettings>
  return Object.fromEntries(
    keys.map(key => [key, state[key]])
  ) as unknown as PersonalizationSettings
}

function setAccent(state: PersonalizationState, primary: PrimaryPalette) {
  if (isAutoPrimary(primary) && !isAutoPrimary(state.primary)) state.pickedAccent = state.primary
  state.primary = primary
}

/** The everyday looks. They bring no font, radius or tint of their own, so a person's choices stay between them. */
const isPlainTheme = (uiTheme: UITheme) =>
  uiTheme === 'macos' || uiTheme === 'windows' || uiTheme === 'modern'

const LOOK_KEYS = [
  'fontFamily',
  'primary',
  'radiusScale',
  'surface',
  'surfaceTint',
  'typographyScale',
] as const satisfies ReadonlyArray<keyof PersonalizationSettings>

/** Whether nobody changed the colours, the type or the corners of a look stored before v15. */
const hasDefaultLook = (stored: Record<string, unknown>) => {
  const defaults = { ...defaultSettings, primary: 'blue' }
  return LOOK_KEYS.every(key => (stored[key] ?? defaults[key]) === defaults[key])
}

/** Theme-specific defaults applied when switching UI themes.
 *  Extracted to keep setUITheme's cognitive complexity low. */
function applyThemeDefaults(state: PersonalizationState, uiTheme: UITheme) {
  const theme = getOsTheme(uiTheme)
  const isPlain = isPlainTheme(uiTheme)
  if (isPlain && isPlainTheme(state.uiTheme)) return
  // Save pre-theme values when leaving a plain theme
  if (!isPlain && isPlainTheme(state.uiTheme)) {
    state.preThemeFont = state.fontFamily
    state.preThemeRadiusScale = state.radiusScale
    state.preThemeSurfaceTint = state.surfaceTint
  }

  // Font suggestion per theme
  if (isPlain && state.preThemeFont) {
    state.fontFamily = state.preThemeFont
    state.preThemeFont = null
  } else {
    state.fontFamily = theme.defaults.fontFamily
  }

  if (isPlain && state.preThemeRadiusScale) {
    state.radiusScale = state.preThemeRadiusScale
    state.preThemeRadiusScale = null
  } else {
    state.radiusScale = theme.defaults.radiusScale
  }

  state.surfaceTint = Math.max(state.surfaceTint, theme.defaults.minSurfaceTint)

  // Returning to a plain theme: restore saved surface tint
  if (isPlain && state.preThemeSurfaceTint !== null) {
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
  const gen = ++autoExtractGeneration
  const config = getWallpaperById(state.wallpaper)
  // Without a picture there is no colour to take, and the last one is of a picture that is gone.
  if (!config) {
    lastAutoColor = AUTO_FALLBACK_COLOR
    persistAutoColor(lastAutoColor)
  }
  applyAutoColorRamp(root, lastAutoColor)
  if (!config) return
  // The picture on screen: a wallpaper with a dark version has other colours in it.
  const colorMode = root.classList.contains('dark') ? 'dark' : 'light'
  const src = resolveWallpaperThumbnail(config, colorMode)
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

          setPrimary: primary => change(state => setAccent(state, primary)),
          setMatchesWallpaper: matches =>
            change(state => setAccent(state, matches ? AUTO_PRIMARY_ID : state.pickedAccent)),
          setSurface: surface => change(state => void (state.surface = surface)),
          setSurfaceTint: tint => change(state => void (state.surfaceTint = tint)),
          setFontFamily: fontFamily => change(state => void (state.fontFamily = fontFamily)),
          setTypographyScale: scale => change(state => void (state.typographyScale = scale)),
          setRadiusScale: scale => change(state => void (state.radiusScale = scale)),
          setOSSystem: osSystem =>
            change(state => {
              state.osSystem = osSystem
              // The theme is a choice of its own: only a system's own look goes with the system.
              if (isOsSystemId(state.uiTheme)) state.uiTheme = osSystem
            }),
          setIconStyle: iconStyle => change(state => void (state.iconStyle = iconStyle)),
          setWallpaper: wallpaper => change(state => void (state.wallpaper = wallpaper)),
          setUITheme: uiTheme =>
            change(state => {
              applyThemeDefaults(state, uiTheme)
              state.uiTheme = uiTheme
            }),
          reset: () => change(state => void Object.assign(state, defaultSettings)),

          undo: () => step('undoStack', 'redoStack'),
          redo: () => step('redoStack', 'undoStack'),

          getCurrentWallpaperSrc: colorMode => {
            const config = getWallpaperById(get().wallpaper)
            return config ? resolveWallpaperSrc(config, colorMode) : null
          },

          toggleDebugMode: () => set({ debugMode: !get().debugMode }),
          applyNow: () => {
            updateCSSVariables(get())
            // In the next frame the colour mode's class is on the page.
            requestAnimationFrame(resolveAutoPrimary)
          },
        }
      })
    ),
    {
      name: 'personalization-settings',
      version: 15,
      storage: createJSONStorage(() => ({
        getItem: name => globalThis.window.localStorage.getItem(name),
        removeItem: name => globalThis.window.localStorage.removeItem(name),
        setItem: (name, value) => globalThis.window.localStorage.setItem(name, value),
      })),
      // Only persist the settings, not the undo steps
      partialize: pickSettings,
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
        // v9: the desktop used to open on a photo that changed every 30 seconds, with an accent taken
        // from it. Someone who left it that way gets the default accent; a picked one stays.
        if (version < 9) {
          const shuffle = state.wallpaperShuffle as Record<string, unknown> | undefined
          const untouched =
            shuffle?.enabled === true &&
            shuffle.mode === 'interval' &&
            shuffle.intervalMinutes === 0.5 &&
            !shuffle.filter
          if (untouched && state.primary === 'auto') state.primary = 'blue'
        }
        // v10: the shuffle and the filters are gone. Someone on a picture that is
        // gone too, or that the shuffle chose, gets the default.
        if (version < 10) {
          const { wallpaper } = state
          const shuffle = state.wallpaperShuffle as Record<string, unknown> | undefined
          if (
            typeof wallpaper === 'string' &&
            wallpaper !== 'none' &&
            (shuffle?.enabled === true || !getWallpaperById(wallpaper))
          ) {
            state.wallpaper = defaultSettings.wallpaper
          }
          delete state.wallpaperFilter
          delete state.wallpaperShuffle
        }
        const system = state.osSystem as string | undefined
        state.osSystem = isOsSystemId(system)
          ? system
          : inferOsSystemId(undefined, state.uiTheme as string | undefined)
        // v11: Modern was the default look, and is now the macOS one. Someone who changed how
        // Modern looks keeps it, and so does the Windows system.
        if (version < 11 && state.uiTheme === 'modern' && state.osSystem === 'macos') {
          if (hasDefaultLook(state)) state.uiTheme = 'macos'
        }
        // v12: Settings has no Debug page, so nobody is left with outlines they cannot turn off.
        delete state.debugMode
        // v13: the icons are always the drawn ones. Mono gives way to Graphite, the drawn set without
        // colour, except where the Terminal theme had set it.
        if (version < 13) {
          if (state.iconTheme === 'neutral' && state.uiTheme !== 'terminal') {
            state.iconStyle = 'graphite'
          }
          delete state.iconTheme
        }
        // v14: the Windows system has a look of its own too. Someone who changed how Modern looks
        // there keeps it. The macOS look goes with its system, so it gives way.
        if (version < 14) {
          const isUntouchedModern = state.uiTheme === 'modern' && hasDefaultLook(state)
          if (state.osSystem === 'windows' && (isUntouchedModern || state.uiTheme === 'macos')) {
            state.uiTheme = 'windows'
          }
          delete state.macLook
        }
        // v15: the accent matches the wallpaper by default. Someone who changed how a system looks, or
        // picked another theme, keeps the accent they have.
        if (version < 15) {
          if (isOsSystemId(state.uiTheme as string | undefined) && hasDefaultLook(state)) {
            state.primary = defaultSettings.primary
          } else {
            state.primary ??= 'blue'
          }
        }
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
