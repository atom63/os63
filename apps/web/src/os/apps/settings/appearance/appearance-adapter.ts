import type {
  FontFamily,
  OSSystem,
  RadiusScale,
  TypographyScale,
  UITheme,
  WallpaperId,
} from '@/stores/personalization-store'
import { isOsSystemId } from '@atom63/os63/windowing'
import type {
  BrandId as PrimaryPalette,
  PersonalizationController,
  SurfaceId as SurfacePalette,
  ThemeChoice,
  ThemeMode,
} from '@atom63/ui-react/theme'
import { toDsPersonalizationState } from './to-ds-personalization'

/*
 * The store surface the DS controller adapter needs (a subset of the zustand
 * store). The setter param types match the store's exact axis unions, so the
 * real store satisfies this interface without a cast; the DS controller casts
 * the (value-identical) DS union types into them at the boundary.
 */
interface Os63PersonalizationStore {
  fontFamily: FontFamily
  osSystem: OSSystem
  primary: PrimaryPalette
  radiusScale: RadiusScale
  surface: SurfacePalette
  surfaceTint: number
  typographyScale: TypographyScale
  uiTheme: UITheme
  wallpaper: WallpaperId
  setFontFamily: (fontFamily: FontFamily) => void
  setOSSystem: (osSystem: OSSystem) => void
  setPrimary: (primary: PrimaryPalette) => void
  setRadiusScale: (radiusScale: RadiusScale) => void
  setSurface: (surface: SurfacePalette) => void
  setSurfaceTint: (surfaceTint: number) => void
  setTypographyScale: (typographyScale: TypographyScale) => void
  setUITheme: (uiTheme: UITheme) => void
  setWallpaper: (wallpaper: WallpaperId) => void
  reset: () => void
}

interface CreateOptions {
  store: Os63PersonalizationStore
  /** The theme-context mode, incl. 'system' — drives the panel's selected card. */
  mode: ThemeMode
  /** theme-context setter (mode owner). */
  setMode: (mode: ThemeMode) => void
}

/**
 * Adapt os63's zustand personalization store + theme-context mode into a DS
 * PersonalizationController that drives the DS AppearancePanel. Theme ids are
 * shared (`retro`); `os` is a real axis (`setOSSystem`).
 */
export function createOs63PersonalizationController({
  store,
  mode,
  setMode,
}: CreateOptions): PersonalizationController {
  // The store keeps the look of the chosen system by its name.
  const setTheme = (theme: ThemeChoice) =>
    store.setUITheme(theme === 'system' ? store.osSystem : theme)
  return {
    state: toDsPersonalizationState(store, mode),
    setMode: nextMode => setMode(nextMode),
    setTheme,
    setBrand: brand => store.setPrimary(brand),
    setSurface: surface => store.setSurface(surface),
    setSurfaceTint: tint => store.setSurfaceTint(tint),
    setTypeScale: scale => store.setTypographyScale(scale),
    setRadius: radius => store.setRadiusScale(radius),
    setFont: font => store.setFontFamily(font),
    setOs: os => {
      if (isOsSystemId(os)) {
        store.setOSSystem(os)
      }
    },
    // OS63 has drawn icons of its own, with a style in Appearance.
    setIconTheme: () => {},
    setWallpaper: wallpaper => store.setWallpaper(wallpaper ?? 'none'),
    update: partial => {
      if (partial.mode !== undefined) setMode(partial.mode)
      if (partial.theme !== undefined) setTheme(partial.theme)
      if (partial.brand !== undefined) store.setPrimary(partial.brand)
      if (partial.surface !== undefined) store.setSurface(partial.surface)
      if (partial.surfaceTint !== undefined) store.setSurfaceTint(partial.surfaceTint)
      if (partial.typeScale !== undefined) store.setTypographyScale(partial.typeScale)
      if (partial.radius !== undefined) store.setRadiusScale(partial.radius)
      if (partial.font !== undefined) store.setFontFamily(partial.font)
      if (partial.os !== undefined && isOsSystemId(partial.os)) store.setOSSystem(partial.os)
      if (partial.wallpaper !== undefined) store.setWallpaper(partial.wallpaper ?? 'none')
    },
    reset: () => store.reset(),
  }
}
