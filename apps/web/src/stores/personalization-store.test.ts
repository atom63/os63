import { beforeEach, describe, expect, it, vi } from 'vitest'
import { usePersonalizationStore } from './personalization-store'

function nextFrame() {
  return new Promise<void>(resolve => {
    requestAnimationFrame(() => resolve())
  })
}

/**
 * The store commits to the DOM inside its own `requestAnimationFrame`, so
 * awaiting a single frame is a race — under CI load the assertion can run
 * before the store's callback and read a stale `null`. Poll across frames until
 * the attribute settles, and let a wrong value fall through to the assertion
 * rather than throwing here, so failures still report the real diff.
 */
async function settledAttribute(name: string, expected: string, timeoutMs = 2000) {
  const startedAt = Date.now()
  let actual = document.documentElement.getAttribute(name)

  while (actual !== expected && Date.now() - startedAt < timeoutMs) {
    await nextFrame()
    actual = document.documentElement.getAttribute(name)
  }

  return actual
}

describe('personalization OS themes', () => {
  beforeEach(async () => {
    usePersonalizationStore.getState().reset()
    // `reset` schedules its own frame; let it land before stripping attributes
    // so it cannot re-stamp them in the middle of the next test.
    await nextFrame()
    document.documentElement.removeAttribute('data-a63-theme')
    document.documentElement.removeAttribute('data-ui-theme')
  })

  it('stamps data-a63-theme for Modern via applyPersonalization', async () => {
    // Switch away first: `modern` is the reset default, so setting it on a fresh
    // store changes nothing and stamps nothing. Asserting straight after reset
    // only ever observed the attribute `reset` itself wrote, which made this
    // pass for the wrong reason until frame ordering shifted under CI load.
    usePersonalizationStore.getState().setUITheme('terminal')
    await settledAttribute('data-a63-theme', 'terminal')

    usePersonalizationStore.getState().setUITheme('modern')

    expect(await settledAttribute('data-a63-theme', 'modern')).toBe('modern')
    expect(document.documentElement.getAttribute('data-ui-theme')).toBeNull()
  })

  it('sets Terminal CSS trigger and defaults', async () => {
    usePersonalizationStore.getState().setUITheme('terminal')

    expect(await settledAttribute('data-a63-theme', 'terminal')).toBe('terminal')
    const state = usePersonalizationStore.getState()
    expect(document.documentElement.getAttribute('data-ui-theme')).toBeNull()
    expect(state.fontFamily).toBe('mono')
    expect(state.radiusScale).toBe('theme')
    // DS-native: the store applies [data-a63-radius]; @atom63/styles maps the
    // attribute to --radius-multiplier (it is no longer an inline token).
    expect(document.documentElement.getAttribute('data-a63-radius')).toBe('theme')
  })

  it('keeps the icon style a person picks, and undoes it as one step', () => {
    expect(usePersonalizationStore.getState().iconStyle).toBe('vivid')

    usePersonalizationStore.getState().setIconStyle('graphite')
    expect(usePersonalizationStore.getState().iconStyle).toBe('graphite')
    const partialize = usePersonalizationStore.persist.getOptions().partialize
    expect(partialize?.(usePersonalizationStore.getState())).toMatchObject({
      iconStyle: 'graphite',
    })

    usePersonalizationStore.getState().undo()
    expect(usePersonalizationStore.getState().iconStyle).toBe('vivid')
  })

  it('lets radius control override sharp theme defaults', async () => {
    const store = usePersonalizationStore.getState()
    store.setUITheme('terminal')
    await settledAttribute('data-a63-theme', 'terminal')

    store.setRadiusScale('round')

    expect(await settledAttribute('data-a63-radius', 'round')).toBe('round')
    expect(usePersonalizationStore.getState().radiusScale).toBe('round')
  })

  it('keeps system architecture separate from cosmetic theme changes', async () => {
    const store = usePersonalizationStore.getState()
    store.setOSSystem('windows')
    store.setUITheme('aqua')

    expect(await settledAttribute('data-a63-theme', 'aqua')).toBe('aqua')
    const state = usePersonalizationStore.getState()
    expect(state.osSystem).toBe('windows')
    expect(state.uiTheme).toBe('aqua')
  })

  it('switches system architecture without changing cosmetic skin', async () => {
    usePersonalizationStore.getState().setUITheme('retro')
    usePersonalizationStore.getState().setOSSystem('macos')

    expect(await settledAttribute('data-a63-theme', 'retro')).toBe('retro')
    const state = usePersonalizationStore.getState()
    expect(state.osSystem).toBe('macos')
    expect(state.uiTheme).toBe('retro')
  })

  it('stamps data-a63-os when only the system changes', async () => {
    usePersonalizationStore.getState().setOSSystem('windows')
    expect(await settledAttribute('data-a63-os', 'windows')).toBe('windows')

    usePersonalizationStore.getState().setOSSystem('macos')
    expect(await settledAttribute('data-a63-os', 'macos')).toBe('macos')
  })

  it('applies portable token variables through the store', async () => {
    const store = usePersonalizationStore.getState()
    store.setUITheme('aqua')
    store.setSurfaceTint(18)
    store.setTypographyScale('comfortable')
    store.setRadiusScale('round')

    expect(await settledAttribute('data-a63-theme', 'aqua')).toBe('aqua')
    const root = document.documentElement
    expect(root.getAttribute('data-a63-type-scale')).toBe('comfortable')
    expect(root.getAttribute('data-a63-radius')).toBe('round')
  })

  it('moves the old default radius to the theme, and keeps a chosen one', () => {
    const migrate = usePersonalizationStore.persist.getOptions().migrate
    const radius = (state: object, version = 6) =>
      (migrate?.(state, version) as { radiusScale: string }).radiusScale

    expect(radius({ uiTheme: 'modern', radiusScale: 'default' })).toBe('theme')
    expect(radius({ uiTheme: 'retro', radiusScale: 'none' })).toBe('theme')
    expect(radius({ uiTheme: 'modern', radiusScale: 'none' })).toBe('none')
    expect(radius({ uiTheme: 'retro', radiusScale: 'round' })).toBe('round')
    expect(radius({ uiTheme: 'modern', radiusScale: 'default' }, 7)).toBe('default')
  })

  it('keeps expressive theme ids during migration', () => {
    const migrate = usePersonalizationStore.persist.getOptions().migrate
    const migrated = migrate?.({ uiTheme: 'terminal' }, 1) as {
      osSystem: string
      uiTheme: string
    }

    expect(migrated.osSystem).toBe('macos')
    expect(migrated.uiTheme).toBe('terminal')
  })

  it('migrates legacy Windows 11 theme into explicit Windows system', () => {
    const migrate = usePersonalizationStore.persist.getOptions().migrate
    const migrated = migrate?.({ uiTheme: 'windows11' }, 1) as {
      osSystem: string
      uiTheme: string
    }

    expect(migrated.osSystem).toBe('windows')
    expect(migrated.uiTheme).toBe('windows')
  })

  it('migrates stored b1–b6 / n1–n6 ids to color names', () => {
    const migrate = usePersonalizationStore.persist.getOptions().migrate
    const migrated = migrate?.({ primary: 'b2', surface: 'n3' }, 4) as {
      primary: string
      surface: string
    }

    expect(migrated.primary).toBe('orange')
    expect(migrated.surface).toBe('slate')
  })

  it('tracks undo history after appearance changes', () => {
    const store = usePersonalizationStore.getState()
    const startingPrimary = store.primary
    const nextPrimary = startingPrimary === 'blue' ? 'orange' : 'blue'

    store.setPrimary(nextPrimary)
    expect(usePersonalizationStore.getState().primary).toBe(nextPrimary)
    expect(usePersonalizationStore.getState().undoStack.length).toBeGreaterThan(0)

    store.undo()
    expect(usePersonalizationStore.getState().primary).toBe(startingPrimary)
    expect(usePersonalizationStore.getState().redoStack).toHaveLength(1)

    store.redo()
    expect(usePersonalizationStore.getState().primary).toBe(nextPrimary)
  })

  // A change made after an undo was not recorded, so the next undo skipped a step.
  it('takes back one change at a time, also after an undo', () => {
    const store = usePersonalizationStore.getState()
    store.setSurfaceTint(10)
    store.setSurfaceTint(20)
    store.undo()
    store.setSurfaceTint(30)
    store.setWallpaper('none')

    store.undo()
    expect(usePersonalizationStore.getState()).toMatchObject({
      surfaceTint: 30,
      wallpaper: 'abstract-daybreak',
    })
    store.undo()
    expect(usePersonalizationStore.getState().surfaceTint).toBe(10)
    expect(usePersonalizationStore.getState().redoStack).toHaveLength(2)
  })

  it("moves a stored default font to the theme's own face and keeps a picked one", () => {
    const migrate = usePersonalizationStore.persist.getOptions().migrate
    expect(migrate?.({ fontFamily: 'sans' }, 5)).toMatchObject({
      fontFamily: 'theme',
    })
    expect(migrate?.({ fontFamily: 'serif' }, 5)).toMatchObject({
      fontFamily: 'serif',
    })
    expect(migrate?.({ fontFamily: 'sans' }, 6)).toMatchObject({
      fontFamily: 'sans',
    })
  })

  it('drops shuffle, with the photo it chose, and filter, and keeps a picture someone picked', () => {
    const migrate = usePersonalizationStore.persist.getOptions().migrate
    const migrated = migrate?.(
      {
        primary: 'red',
        wallpaper: 'space-ferla',
        wallpaperFilter: 'noir',
        wallpaperShuffle: { enabled: true, intervalMinutes: 15, mode: 'interval' },
      },
      9
    )
    expect(migrated).toEqual({
      osSystem: 'macos',
      primary: 'red',
      wallpaper: 'abstract-daybreak',
    })
    expect(migrate?.({ wallpaper: 'retro-blue-icons' }, 7)).toMatchObject({
      wallpaper: 'abstract-daybreak',
    })
    for (const wallpaper of ['none', 'abstract-daybreak', 'space-ferla']) {
      expect(migrate?.({ wallpaper }, 9)).toMatchObject({ wallpaper })
    }
  })

  it('gives someone on the untouched photo shuffle the default accent, and keeps a picked one', () => {
    const migrate = usePersonalizationStore.persist.getOptions().migrate
    const untouched = { enabled: true, intervalMinutes: 0.5, mode: 'interval' }
    const accent = (primary: string, wallpaperShuffle: object) =>
      migrate?.({ primary, wallpaper: 'space-ferla', wallpaperShuffle }, 8)

    expect(accent('auto', untouched)).toMatchObject({ primary: 'blue' })
    expect(accent('red', untouched)).toMatchObject({ primary: 'red' })
    for (const picked of [
      { ...untouched, enabled: false },
      { ...untouched, intervalMinutes: 15 },
      { ...untouched, filter: { category: 'space' } },
    ]) {
      expect(accent('auto', picked)).toMatchObject({ primary: 'auto' })
    }
  })

  it('gives Aqua its own face, and Modern its font back', () => {
    const store = usePersonalizationStore.getState()
    store.reset()
    expect(usePersonalizationStore.getState().fontFamily).toBe('theme')
    store.setFontFamily('serif')
    store.setUITheme('aqua')
    expect(usePersonalizationStore.getState().fontFamily).toBe('theme')
    store.setUITheme('modern')
    expect(usePersonalizationStore.getState().fontFamily).toBe('serif')
  })

  it('opens on the macOS look, and moves an untouched Modern to it', () => {
    usePersonalizationStore.getState().reset()
    expect(usePersonalizationStore.getState().uiTheme).toBe('macos')

    const migrate = usePersonalizationStore.persist.getOptions().migrate
    const theme = (state: object, version = 10) =>
      (
        migrate?.({ osSystem: 'macos', uiTheme: 'modern', ...state }, version) as {
          uiTheme: string
        }
      ).uiTheme
    expect(theme({})).toBe('macos')
    expect(theme({ primary: 'blue', radiusScale: 'theme', surfaceTint: 0 })).toBe('macos')
    for (const changed of [
      { primary: 'red' },
      { fontFamily: 'serif' },
      { radiusScale: 'round' },
      { surfaceTint: 20 },
      { typographyScale: 'large' },
    ]) {
      expect(theme(changed)).toBe('modern')
    }
    expect(theme({ uiTheme: 'aqua' })).toBe('aqua')
    expect(theme({}, 11)).toBe('modern')
  })

  it('keeps a font and a radius between the everyday looks, and gives them back after another', () => {
    const store = usePersonalizationStore.getState()
    store.reset()
    store.setFontFamily('serif')
    store.setRadiusScale('round')
    store.setUITheme('modern')
    expect(usePersonalizationStore.getState()).toMatchObject({
      fontFamily: 'serif',
      radiusScale: 'round',
    })
    store.setUITheme('terminal')
    store.setUITheme('macos')
    expect(usePersonalizationStore.getState()).toMatchObject({
      fontFamily: 'serif',
      radiusScale: 'round',
    })
  })

  it("changes a system's own look with the system, and leaves every other theme alone", () => {
    const store = usePersonalizationStore.getState()
    store.reset()
    store.setOSSystem('windows')
    expect(usePersonalizationStore.getState().uiTheme).toBe('windows')
    store.setOSSystem('macos')
    expect(usePersonalizationStore.getState().uiTheme).toBe('macos')
    for (const theme of ['modern', 'aqua', 'retro', 'terminal'] as const) {
      store.setUITheme(theme)
      store.setOSSystem('windows')
      expect(usePersonalizationStore.getState().uiTheme).toBe(theme)
      store.setOSSystem('macos')
      expect(usePersonalizationStore.getState().uiTheme).toBe(theme)
    }
  })

  it('moves an untouched Modern on Windows to the Windows look, and keeps a changed one', () => {
    const migrate = usePersonalizationStore.persist.getOptions().migrate
    const stored = { macLook: 'macos', osSystem: 'windows', uiTheme: 'modern' }
    expect(migrate?.({ ...stored }, 13)).toEqual({
      osSystem: 'windows',
      primary: 'auto',
      uiTheme: 'windows',
    })
    expect(migrate?.({ ...stored, primary: 'red' }, 13)).toMatchObject({ uiTheme: 'modern' })
    // The macOS look could be picked on the Windows system.
    expect(migrate?.({ ...stored, primary: 'red', uiTheme: 'macos' }, 13)).toMatchObject({
      primary: 'red',
      uiTheme: 'windows',
    })
    expect(migrate?.({ ...stored, uiTheme: 'retro' }, 13)).toMatchObject({ uiTheme: 'retro' })
    expect(migrate?.({ ...stored, osSystem: 'macos' }, 13)).toMatchObject({ uiTheme: 'modern' })
    expect(migrate?.({ ...stored }, 14)).toMatchObject({ uiTheme: 'modern' })
  })

  it('matches the accent to the wallpaper by default, and keeps the accent of a changed look', () => {
    usePersonalizationStore.getState().reset()
    expect(usePersonalizationStore.getState().primary).toBe('auto')

    const migrate = usePersonalizationStore.persist.getOptions().migrate
    const stored = { osSystem: 'macos', primary: 'blue', uiTheme: 'macos' }
    const accent = (state: object, version = 14) =>
      (migrate?.({ ...stored, ...state }, version) as { primary: string }).primary
    expect(accent({})).toBe('auto')
    expect(accent({ wallpaper: 'space-ferla' })).toBe('auto')
    expect(accent({ uiTheme: 'modern' }, 10)).toBe('auto')
    expect(accent({ primary: 'green' })).toBe('green')
    expect(accent({ radiusScale: 'round' })).toBe('blue')
    expect(accent({ uiTheme: 'retro' })).toBe('blue')
    expect(accent({}, 15)).toBe('blue')
  })

  it('forgets the debug outlines, which Settings can no longer turn off', () => {
    const store = usePersonalizationStore
    const { migrate, partialize } = store.persist.getOptions()
    expect(migrate?.({ debugMode: true, osSystem: 'macos' }, 11)).not.toHaveProperty('debugMode')
    store.getState().toggleDebugMode()
    expect(partialize?.(store.getState())).not.toHaveProperty('debugMode')
    store.getState().toggleDebugMode()
  })

  it('drops the old icon looks, and keeps Mono as Graphite where a person picked it', () => {
    const { migrate } = usePersonalizationStore.persist.getOptions()
    const icons = (state: object) =>
      migrate?.({ iconStyle: 'vivid', osSystem: 'macos', uiTheme: 'macos', ...state }, 12)
    for (const iconTheme of ['color', 'primary', 'realistic']) {
      expect(icons({ iconTheme })).toMatchObject({ iconStyle: 'vivid' })
      expect(icons({ iconTheme })).not.toHaveProperty('iconTheme')
    }
    expect(icons({ iconTheme: 'neutral' })).toMatchObject({ iconStyle: 'graphite' })
    // Terminal set Mono by itself, so it says nothing about what the person likes.
    expect(icons({ iconTheme: 'neutral', uiTheme: 'terminal' })).toMatchObject({
      iconStyle: 'vivid',
    })
  })
})

describe("a visitor's own system", () => {
  const WINDOWS = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/143.0.0.0'
  const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Safari/605.1.15'
  const PHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile'

  const visit = async (userAgent: string, stored?: object) => {
    localStorage.clear()
    if (stored) {
      localStorage.setItem(
        'personalization-settings',
        JSON.stringify({ state: stored, version: 15 })
      )
    }
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(userAgent)
    vi.resetModules()
    const { usePersonalizationStore: store } = await import('./personalization-store')
    vi.restoreAllMocks()
    return store
  }

  it('starts a first visit there, and a phone on the Mac', async () => {
    const pick = async (userAgent: string) => {
      const { osSystem, uiTheme } = (await visit(userAgent)).getState()
      return [osSystem, uiTheme]
    }
    expect(await pick(WINDOWS)).toEqual(['windows', 'windows'])
    expect(await pick(MAC)).toEqual(['macos', 'macos'])
    expect(await pick(PHONE)).toEqual(['macos', 'macos'])
  })

  it('leaves a saved desktop where it is', async () => {
    const store = await visit(WINDOWS, { osSystem: 'macos', uiTheme: 'aqua' })
    expect(store.getState()).toMatchObject({ osSystem: 'macos', uiTheme: 'aqua' })
  })
})
