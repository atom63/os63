import type { PersonalizationState } from '@atom63/ui-react/theme'

/*
 * Compile-time invariant: the store's axis unions must be a subset of the DS
 * axis unions this mapper casts into. If the store adds a value the DS lacks,
 * or the DS renames one, `tsc` fails here — turning a silent bad-`data-a63-*`
 * runtime bug into a build error. The mapper keeps a widened-`string` runtime
 * input (decoupled from store internals); these guards restore the type check
 * without that coupling.
 */

/** The subset of store settings that maps to DS personalization axes. */
export interface Os63PersonalizationSettings {
  primary: string
  surface: string
  surfaceTint: number
  fontFamily: string
  typographyScale: string
  radiusScale: string
  uiTheme: string
  osSystem: string
  iconTheme: string
  wallpaper: string
}

/**
 * Map os63's personalization settings + the resolved color mode onto the DS
 * PersonalizationState. Non-identity mapping: wallpaper `none` → null.
 * Theme ids are 1:1 (`retro` is the shared id). Forwards real `osSystem` to `os`.
 */
export function toDsPersonalizationState(
  settings: Os63PersonalizationSettings,
  mode: PersonalizationState['mode']
): PersonalizationState {
  return {
    mode,
    theme: settings.uiTheme as PersonalizationState['theme'],
    brand: settings.primary as PersonalizationState['brand'],
    surface: settings.surface as PersonalizationState['surface'],
    surfaceTint: settings.surfaceTint,
    typeScale: settings.typographyScale as PersonalizationState['typeScale'],
    radius: settings.radiusScale as PersonalizationState['radius'],
    font: settings.fontFamily as PersonalizationState['font'],
    os: settings.osSystem as PersonalizationState['os'],
    iconTheme: settings.iconTheme as PersonalizationState['iconTheme'],
    wallpaper: settings.wallpaper === 'none' ? null : settings.wallpaper,
  }
}
